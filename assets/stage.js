/* Synthetic polarized target. Static Cycles render, moving parts projected
   in the same camera basis. Flux assumes uniform pupil illumination. */
(()=>{
'use strict'
const $=s=>document.querySelector(s), zh=document.documentElement.lang==='zh-CN'
const tr=(a,b)=>zh?b:a, pi=Math.PI,rad=pi/180,{sin,cos,min,max,hypot}=Math
const room=$('#instrument'),main=$('#optical'),hero=$('.hero'),name=$('#surname')
const iris=$('#iris'),dial=$('#dial'),tools=$('#tools'),prism=$('#use-prism'),bench=$('#use-bench'),audio=$('#sound')
const full=$('#darkroom'),tip=$('#instruction'),found=$('.discovery')
const positions={source:[.216413,.336558],iris:[.379103,.379741],dial:[.603378,.439271],view:[.834828,.500705]}
const clamp=(v,l,h)=>min(h,max(v,l)),rmod=a=>(a%360+360)%360
let aperture=.68,degree=18,solved=false,progress=0,mode='bench',returnTo='bench',drawPending=false
let voice=null,lastSound=-100,enabled=!matchMedia('(prefers-reduced-motion: reduce)').matches
try{const v=localStorage.getItem('st.sound');if(v!==null)enabled=v==='on'}catch{}
function soundState(){audio.setAttribute('aria-pressed',String(enabled))}
soundState()
function prepare(){
 if(!enabled)return
 try{
  if(!voice)voice=new AudioContext({latencyHint:'interactive'})
  if(voice.state==='suspended')voice.resume().catch(()=>{})
 }catch{}
}
function click(which,force=false){
 if(!enabled||!voice)return
 const now=voice.currentTime
 if(!force&&now-lastSound<.046)return
 lastSound=now
 const count=Math.floor(voice.sampleRate*.035)
 const buf=voice.createBuffer(1,count,voice.sampleRate),v=buf.getChannelData(0)
 const f=which==='iris'?1060:1640
 for(let i=0;i<count;i++){
  const t=i/voice.sampleRate
  v[i]=.033*(1-Math.exp(-t*6000))*(.76*sin(2*pi*f*t)*Math.exp(-t*207)+.24*sin(2*pi*f*.42*t)*Math.exp(-t*145)+(Math.random()-.5)*Math.exp(-t*405))
 }
 const s=voice.createBufferSource();s.buffer=buf;s.connect(voice.destination);s.start(now)
}
audio.onclick=()=>{
 enabled=!enabled
 try{localStorage.setItem('st.sound',enabled?'on':'off')}catch{}
 soundState()
 if(enabled){prepare();click('iris',true)}
 else if(voice)voice.suspend().catch(()=>{})
}
function circle(g,r,fill,stroke,w=.01,x=0,y=0){
 g.beginPath();g.arc(x,y,r,0,2*pi)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function stroke(g,a,r,R,col,w){
 g.beginPath();g.moveTo(r*cos(a),r*sin(a));g.lineTo(R*cos(a),R*sin(a));g.strokeStyle=col;g.lineWidth=w;g.stroke()
}
function stops(grad,...colors){
 colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad
}
function shine(g,r,power,x=0,y=0){
 const a=g.createRadialGradient(x,y,0,x,y,r)
 for(const [t,i] of [[0,1],[.18,.54],[.5,.18],[1,0]])a.addColorStop(t,'rgba(91,255,209,'+power*i+')')
 g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
}
function renderIris(g,front){
 const a=aperture*.835
 g.save()
 circle(g,.928,'#051411');g.clip()
 shine(g,.85,.66)
 circle(g,a,'#6cf1d12b','#ced6dd80',.013)
 const n=14, step=2*pi/n, base=aperture*1.1
 const sheen=stops(g.createLinearGradient(-.52,-.88,.5,.75),'#626971','#222930','#10141b','#414850')
 g.beginPath();g.arc(0,0,.94,0,2*pi);g.arc(0,0,a,0,2*pi,true)
 g.fillStyle=sheen;g.fill('evenodd')
 for(let j=0;j<n;j++){
  g.save();g.rotate(j*step+base)
  const dist=Math.sqrt(.94*.94-a*a)
  g.beginPath();g.moveTo(a,0);g.quadraticCurveTo(a+.01,dist*.55,a+.22*dist,dist+.15)
  g.strokeStyle='#06080beb';g.lineWidth=.024;g.stroke()
  g.translate(.012,0);g.strokeStyle='#d7e8f653';g.lineWidth=.009;g.stroke()
  g.restore()
 }
 circle(g,a,null,'#98abaf7a',.014)
 g.restore()
 for(let j=0;j<=32;j++){
  const ang=(204+j*4.2)*rad
  stroke(g,ang,1.005,j%4?1.057:1.101,'#d7dedebb',j%4?.009:.015)
 }
 const angle=(204+(aperture-.18)/.82*134.4)*rad
 g.save();g.rotate(angle)
 g.beginPath();g.moveTo(.985,-.056);g.lineTo(1.24,-.075);g.lineTo(1.24,.075);g.lineTo(.985,.056);g.closePath()
 g.fillStyle=stops(g.createLinearGradient(0,-.076,0,.076),'#394044','#f1f3eb','#6b777d','#33363b');g.fill()
 circle(g,.097,'#25272a','#c5c6bf',.012,1.186,0)
 circle(g,.032,'#b7ffe7',null,0,1.186,0)
 g.restore()
}
function renderDial(g,front){
 const a=degree*rad
 g.save()
 circle(g,.926,'#16444030')
 g.clip()
 shine(g,.84,aperture*.43)
 const reflection=stops(g.createLinearGradient(-.9,-.85,.85,.92),'#78b3ce4a','#25566b19','#0a1e2b33','#16423825','#b3eee93a')
 g.fillStyle=reflection;g.fillRect(-1,-1,2,2)
 stroke(g,a,-.93,.93,'#c7ffe692',.013)
 stroke(g,a,-.75,.75,'#b7ffea36',.026)
 g.restore()
 g.save();g.rotate(a)
 for(let j=0;j<360;j+=2){
  const u=(j-90)*rad
  stroke(g,u,j%10?1.312:1.255,1.39,j%10?'#d1d6d5aa':'#f1f1ef',j%10?.009:.015)
  if(j%30===0){
   g.save();g.rotate(j*rad)
   g.scale(.01,.01);g.font='500 12.8px Arial';g.textAlign='center';g.textBaseline='middle'
   g.fillStyle='#faf9ed';g.fillText(String((360-j)%360),0,-116.7);g.restore()
  }
 }
 g.restore()
 g.beginPath();g.moveTo(-.044,-1.49);g.lineTo(.044,-1.49);g.lineTo(0,-1.395);g.closePath();g.fillStyle='#f8b969';g.fill()
 for(let j=0;j<2;j++)stroke(g,a+j*pi,.899,1.055,'#b1e6d9',.032)
}
function fiberTexture(){
 const c=document.createElement('canvas');c.width=c.height=630
 const g=c.getContext('2d')
 let seed=123456
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.translate(315,315);g.lineCap='round'
 g.globalCompositeOperation='lighter'
 for(let k=-1;k<=1;k++){
  const z=k*166
  for(let i=0;i<38;i++){
    let h=z+(rand()-.5)*24,phase=rand()*6.28,amp=1+rand()*3
    g.beginPath()
    for(let x=-166-rand()*12;x<171+rand()*15;x+=2)g.lineTo(x,h+amp*sin(x/44+phase)+1.4*cos(x/16+phase)+rand()*1.5)
    g.lineWidth=1+rand()*1.7;g.strokeStyle='rgba(103,255,196,'+(.24+.44*rand())+')';g.stroke()
    g.lineWidth=7;g.strokeStyle='#4effc108';g.stroke()
    g.lineWidth=21;g.strokeStyle='#52fdd004';g.stroke()
  }
  for(let i=0;i<760;i++){
    const x=(rand()-.5)*380,y=z+(rand()+rand()-1)*67
    g.fillStyle='rgba(96,255,222,'+(.1+.35*rand())+')';g.fillRect(x,y,1.1+rand()*2.2,1.7)
  }
 }
 return c
}
const fibers=fiberTexture()
function renderScreen(g){
 g.save();circle(g,1.258,'#001611a3');g.clip()
 const throughput=aperture*aperture
 shine(g,1.3,throughput*.3)
 g.globalCompositeOperation='lighter'
 for(const level of [cos(degree*rad)**2,sin(degree*rad)**2]){
   // Gamma for display only. Ideal normalized irradiance = pupil area x projection.
   g.globalAlpha=min(1,1.38*Math.pow(throughput*level,.50))
   g.drawImage(fibers,-1.26,-1.26,2.52,2.52);g.rotate(pi/2)
 }
 g.restore()
}
function beam(g,w,h,key,next,endOffset,width,power){
 const p=positions[key],q=positions[next]
 const x=p[0]*w,y=p[1]*h,X=(q[0]-endOffset)*w,Y=y+(X-x)*(q[1]-p[1])*h/((q[0]-p[0])*w)
 g.save();g.translate(x,y);g.rotate(Math.atan2(Y-y,X-x))
 const length=hypot(X-x,Y-y),r=width*w
 const grad=stops(g.createLinearGradient(0,-r,0,r),'#23f2aa00','#39ffd222','#66fcd94c','#8affdc77','#66fcd94c','#39ffd222','#23f2aa00')
 g.globalAlpha=power;g.globalCompositeOperation='screen'
 g.fillStyle=grad;g.fillRect(0,-r,length,r*2)
 g.lineWidth=max(.5,w*.0008);g.strokeStyle='#cffff896';g.beginPath();g.moveTo(0,0);g.lineTo(length,0);g.stroke()
 shine(g,w*.042,.54)
 shine(g,w*.036,.28,length,0)
 g.restore()
}
function setup(c){
 const res=min(2,window.devicePixelRatio||1)
 const w=c.clientWidth,h=c.clientHeight
 if(!w||!h)return null
 if(c.width!==Math.round(w*res)||c.height!==Math.round(h*res)){c.width=Math.round(w*res);c.height=Math.round(h*res)}
 const g=c.getContext('2d')
 g.setTransform(res,0,0,res,0,0);g.clearRect(0,0,w,h)
 return [g,w,h]
}
function paint(){
 drawPending=false
 if(mode!=='bench')return
 const b=setup(main);if(!b)return
 const [g,w,h]=b
 for (const [key,fn] of [['iris',renderIris],['dial',renderDial],['view',renderScreen]]){
  g.save()
  const at=positions[key]
  g.transform(.044843*w,-.021161*h,0,.160307*h,w*at[0],h*at[1]);fn(g,false);g.restore()
  if(key!=='view'){
    const face=setup($('#'+key+' canvas'))
    if(face){const [f,width,height]=face;f.translate(width/2,height/2);f.scale(width/3.12,height/3.12);fn(f,true)}
  }
 }
 beam(g,w,h,'source','iris',.079,.023,1)
 beam(g,w,h,'iris','dial',.114,.024*aperture,.18+.8*aperture)
 beam(g,w,h,'dial','view',.095,.019*aperture,.14+.72*aperture)
}
function draw(){if(!drawPending){drawPending=true;requestAnimationFrame(paint)}}
function update(manual=false){
 const val=Math.round(aperture*100),ang=Math.round(degree)
 iris.setAttribute('aria-valuenow',val);dial.setAttribute('aria-valuenow',ang)
 iris.setAttribute('aria-valuetext',val+'%');dial.setAttribute('aria-valuetext',ang+'°')
 $('#iris b').textContent=val+'%';$('#dial b').textContent=ang+'°'
 if(manual&&!solved){
   const balance=Math.abs(sin(2*degree*rad))
   const amount=min(aperture/.66,balance)
   progress=clamp((amount-.67)/.285,0,1)
   if(progress>=.999){solved=true;$('#found').textContent=found.textContent}
 }
 found.inert=!solved
 found.setAttribute('aria-hidden',String(!solved))
 found.style.opacity=clamp((progress-.37)/.63,0,1)
 tip.style.opacity=1-clamp(progress*2.9,0,1)
 draw()
}
function adjust(el,delta){
 const before=el===iris?aperture:degree
 if(el===iris)aperture=clamp(aperture+delta*.0061,.18,1)
 else degree=rmod(degree+delta)
 if(el===iris?Math.floor(before*19)!==Math.floor(aperture*19):Math.floor(before/5)!==Math.floor(degree/5))click(el.id)
 update(true)
}
let drag
function begin(el,e,center){
 if(e.button!==0||drag||mode!=='bench')return
 e.preventDefault();prepare()
 const b=el.getBoundingClientRect()
 const [x,y]=center||[b.x+b.width/2,b.y+b.height/2]
 const dx=e.clientX-x,dy=e.clientY-y
 drag={id:e.pointerId,x,y,last:Math.atan2(dy,dx),px:e.clientX,py:e.clientY,linear:!!center||hypot(dx,dy)<b.width*.22||dy>b.height*.5,el}
 e.currentTarget.setPointerCapture(e.pointerId)
 el.focus({preventScroll:true})
}
for(const el of [iris,dial]){
 el.addEventListener('pointerdown',e=>begin(el,e))
 el.addEventListener('keydown',e=>{
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1,Home:-999,End:999}[e.key]
   if(!step)return
   e.preventDefault();prepare()
   if(Math.abs(step)>2){if(el===iris)aperture=step>0?1:.18;else degree=step>0?360:0;update(true);click(el.id)}
   else adjust(el,step*(e.shiftKey?10:el===iris?4:2))
 })
}
$('.tabletop').addEventListener('pointerdown',e=>{
 if(e.target!==e.currentTarget)return
 const b=main.getBoundingClientRect(),nx=(e.clientX-b.left)/b.width,ny=(e.clientY-b.top)/b.height
 for(const el of [iris,dial]){
  const [x,y]=positions[el.id]
  if(Math.abs(nx-x)<.115&&Math.abs(ny-y)<.34)begin(el,e,[b.x+x*b.width,b.y+y*b.height])
 }
})
document.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const a=Math.atan2(e.clientY-drag.y,e.clientX-drag.x)
 const u=drag.linear?((e.clientX-drag.px)-(e.clientY-drag.py))*.94:(rmod((a-drag.last)/rad+180)-180)
 adjust(drag.el,clamp(u,-18,18))
 drag.last=a;drag.px=e.clientX;drag.py=e.clientY
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,()=>{drag=null})
function reset(){
 if(mode==='prism'){$('#reset').click();return}
 solved=false;progress=0;aperture=.68;degree=18;$('#found').textContent='';update()
}
function select(next){
 mode=next
 room.hidden=mode!=='bench'
 hero.classList.toggle('playing',mode!=='bench')
 tools.hidden=mode==='field'
 full.inert=mode==='bench'
 bench.setAttribute('aria-pressed',String(mode==='bench'))
 prism.setAttribute('aria-pressed',String(mode==='prism'))
 if(mode!=='bench')window.dispatchEvent(new Event('resize'));else update()
}
prism.onclick=()=>select('prism')
bench.onclick=()=>select('bench')
$('#restore').onclick=reset
window.addEventListener('field-change',e=>{
 if(e.detail){returnTo=mode;select('field')}
 else select(returnTo)
})
addEventListener('keydown',e=>{
 if(mode==='bench'&&(e.key==='Escape'||e.key.toLowerCase()==='r')&&!e.ctrlKey&&!e.metaKey&&!e.altKey)reset()
})
addEventListener('resize',draw)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&voice)voice.suspend().catch(()=>{})})
select('bench')
})()

