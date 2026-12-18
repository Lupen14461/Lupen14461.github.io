/* A 2-D refracting cross-section, with a decorative beveled glass body.
   Lengths in CSS pixels, angles in radians except UI state.
   Schott N-SF10 Sellmeier coefficients, vacuum wavelength in micrometers. */
(() => {
'use strict'
const $ = s=>document.querySelector(s)
const scene=$('#darkroom'),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false})
const source=$('#source'),glass=$('#prism'),polar=$('#polar'),menu=$('#menu'),surname=$('#surname')
const zh=document.documentElement.lang==='zh-CN', tr=(a,b)=>zh?b:a
const pi=Math.PI,d=pi/180,{sin,cos,min,max,hypot}=Math
const clamp=(v,a,b)=>min(max(a,v),b)
const add=([x,y],[u,v])=>[x+u,y+v], sub=([x,y],[u,v])=>[x-u,y-v]
const mul=([x,y],s)=>[x*s,y*s], det=([x,y],[u,v])=>x*v-y*u
const vec=(a,r=1)=>[r*cos(a),r*sin(a)],along=(p,a,r)=>add(p,vec(a,r))
const mix=(p,q,t)=>add(p,mul(sub(q,p),t))
const hit=(p,v,a,w)=>add(p,mul(v,det(sub(a,p),w)/det(v,w)))
const tilt=-7*d,N1=pi/6+tilt,N2=-pi/6+tilt
function index(w){
  const u=(w/1000)**2
  return Math.sqrt(1+1.62153902*u/(u-.012224146)+.256287842*u/(u-.0595736775)+1.64447552*u/(u-147.468793))
}
const palette=[[405,101,41,214],[425,77,43,240],[450,45,95,255],[475,19,182,251],[492,19,242,207],[515,35,236,117],[536,137,231,61],[565,255,234,61],[587,255,172,40],[615,255,83,27],[650,241,39,26],[700,158,17,14]]
function rgb(w) {
  let k=1
  while(palette[k][0]<w)k++
  const a=palette[k-1],b=palette[k],t=(w-a[0])/(b[0]-a[0])
  return [1,2,3].map(i=>Math.round(a[i]*(1-t)+b[i]*t)).join(',')
}
const spectrum=Array.from({length:296},(_,i)=>({w:405+i,n:index(405+i),col:rgb(405+i)}))
let W,H,S,C,A,L,R,E,P,O,theta,inc=53.6,t=.54,pol=34,mode=false,drag=null,queued=false,glimmer=0
let shift=[0,0],grain,grainSeed=652
const seed=()=> (grainSeed=(Math.imul(grainSeed,1664525)+1013904223)>>>0)/4294967296
function coords(){
  S=min(W*(W/H<.85?.51:.32),H*.51)
  O=[W*(W/H<.85?.462:.479),H*(W/H<.85?.52:.508)]
  C=add(O,mul(shift,S))
  A=along(C,-pi/2+tilt,S/Math.sqrt(3))
  L=along(A,2*pi/3+tilt,S);R=along(A,pi/3+tilt,S)
  E=mix(A,L,t)
  const x=max(26,W*.074,C[0]-H*.891)
  const allowed=Math.atan2(H*.91-E[1],E[0]-x)/d+N1/d
  inc=clamp(inc,51.25,max(51.25,min(70,allowed)))
  theta=N1-inc*d
  P=[x,E[1]+(x-E[0])*Math.tan(theta)]
}
function trace(k){
  const inside=N1-Math.asin(sin(inc*d)/k.n)
  const end=hit(E,vec(inside),A,sub(R,A))
  const out=N2+Math.asin(k.n*sin(inside-N2))
  return {end,out,col:k.col,tip:along(end,out,(W+6-end[0])/cos(out))}
}
function project(){
  const ratio=min(2,window.devicePixelRatio||1)
  W=scene.clientWidth;H=scene.clientHeight
  canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
  g.setTransform(ratio,0,0,ratio,0,0)
  g.lineJoin='round';g.lineCap='round'
  const tile=document.createElement('canvas');tile.width=tile.height=192
  let c=tile.getContext('2d'),img=c.createImageData(192,192)
  for(let i=0;i<img.data.length;i+=4){img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=Math.floor(seed()*5)}
  c.putImageData(img,0,0);grain=g.createPattern(tile,'repeat')
  coords();draw()
}
function stops(a,list){list.forEach((v,i)=>a.addColorStop(i/(list.length-1),v));return a}
function gradient(p,q,...list){return stops(g.createLinearGradient(...p,...q),list)}
function line(points,color,width=1,closed=false){
  g.beginPath();points.forEach(p=>g.lineTo(...p))
  if(closed)g.closePath()
  if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}else{g.fillStyle=color;g.fill()}
}
const poly=(points,color)=>line(points,color,0,true)
function glow(p,r,color,strength=.5,fall=.32){
  let a=g.createRadialGradient(...p,0,...p,r)
  for(const [x,v] of [[0,1],[.12,.52],[.38,fall],[.7,fall*.26],[1,0]]) a.addColorStop(x,'rgba('+color+','+v*strength+')')
  g.fillStyle=a;g.fillRect(p[0]-r,p[1]-r,r*2,r*2)
}
function flare(p,r,col){
  g.save();g.globalCompositeOperation='lighter'
  glow(p,r*4.5,col,.28,.08);glow(p,r,col,.6,.16);glow(p,r*.22,'239,246,255',.94,.18)
  g.restore()
}
const setPos=(el,p,s)=>Object.assign(el.style,{left:p[0]+'px',top:p[1]+'px',width:s+'px',height:s+'px'})
function body(){
  const back=vec(-28*d,.106*S),outer=[A,R,L],rear=outer.map(p=>add(p,back))
  const [a,r,l]=rear
  glow(C,.83*S,'33,54,78',.23,.37)
  glow(add(C,[0,.36*S]),.41*S,'71,88,103',.10)
  poly(rear,gradient(a,l,'#1c2633','#050609','#15202b','#0e1015'))
  line(rear,'#9fb5cf86',1,true)
  const q=mix(a,r,.5)
  poly([A,a,r,R],gradient(mix(A,R,.5),q,'#445161','#202832','#101318','#384653','#171e26','#7d8b98','#28323e'))
  poly([A,a,r,R],gradient(A,R,'#f3fcff90','#878ea62a','#03070ebc','#28405a50','#d4e5e55b'))
  poly([R,r,l,L],gradient(L,l,'#718093','#2b3c53','#090f19','#688093','#dae4ff54'))
  poly([A,R,L],gradient(L,R,'#17202bce','#28344330','#06111ca6','#16202bb0','#11141e45'))
  poly([A,R,L],gradient(A,mix(L,R,.5),'#d0e6ff47','#21334137','#060a1090','#0b0e1383','#10171ea3'))
  line([l,a,r,l],'#adc7f272',.75)
  for(let i=0;i<3;i++){
    const p=outer[i],q=outer[(i+1)%3],mid=mix(p,q,.5),offset=sub(C,mid)
    const U=f=>mix(p,C,f),V=f=>mix(q,C,f)
    const bevel=(t1,t2,colors)=>poly([U(t1),V(t1),V(t2),U(t2)],gradient(mix(mid,C,t1),mix(mid,C,t2),...colors))
    bevel(.001,.022,['#dbe6f5ad','#8c9fb57d','#1418238a','#465a7180'])
    bevel(.022,.048,['#647a9261','#0e1c2761','#b6cce339'])
    line([U(.051),V(.051)],gradient(p,q,'#e1f2ff85','#6f82983f','#e8faff87'),.68)
    line([p,q],gradient(p,q,'#d7e6ff','#f3faff98','#9baac391','#d2e8ff84','#f8fdff'),1.25)
    line([p,rear[i]],'#cbdaf7bd',1)
    line([U(.015),V(.015)],gradient(p,q,'#f7ffff50','#a9d2fa0b','#e5f4ff77'),1)
    glow(p,.06*S,'184,215,255',.28,.11)
  }
  g.save()
  line([A,R,L],'#899aac22',1,true);g.clip()
  for(let i=0;i<3;i++){
    const p=outer[i],q=outer[(i+1)%3]
    poly([p,q,add(q,back),add(p,back)],gradient(p,q,'#bcd6ff12','#365a801a','#bdd4ef30'))
  }
  poly([A,mix(A,R,.88),mix(L,R,.37)],gradient(L,R,'#08101908','#bfdbff08','#96aece1a'))
  g.fillStyle=grain;g.fillRect(0,0,W,H)
  g.restore()
}
function renderGlass(){
  coords()
  body()
  const waves=spectrum.map(trace)
  const middle=waves[120],last=waves.at(-1),first=waves[0]
  g.save()
  const f=max(.7,min(S/405,1.3))
  const shaft=gradient(P,E,'#f6fbff','#e1eaff','#fcfeff')
  for(const [w,alpha] of [[24,.018],[12,.034],[6,.085],[3,.23],[1.38,.95]]){
    g.globalAlpha=alpha
    line([P,E],shaft,w*f)
  }
  g.globalAlpha=1
  const p1=mix(E,middle.end,.5)
  poly([E,first.end,last.end],gradient(E,middle.end,'#f3f9ff','#e6f4ffcf','#c7d7f63b'))
  for(let i=waves.length-1;i>0;i--){
    const a=waves[i],b=waves[i-1]
    const c=a.col
    const base=gradient(a.end,a.tip,'rgba('+c+',.86)','rgba('+c+',.98)','rgba('+c+',.90)','rgba('+c+',.77)')
    g.globalAlpha=(.92-.51*Math.exp(-(i-1)/8)-.41*Math.exp(-(waves.length-i)/21))
    const pts=[a.end,b.end,b.tip,a.tip]
    poly(pts,base)
    line([a.end,a.tip],base,max(.85,hypot(...sub(a.tip,b.tip))*1.12))
    line([E,a.end],'rgba('+c+',.092)',1.55*f)
  }
  g.globalAlpha=1
  const span=sub(first.end,last.end)
  const ea=add(last.end,mul(span,-.14)),eb=add(first.end,mul(span,.12))
  glow(ea,.135*S,'243,70,42',.24,.15)
  glow(eb,.165*S,'118,106,246',.36,.18)
  for(const [p,col] of [[first,'115,77,211'],[last,'239,74,32'],[middle,'52,226,194']]){
    for(const [w,alpha] of [[30,.02],[15,.03],[8,.043]]){
      line([p.end,p.tip],'rgba('+col+','+alpha+')',w*f)
    }
  }
  const fade=gradient(middle.end,middle.tip,'#03040500','#0304050e','#0304052f','#03040571')
  poly([first.end,first.tip,last.tip,last.end],fade)
  g.globalCompositeOperation='screen'
  poly([E,along(E,theta+pi/2,1.35*f),mix(first.end,last.end,.5)],'#f3f8ffba')
  line([E,mix(E,middle.end,.43)],gradient(E,p1,'#ffffff','#ffffff00'),1.6*f)
  line([mix(E,A,.14),mix(E,L,.2)],gradient(mix(E,A,.14),mix(E,L,.2),'#ffffff00','#eafaff','#ffffff00'),1.45*f)
  line([ea,eb],gradient(ea,eb,'#ffc7a6','#ecffda','#9be5ff','#b4a1ff'),1.1*f)
  flare(E,15*f,'164,202,255');flare(P,(16+glimmer*7)*f,'207,227,255')
  glow(P,3.8*f,'255,255,255',1,.98)
  g.restore()
  setPos(source,P,58);setPos(glass,C,S*.67)
}
// An artistic microscope field. Intensity follows a squared projection for each bundle.
function renderFibers(){
  const o=[.5*W,.54*H],r=min(W*.385,H*.32)
  setPos(polar,o,2*r)
  glow(o,1.08*r,'17,62,62',.44,.55)
  g.save()
  g.beginPath();g.arc(...o,r,0,2*pi);g.clip()
  g.fillStyle=grain;g.fillRect(0,0,W,H)
  grainSeed=777
  g.globalCompositeOperation='lighter'
  for(let i=0;i<820;i++){
    let p=along(o,seed()*pi*2,r*Math.sqrt(seed()))
    glow(p,r*(.001+seed()*.006),'105,200,193',seed()*.52)
  }
  for(const a of [0,90]){
    const power=cos((pol-a)*d)**2
    for(const j of [-.52,0,.52]){
      g.save();g.translate(...o);g.rotate(a*d);g.translate(0,r*j)
      for(let f=0;f<31;f++){
        let spread=(seed()-.5)*.084, offset=seed()*5
        let lift=seed()*.08,alpha=(.08+.92*power)*(.17+seed()*.52)
        let start=-.52-seed()*.08,end=.52+seed()*.07
        let pts=[]
        for(let x=start;x<end;x+=.0075){
          let y=spread+.011*sin(x*9+offset)+.006*sin(x*30+offset)+(.5-seed())*.004+lift*x*x
          pts.push([r*x,r*y])
        }
        line(pts,'rgba(39,184,164,'+(alpha*.072)+')',.037*r)
        line(pts,'rgba(86,232,193,'+alpha+')',max(.36,seed()*.004*r))
      }
      g.restore()
    }
  }
  g.restore()
  g.beginPath();g.arc(...o,r,0,2*pi);g.strokeStyle='#c2dfdf5c';g.lineWidth=1;g.stroke()
  for(let i=0;i<180;i+=3)for(const a of [i,i+180]){
    line([along(o,a*d,r*1.012),along(o,a*d,r*(i%15?1.026:1.05))],'#a2bac577',.8)
  }
  for (const a of [pol,pol+180]){
    line([along(o,a*d,.84*r),along(o,a*d,r*1.07)],'#b5fce1',1.8)
    glow(along(o,a*d,r),r*.055,'136,255,194',.88)
  }
}
function draw(){
  queued=false
  g.fillStyle='#030405';g.fillRect(0,0,W,H)
  if(mode)renderFibers();else renderGlass()
}
function redraw(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function announce(){
  $('#readout').textContent=mode?tr('Analyzer ','偏振角 ')+Math.round(pol)+'°':tr('Incidence ','入射角 ')+inc.toFixed(1)+'° · '+tr('Entry ','入射点 ')+Math.round(t*100)+'%'
}
function movePrism(delta){
  const old=C.slice()
  let next=add(shift,mul(delta,1/S))
  next=[clamp(next[0],-.15,.17),clamp(next[1],-.052,.15)]
  if (W>680 && H>500 && W/H>1.17) next[0]=max(next[0],-.058)
  const newA=add(A,sub(add(O,mul(next,S)),old))
  const k=det(sub(P,newA),vec(theta))/det(sub(L,A),vec(theta))
  if(k<.26||k>.80)return
  shift=next;t=k
  coords()
}
function toggle(on){
  mode=on;drag=null
  $('#swap').textContent=on?tr('Back to prism','返回棱镜'):tr('Try polarization','体验偏振')
  $('#guide').textContent=on?tr('Drag around the dial. Brightness follows the analyzer angle in this artistic model.','沿圆周拖动，观察纤维笔画随检偏方向交替明暗。这是艺术示意。'):tr('Drag the white light up or down. Move the prism to shift the entry point. Arrow keys work too.','上下拖动白光改变入射角，移动棱镜改变入射点，也可用方向键调节。')
  surname.setAttribute('aria-pressed',String(on))
  polar.hidden=!on;glass.hidden=source.hidden=on
  $('#exit').hidden=!on
  redraw();announce()
}
function reset(){inc=53.6;t=.54;shift=[0,0];pol=34;coords();redraw();announce()}
scene.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return
  if(menu.open){menu.open=false;return}
  let p=[e.clientX,e.clientY]
  const close=hypot(...sub(p,C))<S*.51
  drag={id:e.pointerId,kind:mode?'turn':close&&e.target!==source?'glass':'light',p,y:P[1]}
  scene.setPointerCapture(e.pointerId)
  if(mode){pol=Math.atan2(p[1]-.54*H,p[0]-.5*W)/d;redraw()}
})
scene.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const p=[e.clientX,e.clientY]
  if(mode)pol=Math.atan2(p[1]-.54*H,p[0]-.5*W)/d
  else if(drag.kind==='glass'){
    movePrism(sub(p,drag.p));drag.p=p
  }else{
    inc=N1/d+Math.atan2(drag.y+p[1]-drag.p[1]-E[1],E[0]-P[0])/d
    coords()
  }
  redraw()
})
for(const e of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(e,()=>{drag=null;announce()})
for(const el of [source,glass,polar])el.addEventListener('keydown',e=>{
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!dir)return
  e.preventDefault()
  const speed=e.shiftKey?2.5:1
  if(mode)pol=(pol+(dir[0]+dir[1])*5*speed+360)%360
  else if(el===source){inc+=(dir[0]+dir[1])*speed;coords()}
  else movePrism(mul(dir,speed*S*.019))
  redraw();announce()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(menu.open){menu.open=false;menu.querySelector('summary').focus()}
    else if(mode){toggle(false);surname.focus()}
    else reset()
  }
  if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)reset()
})
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false})
surname.onclick=()=>toggle(!mode)
const leave=()=>{if(mode){toggle(false);surname.focus({preventScroll:true})}}
$('#exit').onclick=leave
$('#exit').addEventListener('pointerup',e=>{if(e.pointerType==='touch')leave()})
$('#swap').onclick=()=>{menu.open=false;toggle(!mode);(mode?polar:source).focus()}
$('#reset').onclick=()=>{menu.open=false;reset();(mode?polar:source).focus()}
$('.controls').hidden=false
scene.classList.add('ready')
addEventListener('resize',project)
project();announce()
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const start=performance.now()
 function welcome(time){
   let u=clamp((time-start)/2400,0,1)
   glimmer=sin(2*pi*u)**2
   redraw()
   if(u<1&&!drag&&!mode)requestAnimationFrame(welcome)
 }
 requestAnimationFrame(welcome)
}
})()

