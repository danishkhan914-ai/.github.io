;(()=>{
const canvas=document.getElementById('hayatIntro'),ctx=canvas.getContext('2d')
if(!ctx)return
const clamp=x=>Math.max(0,Math.min(1,x)),TAU=2*Math.PI
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const ease=x=>1-(1-clamp(x))**4
const paths=['M520 828Q572 699 713 713L695 744Q605 781 563 856Z','M614.5 606C621 658 667 681 713 713C628 714 564 765 534 837Q503 823 470 822Q457 752 514 716C569 682 608 657 614.5 606Z','M563 855C597 782 664 735 744 741Q769 778 758 822C687 827 636 867 614.5 930Q600 885 563 855Z'].map(d=>new Path2D(d))
const c=ctx
let w,h,scale
function size(){
 const ratio=Math.min(2,devicePixelRatio)
 w=canvas.width=Math.round(innerWidth*ratio);h=canvas.height=Math.round(innerHeight*ratio)
 scale=Math.min(w/390,h/724,ratio*1.45)
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function sparkle(x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle='#ffe5ac'
 c.fill(new Path2D('M0 -1 Q.1 -.1 .82 0 Q.1 .1 0 1 Q-.1 .1 -.82 0 Q-.1 -.1 0 -1'));c.restore()
}
function frame(t){
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#010806';c.fillRect(0,0,w,h)
 c.save();c.translate(w/2,h/2);c.scale(scale,scale)
 c.globalAlpha=smooth(t/.28)
 glow(70-t*90,-100,395,'#0a4939')
 glow(-125+70*t,300,395,'#073c2c')
 c.translate(0,-55+46*(1-ease((t-.25)/.48)))
 for(let i=0;i<40;i++){
 const a=i*2.4+t*.12,r=99+i*6+32*t
 c.globalAlpha=(.14+.28*Math.sin(i*17+t*5)**2)*smooth(t/.35)
 c.fillStyle=i%3?'#7eddbc':'#ffdb97';c.beginPath();c.arc(r*Math.cos(a),r*Math.sin(a)*1.35,.45+i%4*.17,0,TAU);c.fill()
 }
 const ring=ease((t-.035)/.62),radius=75+15*ring
 c.globalAlpha=smooth(t/.2)
 for(let k=0;k<2;k++){
 c.beginPath();c.arc(0,0,radius+k*6,-Math.PI/2,-Math.PI/2+TAU*ring)
 c.strokeStyle=k?'#9cdec333':'#ffdc944a';c.lineWidth=.65;c.stroke()
 }
 for(let i=0;i<48*ring;i++){
 const a=TAU*i/48,r=i%6?2:5
 c.beginPath();c.moveTo(90*Math.sin(a),-90*Math.cos(a));c.lineTo((90+r)*Math.sin(a),-(90+r)*Math.cos(a));c.strokeStyle=i%6?'#9deac344':'#ffe6ae99';c.stroke()
 }
 const a=TAU*ring,x=radius*Math.sin(a),y=-radius*Math.cos(a)
 glow(x,y,22,'#ffc36d88');sparkle(x,y,6+3*Math.sin(t*8)**2)
 c.save()
 const zoom=.66+.34*ease((t-.06)/.52)+.017*Math.sin(t*6)
 c.scale(zoom*.333,zoom*.333)
 paths.forEach((path,i)=>{
 c.save()
 const q=ease((t-[.18,.07,.16][i])/.45)
 c.globalAlpha=smooth((t-[.18,.07,.16][i])/.25)
 c.rotate((1-q)*(i===1?-.48:.48))
 c.translate(-614.5+(1-q)*(i===1?-130:110),-768+(1-q)*(i===1?-75:100))
 const g=c.createLinearGradient(490,650,720,880)
 g.addColorStop(0,i?'#ffffff':'#edf8ec');g.addColorStop(.52,i?'#edfff8':'#81a398');g.addColorStop(1,i?'#b9e4d3':'#fff3cf')
 c.fillStyle=g;c.fill(path)
 c.clip(path)
 const u=380+570*smooth((t-.42)/.39),shine=c.createLinearGradient(u-60,800,u+50,770)
 shine.addColorStop(0,'transparent');shine.addColorStop(.5,'#fff9e2b0');shine.addColorStop(1,'transparent')
 c.fillStyle=shine;c.fillRect(440,580,360,380)
 c.restore()
 })
 c.restore()
 c.textAlign='center'
 c.globalAlpha=smooth((t-.26)/.25);c.font='600 50px lora,serif';c.fillStyle='#f3fff9'
 c.fillText('Hayat',0,161+21*(1-ease((t-.26)/.32)))
 c.font='650 10px manrope,sans-serif';c.fillStyle='#ebcf98'
 c.globalAlpha=smooth((t-.36)/.24)
 Array.from('PLANNER 2027').forEach((ch,i)=>c.fillText(ch,(i-5.5)*(10.6+4*(1-ease((t-.36)/.3))),191))
 c.globalAlpha=smooth((t-.16)/.3)
 c.fillStyle='#ffffff21';c.fillRect(-49,232,98,1.7)
 const progress=smooth((t-.15)/.7)
 c.fillStyle='#84dbb6';c.fillRect(-49,232,98*progress,1.7)
 glow(-49+98*progress,233,8,'#9afedd66')
 c.restore()
}
size()
if(window.renderHayatVideo){window.hayatFrame=frame;return}
function finish(){canvas.remove();removeEventListener('resize',size)}
if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off'){finish();return}
const start=performance.now()
function tick(now){
 const t=clamp((now-start)/2200)
 if(t>=1||!canvas.isConnected||document.documentElement.dataset.motion==='off'){finish();return}
 frame(t);canvas.style.opacity=1-smooth((t-.83)/.17)
 requestAnimationFrame(tick)
}
addEventListener('resize',size)
canvas.onclick=finish
canvas.onpointerdown=finish
addEventListener('keydown',finish,{once:true})
setTimeout(finish,2800)
tick(start)
})()
