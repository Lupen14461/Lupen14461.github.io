/* A single pass through the live type. No remote dependencies. */
;(()=>{
'use strict'
const label=document.querySelector('header .wordmark')
const canvas=document.getElementById('glint')
if(!label||!canvas||!document.fonts||!canvas.getContext('2d'))return
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let source,paint,ready=false,task=0,ended=-5000,requested=0
const ctx=canvas.getContext('2d')
function still(){
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 ctx.clearRect(0,0,870,262);ctx.drawImage(source,160,70)
}
function initialize(){
 source=document.createElement('canvas');source.width=550;source.height=122
 const g=source.getContext('2d'),text='Sicheng Tian'
 g.font='900 84px Ming';g.textAlign='left';g.textBaseline='alphabetic'
 g.letterSpacing='-1.6px';g.wordSpacing='2.8px';g.fontKerning='normal'
 const metrics=g.measureText(text),height=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent
 const scale=Math.min(1.055,544/(metrics.actualBoundingBoxRight+metrics.actualBoundingBoxLeft))
 const inkWidth=(metrics.actualBoundingBoxRight+metrics.actualBoundingBoxLeft)*scale
 g.fillStyle='#f4f3ef';g.translate((550-inkWidth)/2,Math.round((122-height)*.5+metrics.actualBoundingBoxAscent))
 g.scale(scale,1);g.fillText(text,metrics.actualBoundingBoxLeft,0)
 still();label.classList.add('drawn');ready=true
 if(requested)run(requested)
}
function finish(){
 if(!task)return
 cancelAnimationFrame(task);task=0;still();ended=performance.now()
 delete label.dataset.pass
}
function run(direction){
 if(reduce.matches||document.hidden||task||performance.now()-ended<340)return
 if(!ready){requested=direction;return}
 if(!paint)paint=spectrumPainter(canvas,source)
 const start=performance.now()
 label.dataset.pass=String(direction)
 function update(now){
  const u=Math.max(0,(now-start)/1860)
  if(u>=1){finish();return}
  if(u>0)paint(u,direction,2,2)
  task=requestAnimationFrame(update)
 }
 task=requestAnimationFrame(update)
}
function direct(e){
 const b=label.getBoundingClientRect()
 run(e.clientX<b.left+b.width*.5?1:-1)
}
label.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!e.buttons)direct(e)})
label.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')direct(e)})
label.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))run(1)})
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
reduce.addEventListener('change',finish)
document.fonts.load('900 42px Ming','Sicheng Tian').then(f=>{if(f.length)initialize()}).catch(()=>{})

function spectrumPainter(canvas,source){
 const {max,min,sin,cos,abs,exp,PI,pow,round,floor}=Math
 const ctx=canvas.getContext('2d'),smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
 let grain
 function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function fog(x,y,rx,ry,col,p){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
 const grad=ctx.createRadialGradient(0,0,0,0,0,1)
 for(const [d,a] of [[0,1],[.12,.8],[.27,.46],[.55,.14],[.84,.022],[1,0]])grad.addColorStop(d,'rgba('+col+','+a+')')
 ctx.globalAlpha=min(1,p);ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function tip(a,w,len,color,alpha,offset=0){
 ctx.save();ctx.rotate(a);ctx.translate(0,offset)
 const g=ctx.createLinearGradient(0,0,len,0)
 for(const [t,o] of [[0,1],[.13,.99],[.46,.68],[.73,.4],[1,0]])g.addColorStop(t,'rgba('+color+','+o+')')
 ctx.globalAlpha=min(1,alpha);ctx.fillStyle=g
 ctx.beginPath();ctx.moveTo(-.5,-w)
 ctx.bezierCurveTo(len*.18,-w*.31,len*.63,-.52,len,0)
 ctx.bezierCurveTo(len*.63,.52,len*.18,w*.31,-.5,w)
 ctx.closePath();ctx.fill();ctx.restore()
}

  grain=[]
 let seed=127
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<5;j++){
  const grainFrame=surface(192,192),g=grainFrame.getContext('2d'),im=g.createImageData(192,192)
  for(let k=0;k<im.data.length;k+=4){
   const u=(k/4%192-96)/92,v=(Math.floor(k/768)-96)/76
   im.data[k]=218;im.data[k+1]=239;im.data[k+2]=255
   im.data[k+3]=round(255*pow(rnd(),2.4)*pow(max(0,1-u*u-v*v),1.9))
  }
  g.putImageData(im,0,0);grain.push(grainFrame)
 }
 const W=550,H=162,ink=surface(W,H),g=ink.getContext('2d',{willReadFrequently:true})
 g.drawImage(source,0,20,W,122)
 const mat=new Float32Array(W*(H+96)),raw=g.getImageData(0,0,W,H).data
 let left=W,right=0
 for(let i=0;i<W*H;i++){
  const k=4*i
  mat[i+48*W]=raw[k+3]/255
  if(mat[i+48*W]>.48){left=min(left,i%W);right=max(right,i%W)}
 }
 left/=2;right/=2
 const sparkPoints=[[14,17,1],[33,17,.51],[48,45,.57],[69,14,.91],[104,34,.5],[126,47,.70],[151,25,.89],[194,17,1],[215,17,.39],[238,45,.72],[259,25,.84]]
 // Locate the nearest actual illuminated stroke even when the script font changes.
 const anchors=sparkPoints.map(([x,y,a])=>{
  let best=Infinity,px=x,py=y
  for(let j=round(y*2)-16;j<=round(y*2)+16;j++)for(let i=round(x*2)-16;i<=round(x*2)+16;i++){
   const d=(i/2-x)**2+(j/2-y)**2
   if(mat[(j+68)*W+i]>.85&&d<best){best=d;px=i/2;py=j/2}
  }
  return [px,py,a]
 })
 function sample(i,dy){
  const n=floor(dy),a=soft[i+n*W]
  return a+(dy-n)*(soft[i+(n+1)*W]-a)
 }
 const soft=mat.slice();for(let i=3*W;i<mat.length-3*W;i++)soft[i]=(.27*mat[i]+.21*(mat[i-W]+mat[i+W])+.115*(mat[i-2*W]+mat[i+2*W])+.04*(mat[i-3*W]+mat[i+3*W]))
 const px=g.createImageData(W,H),dst=px.data
 // A horizontal spectral streak, with a bright core, soft wings and a smoothly varying spectrum.
 const spectrum=[[85,19,213],[60,84,255],[35,181,255],[98,249,245],[168,255,191],[250,248,166],[255,182,77],[255,93,51],[240,24,46]]
 const strip=surface(800,160),sc=strip.getContext('2d'),line=sc.createImageData(800,160)
 for(let row=0;row<160;row++)for(let col=0;col<800;col++){
  const u=(col-400)/400,d=(row-80)/80,fall=1-smooth((abs(u)-.77)/.225)
  const z=d/(.51+.035*cos(u*3.4))
  const k=min(7.999,max(0,(z+1)*4)),i=floor(k),f=k-i,p=(row*800+col)*4
  const halo=exp(-z*z*1.35)
  const ridge=.48+.16*exp(-z*z*6)+.26*exp(-z*z*145)+.09*(1+cos(z*24))*.5
  const amount=fall*(.20*halo+ridge*smooth((1.22-abs(z))/.54))
  for(let j=0;j<3;j++){
   const channel=(1-f)*spectrum[i][j]+f*spectrum[i+1][j]
   line.data[p+j]=min(255,channel*amount+165*exp(-z*z*208)*fall)
  }
  const lum=max(1,line.data[p],line.data[p+1],line.data[p+2]);for(let c=0;c<3;c++)line.data[p+c]*=255/lum
  line.data[p+3]=lum*smooth((1-abs(u))*5)*smooth((1-abs(d))*5)
 }
 sc.putImageData(line,0,0)
 // Soft spectral wings. Keep the white core a separate, constant-width line.
 const wings=surface(800,256),cs=wings.getContext('2d'),spread=cs.createImageData(800,256)
 const hues=[[79,32,214],[80,56,255],[34,130,255],[42,213,250],[115,239,177],[244,220,90],[255,146,32],[245,62,46],[227,14,55]]
 for(let row=0;row<256;row++)for(let col=0;col<800;col++){
   const u=(col-400)/400,d=(row-128)/128,fall=1-smooth((abs(u)-.56)/.44)
   const z=d/(.51+.05*cos(3*u)+.014*sin(u*7)),k=min(7.999,max(0,(z+1)*4)),i=floor(k),f=k-i,p=(row*800+col)*4
   const body=.27*exp(-1.5*z*z)+.115*exp(-4*z*z)+.065*exp(-20*z*z)
   const ripple=1+.09*sin(z*18+.2)+.04*cos(z*35+u)
   const radiance=(body+.057*exp(-.47*z*z))*ripple*fall*(.87+.13*cos(u*5))*smooth((1-abs(d))/.4)
   for(let j=0;j<3;j++)spread.data[p+j]=(1-f)*hues[i][j]+f*hues[i+1][j]
   spread.data[p+3]=255*radiance
 }
 cs.putImageData(spread,0,0)
 const scatter=surface(650,242),sg=scatter.getContext('2d')
 function letters(front,dir,grade,wide){
  const scale=[.67,1,1.35][grade],span=[.88,1,1.1][grade]
  dst.fill(0)
  for(let x=0;x<W;x++){
   const delta=dir*(front-x*.5)/span
   if(!wide&&(delta < -68 || delta>102)) continue
   for(let y=0;y<H;y++){
    const delay=delta-(y-79)*.082
    const weight=max(wide*.90,smooth((delay+54)/44)*smooth((94-delay)/78))
    if(weight<=.002)continue
    const i=y*W+x,j=i+W*48,k=i*4,a=mat[j]
    const center=exp(-delay*delay*.0008),slice=(7.1+2.7*center)*scale*weight
    const r1=sample(j,-.41*slice),r2=sample(j,-.83*slice),r3=sample(j,-1.23*slice)
    const b1=sample(j,.41*slice),b2=sample(j,.83*slice),b3=sample(j,1.23*slice)
    if(a+r1+r2+r3+b1+b2+b3<.005)continue
    const peak=1+.22*center,white=.42*a
    const red=(white+.19*r1+.39*r2+.125*r3+.03*b3)*peak
    const green=(.46*a+.45*b1+.19*b2+.20*r1+.065*r2)*peak
    const blue=(white+.15*b1+.43*b2+.14*b3+.018*r3)*peak
    const high=weight*(.92+.08*center)
    dst[k]=11+245*red;dst[k+1]=14+243*green;dst[k+2]=14+241*blue
    dst[k+3]=255*high*min(1,(a+r1+r2+r3+b1+b2+b3)*1.7)
   }
  }
  g.putImageData(px,0,0)
  ctx.drawImage(ink,80,25,275,81)
  sg.clearRect(0,0,650,242)
  sg.filter='blur(5px)';sg.drawImage(ink,50,40);sg.filter='none'
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=.28*scale
  ctx.drawImage(scatter,55,5,325,121)
  ctx.globalAlpha=1
 }
 function star(x,y,level,power,t,grade,seed){
  if(power<.01)return
  const factor=[.79,1,1.16][grade],size=factor*(.34+level*.66)
  const strength=power*(.48+.52*level)
  ctx.save();ctx.translate(x+80,y+35);ctx.rotate(-.179-.036*sin(seed*4))
  fog(0,0,42*size,30*size,'122,199,255',.45*strength)
  fog(0,0,17*size,17*size,'255,251,248',.78*strength)
  fog(0,0,56*size,4*size,'182,225,255',.45*strength)
  fog(0,0,4*size,37*size,'173,218,255',.35*strength)
  for(let i=0;i<4;i++){
   const len=[49,39,45,36][i]*size*(.32+.68*power),theta=i*PI/2
   tip(theta,1.66*size,len*1.10,'90,176,255',.70*strength,-.69)
   tip(theta,1.08*size,len*.84,'255,204,143',.59*strength,.55)
   tip(theta,2.1*size,len,'255,254,243',.98*strength)
   tip(theta,.64,len*1.07,'249,255,255',.92*strength)
  }
  fog(0,0,10*size,10*size,'255,255,255',strength)
  const n=86*size
  ctx.globalAlpha=strength*.19
  ctx.drawImage(grain[(Math.floor(23*t)+seed)%5],-n/2,-n/2,n,n)
  ctx.restore()
 }
 return function draw(t,dir=1,grade=2,width=2){
  ctx.setTransform(2,0,0,2,0,0)
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,435,131)
  if(t<=0||t>=1)return
  const dist=t*(right-left+165)-58,front=dir===1?left+dist:right-dist
  const wide=smooth((t-.04)/.28)*smooth((.97-t)/.28)
  const intensity=wide

  ctx.drawImage(source,80,35,275,61)
  letters(front,dir,grade,wide)
  const scale=[.77,1,1.22][grade],fx=front-dir*5,fy=43-23*smooth((t-.075)/.84)
  ctx.globalAlpha=[.57,.79,1][grade]*intensity
  if(!width)ctx.drawImage(strip,80+137.5-186,35+fy-10.4*scale,372,20.8*scale)
  else{
   const spread=width===1?32:53,cy=35+fy
   const amount=ctx.globalAlpha
   ctx.globalAlpha=amount
   ctx.drawImage(wings,9,cy-spread,417,2*spread)
   ctx.globalAlpha=amount*.63
   ctx.drawImage(strip,24,cy-4.9,387,9.8)
   ctx.globalAlpha=amount*.26
   ctx.drawImage(strip,40,cy-1.6,355,3.2)
   ctx.globalAlpha=1
   fog(217.5,cy,197,.8,'255,255,255',amount*.78)
   fog(fx+80,cy-11,90,spread*.62,'99,174,255',amount*.25)
   fog(fx+80,cy+12,95,spread*.62,'255,125,43',amount*.19)
  }
  ctx.globalAlpha=1
  fog(217.5,35+fy,205,1.25*scale,'255,254,255',intensity*.36)
  fog(217.5,35+fy,205,15.2*scale,'124,203,255',intensity*.18)
  fog(fx+80,35+fy,70*scale,2.1*scale,'255,255,252',intensity*.88)
  fog(fx+80,35+fy,12*scale,18*scale,'255,246,236',intensity*.32)
  for(let k=0;k<anchors.length;k++){
   const [x,y,a]=anchors[k],u=dir*(front-x)-(k%3-1)*3
   const power=max(smooth((u+36)/33)*smooth((60-u)/56),a>.8?wide*.53*(.65+.35*sin(t*12+k*4)):0)
   star(x,y,a,power,t,grade,k)
  }
 }
}

})()
