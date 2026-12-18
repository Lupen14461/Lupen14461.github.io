/* A 2-D refracting cross-section, flat poster edition.
   Lengths in CSS pixels, angles in radians except UI state.
   Schott N-SF10 Sellmeier coefficients, vacuum wavelength in micrometers. */
(() => {
'use strict'
const $ = s=>document.querySelector(s)
const scene=$('#darkroom'),canvas=$('#darkroom canvas'),g=canvas.getContext('2d',{alpha:false})
const source=$('#source'),glass=$('#prism'),polar=$('#polar'),surname=$('#surname')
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
  S=min(W*(W/H<.85?.51:.32),H*.465)
  O=[W*(W/H<.85?.464:.48),H*(W/H<.85?.5:.49)]
  C=add(O,mul(shift,S))
  A=along(C,-pi/2+tilt,S/Math.sqrt(3))
  L=along(A,2*pi/3+tilt,S);R=along(A,pi/3+tilt,S)
  E=mix(A,L,t)
  const x=max(26,W*.074,O[0]-.715*H)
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
  if(!scene.clientWidth||!scene.clientHeight)return
  W=scene.clientWidth;H=scene.clientHeight
  canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
  g.setTransform(ratio,0,0,ratio,0,0)
  g.lineJoin='round';g.lineCap='round'
  const tile=document.createElement('canvas');tile.width=tile.height=192
  let c=tile.getContext('2d'),img=c.createImageData(192,192)
  for(let i=0;i<img.data.length;i+=4){img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=Math.floor(seed()*5)}
  c.putImageData(img,0,0);grain=g.createPattern(tile,'repeat')
  coords();draw();announce()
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
const setPos=(el,p,s)=>Object.assign(el.style,{left:p[0]+'px',top:p[1]+'px',width:s+'px',height:s+'px'})
const reveal=$('#reveal'),resetButton=$('#reset')
let active=false,lit=false,lastDelta=null,dose=0
function revealLight(strength){
  if(lit)strength=1
  reveal.style.opacity=String(strength)
  reveal.inert=mode||!lit
  reveal.setAttribute('aria-hidden',String(mode||!lit))
  resetButton.hidden=mode||!active
}
function hideClue(){
  active=false;lit=false;lastDelta=null;dose=0;revealLight(0)
}
function aim(){
  // Fixed target for this optical table, evaluated from its rest position.
  // Exit rays are compared at the same x coordinate as the target.
  const x=W*.845
  const head=along(O,-pi/2+tilt,S/Math.sqrt(3))
  const e=along(head,2*pi/3+tilt,.54*S)
  const n=spectrum[124].n
  function at(i,entry,a){
    const mid=N1-Math.asin(sin(i*d)/n)
    const v=hit(entry,vec(mid),a,vec(pi/3+tilt))
    const beta=N2+Math.asin(n*sin(mid-N2))
    return v[1]+(x-v[0])*Math.tan(beta)
  }
  const y=at(61.7,e,head)
  const span=max(9,at(53.6,e,head)-y)
  return [x,y,at(inc,E,A)-y,span]
}
function align(){
  if(mode||lit)return
  const [x,y,delta,span]=aim()
  if(!active&&Math.abs(delta-span)<.05)return
  active=true
  const threshold=min(.38*span,max(10,.20*span))
  const across=lastDelta!==null&&lastDelta*delta<0
  if(Math.abs(delta)<=threshold||across){
    lit=true
    $('#readout').textContent=tr('Aligned. ','已对准。')+reveal.querySelector('p').textContent
  }
  lastDelta=delta
  dose=clamp(1-(Math.abs(delta)-threshold)/(span-threshold),0,1)
  revealLight(dose*.94)
}
function sight(){
  if(!active||lit)return
  const [x,y]=aim()
  const r=W<600?7:9
  glow([x,y],r*3,'193,228,255',.07+.22*dose,.21)
  g.beginPath();g.arc(x,y,r,0,2*pi)
  g.strokeStyle='rgba(236,245,255,'+(.5+.48*dose)+')'
  g.lineWidth=1.1;g.stroke()
  g.beginPath();g.arc(x,y,1.8,0,2*pi);g.fillStyle='#f8fcff';g.fill()
}
function renderGlass(){
  coords()
  const f=clamp(S/420,.79,1.35)
  poly([A,L,R],gradient(A,mix(L,R,.5),'#161a20','#0c0f13','#090b0e'))
  line([L,A,R,L],gradient(A,L,'#f1f3f6','#bfc4cb','#8f959f'),1.05*f)
  const rays=spectrum.map(trace)
  const violet=rays[0],red=rays.at(-1),center=rays[123]
  // Build a smooth spectrum from thin transverse slices. Each screen location
  // is interpolated between physically traced wavelengths, with display colors.
  const ratio=g.getTransform().a
  const xx=max(red.end[0],violet.end[0])
  const stop=(r,x)=>r.end[1]+(x-r.end[0])*Math.tan(r.out)

  g.save()
  const near=gradient(red.end,violet.end,'#ffe0db','#f9fff9','#c8d6ff')
  poly([E,red.end,violet.end],near)
  line([E,center.end],gradient(E,center.end,'#e1e7f2','#fffdea','#fcfaf2'),f*.95)
  // Interpolate at device-pixel centers. Avoid overdraw and moiré between rays.
  const X=Math.ceil(xx*ratio),Y=Math.floor(red.end[1]*ratio)-1
  const nx=canvas.width-X,ny=min(canvas.height-Y,Math.ceil(violet.tip[1]*ratio)-Y+2)
  const bridge=(X+1)/ratio
  poly([red.end,[bridge,stop(red,bridge)],[bridge,stop(violet,bridge)],violet.end],near)
  const raster=document.createElement('canvas')
  raster.width=nx;raster.height=ny
  const layer=raster.getContext('2d')
  const im=layer.createImageData(nx,ny),buf=im.data
  const bands=rays.slice().reverse().map((ray,i)=>({
    y:stop(ray,(X+.5)/ratio)*ratio-Y-.5,slope:Math.tan(ray.out),
    c:ray.col.split(',').map(Number),
    a:(1-.98*Math.exp(-i/25)-.99*Math.exp(-(295-i)/10))
  }))
  for(let x=0;x<nx;x++){
    let lo=bands[0],a=lo.y
    const progress=x/nx
    const light=225-155*progress**2.25
    for(let i=1;i<bands.length;i++){
      const hi=bands[i],b=hi.y
      for(let y=max(0,Math.ceil(a));y<b&&y<ny;y++){
        const w=(y-a)/(b-a),v=1-w,offset=4*(x+y*nx)
        buf[offset]=lo.c[0]*v+hi.c[0]*w
        buf[offset+1]=lo.c[1]*v+hi.c[1]*w
        buf[offset+2]=lo.c[2]*v+hi.c[2]*w
        buf[offset+3]=(lo.a*v+hi.a*w)*light
      }
      lo.y+=lo.slope;lo=hi;a=b
    }
    lo.y+=lo.slope
  }
  layer.putImageData(im,0,0)
  g.setTransform(1,0,0,1,0,0)
  g.drawImage(raster,X,Y)
  g.restore()
  line([P,E],'#e9edf519',4*f)
  line([P,E],'#fffef9',1.18*f)
  glow(E,8*f,'223,232,248',.23,.1)
  glow(P,(11+glimmer*3)*f,'207,227,255',.30,.16)
  g.beginPath();g.arc(...P,2.85*f,0,2*pi);g.fillStyle='#fffcf5';g.fill()
  sight()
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
  if(!W||!H||!scene.clientWidth)return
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
  reveal.hidden=mode;revealLight(dose*.94)

  surname.setAttribute('aria-pressed',String(on))
  polar.hidden=!on;glass.hidden=source.hidden=on
  $('#exit').hidden=!on
  window.dispatchEvent(new CustomEvent('field-change',{detail:on}))
  redraw();announce()
}
function reset(){hideClue();inc=53.6;t=.54;shift=[0,0];pol=34;coords();redraw();announce()}
scene.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return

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
  align();redraw()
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
  align();redraw();announce()
})
document.addEventListener('keydown',e=>{
  if(!W||!H||!scene.clientWidth)return
  if(e.key==='Escape'){
    if(mode){toggle(false);surname.focus()}
    else reset()
  }
  if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)reset()
})

surname.onclick=()=>toggle(!mode)
const leave=()=>{if(mode){toggle(false);surname.focus({preventScroll:true})}}
$('#exit').onclick=leave
$('#exit').addEventListener('pointerup',e=>{if(e.pointerType==='touch')leave()})
resetButton.onclick=()=>{reset();source.focus({preventScroll:true})}
resetButton.addEventListener('pointerup',e=>{if(e.pointerType==='touch')reset()})
scene.classList.add('ready')
addEventListener('resize',project)
project();if(W)announce()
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

