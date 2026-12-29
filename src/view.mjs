const amber='#ff934e', good='#72e2bd'
const colors=['#78bfff','#83d7d0','#bbabfc','#ff9954','#76dbac']
const sea=new Image(), ship=new Image()
sea.src='sea.png'
ship.src='eagle.png'
function surface(canvas) {
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)) {
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
  }
  const c=canvas.getContext('2d')
  c.setTransform(ratio,0,0,ratio,0,0)
  c.clearRect(0,0,w,h)
  return [c,w,h]
}
function line(c,x,y,u,v,color,width=1){
  c.beginPath(); c.strokeStyle=color;c.lineWidth=width
  c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function glow(c,x,y,r,rgb,strength) {
  const gradient=c.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,'rgba('+rgb+','+strength+')')
  gradient.addColorStop(1,'rgba('+rgb+',0)')
  c.fillStyle=gradient;c.fillRect(x-r,y-r,2*r,2*r)
}
const backdrop=document.createElement('canvas')
let cache=''
function landscape(c,w,h){
  const id=[w,h,devicePixelRatio,sea.naturalWidth].join()
  if(id!==cache) {
    cache=id
    backdrop.width=c.canvas.width;backdrop.height=c.canvas.height
    const b=backdrop.getContext('2d')
    b.setTransform(c.getTransform())
    b.fillStyle='#000000';b.fillRect(0,0,w,h)
    if(sea.naturalWidth){
      // Keep Earth circular on panoramic and tall displays alike.
      const iw=sea.naturalWidth,ih=sea.naturalHeight
      const earth=Math.min(w*1.05,h*2.08),skyH=earth*ih/iw
      const base=h*.31-skyH*.303+(w<590?40:0)
      b.drawImage(sea,0,0,iw,ih*.49,w*.797-earth*.817,base,earth,skyH*.49)
      const fade=b.createLinearGradient(0,0,0,h)
      fade.addColorStop(0,'#000000');fade.addColorStop(.24,'#00000000')
      fade.addColorStop(.44,'#00000000');fade.addColorStop(.53,'#000000')
      b.fillStyle=fade;b.fillRect(0,0,w,h)
      const terrainW=Math.max(w,h*1.7)
      const top=Math.min(.54,base/h+skyH/h*.49)
      b.drawImage(sea,0,ih*.49,iw,ih*.51,(w-terrainW)*.5,h*top,terrainW,h*(1-top))
    }
    let seed=913
    const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
    for(let i=0;i<w*h/1350;i++){
      const x=rand()*w,y=rand()*h*.705
      if(x>w*.68&&x<w*.91&&y<h*.51 || (y>h*.57&&(x<w*.24||x>w*.81)))continue
      dot(b,x,y,rand()*.85+.15,'rgba(203,223,255,'+(rand()*.68+.12)+')')
    }
    const shade=b.createLinearGradient(0,h*.6,0,h)
    shade.addColorStop(0,'#0d142000');shade.addColorStop(.62,'#0d142033');shade.addColorStop(1,'#05070ada')
    b.fillStyle=shade;b.fillRect(0,0,w,h)
  }
  c.drawImage(backdrop,0,0,w,h)
}
function exhaust(c,size,power,t){
  if(power<.01)return
  const len=size*(.38+power*.92)*(.97+.05*Math.sin(t*69))
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,0,len*.24,size*.42,'255,96,12',.24+power*.38)
  const path=c.createLinearGradient(0,0,0,len)
  path.addColorStop(0,'#fffde2');path.addColorStop(.21,'#ffc964')
  path.addColorStop(.59,'#ff762591');path.addColorStop(1,'#ff591400')
  c.fillStyle=path
  for(let i=0;i<19;i++){
    const x=size*.113*(i-9)/9
    c.globalAlpha=.22
    c.beginPath();c.moveTo(x,0);c.lineTo(x+size*.06,0)
    c.lineTo(x*3+Math.sin(15*t+i)*size*.065,len*(.82+.21*Math.sin(27*t+i)));c.fill()
  }
  c.globalAlpha=.95;glow(c,0,0,size*.18,'255,220,140',1)
  c.restore()
}
function beacon(c,x,y,r,t,id){
  c.save();c.translate(x,y)
  c.shadowBlur=9;c.shadowColor='#ff6400'
  c.fillStyle='#ff944312'
  for(const f of [1,.67,.34]){
    c.beginPath();c.ellipse(0,0,r*f,r*.185*f,0,0,Math.PI*2)
    c.strokeStyle='#ffa554';c.lineWidth=1.6;c.stroke();c.fill()
  }
  line(c,-r-9,0,r+9,0,'#ffc476')
  for(const u of [-r,r]){
    line(c,u,0,u,-15,'#ffc689',2)
    dot(c,u,-16,2.4,'#ffe1ac')
    glow(c,u,-16,14,'255,114,9',.68+.24*Math.sin(t*4))
  }
  c.shadowBlur=0
  const left=x+r+90>c.canvas.clientWidth
  c.scale(left?-1:1,1)
  line(c,5,-5,24,-40,amber)
  line(c,24,-40,39,-40,amber)
  c.translate(41,-40);c.scale(left?-1:1,1)
  c.fillStyle='#191209ed';c.strokeStyle='#ee8a40';c.lineWidth=1
  c.beginPath();c.roundRect(left?-57:0,-12,57,24,4);c.fill();c.stroke()
  c.textAlign='center';c.fillStyle='#ffac69';c.font='500 12px Plex,monospace'
  c.fillText('LZ-0'+id,left?-28:28,4)
  c.restore()
}
export function drawScene(canvas,flight,seconds) {
  const {frames,index,start,mission,visible}=flight
  const [c,w,h]=surface(canvas)
  if(!w||!h)return
  const s=frames[index],small=w<590
  landscape(c,w,h)
  const padY=h*.867,padX=w*(small?.71:.665)
  const sz=Math.min(w*.174,h*.255,160)
  const sy=(padY-h*(small?.47:.435))/Math.max(start[0],s[0])
  const sx=Math.min(w*.425/Math.abs(start[1]),(s[1]>0?w*.23:w*.55)/Math.max(1,Math.abs(s[1])))
  const X=f=>padX+f[1]*sx,Y=f=>padY-f[0]*sy
  const x=X(s),y=Y(s)
  if(!small){
    const step=start[0]>500?200:100
    c.textAlign='left';c.font='11px Plex,monospace'
    for(let i=0; i*step*sy/5<padY-112 && i<100; i++){
      const dy=padY-i*step*sy/5
      line(c,25,dy,i%5?31:39,dy,i%5?'#cfe0f456':'#e9f2ffae')
      if(i%5===0){
        c.fillStyle='#cbd1da';c.shadowColor='black';c.shadowBlur=4;c.fillText(i*step/5+'',47,dy+4);c.shadowBlur=0
      }
    }
    line(c,19,y,42,y,amber,2)
    for(const rx of [.13,.5,.94])for(const ry of [.26,.62]){
      line(c,w*rx-5,h*ry,w*rx+5,h*ry,'#eef5ff47')
      line(c,w*rx,h*ry-5,w*rx,h*ry+5,'#eef5ff47')
    }
  }
  const pathY=f=>Y(f)-sz*.41*(1-Math.exp(-f[0]/48))
  if(visible){
    c.save()
    c.setLineDash([5,6]);c.lineWidth=1.65
    c.strokeStyle=amber;c.shadowColor='#b34600';c.shadowBlur=4
    c.beginPath()
    for(let i=index;i<frames.length;i++) c.lineTo(X(frames[i]),pathY(frames[i]))
    c.stroke()
    for(let i=index+100;i<frames.length-40;i+=100){
      const u=X(frames[i]),v=pathY(frames[i])
      dot(c,u,v,3.1,'#ffa865');dot(c,u,v,1.45,'#fff7d5')
    }
    c.restore()
  }
  c.beginPath();c.lineWidth=1.5;c.strokeStyle='#eef2fac4'
  for(let i=0;i<=index;i++)c.lineTo(X(frames[i]),pathY(frames[i]))
  c.stroke()
  beacon(c,padX,padY,Math.max(27,sz*.59),seconds,mission+1)
  if(s[0]<65){
    c.save();c.translate(x,padY);c.scale(1,.15)
    glow(c,0,0,sz*.8,'0,0,0',.86)
    if(!s[11]&&s[9]>1)glow(c,0,0,sz*1.2,'231,215,185',.55*(1-s[0]/65))
    c.restore()
  }
  c.save();c.translate(x,y-sz*.47);c.rotate(s[10]*Math.PI/180)
  if(!s[11]){
    c.save();c.translate(0,sz*.39);exhaust(c,sz,s[9]/100,seconds);c.restore()
  }
  if(ship.naturalWidth)c.drawImage(ship,-sz*.5,-sz*.53,sz,sz)
  c.restore()
  if(!small && s[0]>90){
    const u=x+sz*.53,v=y-sz*.76
    line(c,u-9,v+11,u+5,v-5,'#e0e8f499')
    line(c,u+5,v-5,u+24,v-5,'#e0e8f499')
    c.fillStyle='#f0f4ff';c.textAlign='left';c.font='500 12px Plex,monospace'
    c.fillText(s[0].toFixed(1)+' m',u+31,v-1)
  }
}

export function chart(canvas,frames,index,key,color,bars=false) {
  const [c,w,h]=surface(canvas)
  if(!w)return
  if(bars){
    const pct=key===4?frames[index][4]/frames[0][4]:frames[index][9]/100
    const n=w<120?16:32
    for(let i=0;i<n;i++){
      c.fillStyle=i/n<pct?color:'#343941'
      c.fillRect(i*w/n,7,w/n-2,h-10)
    }
    return
  }
  const data=frames.map(f=>f[key])
  const lo=Math.min(...data,0),hi=Math.max(...data,0)
  const X=i=>3+(w-6)*i/Math.max(1,frames.length-1)
  const Y=i=>4+(h-8)*(hi-data[i])/(hi-lo||1)
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,color+'35');grad.addColorStop(1,color+'00')
  c.beginPath();c.moveTo(0,h)
  for(let i=0;i<data.length;i++)c.lineTo(X(i),Y(i))
  c.lineTo(w,h);c.fillStyle=grad;c.fill()
  for(const part of [0,1]){
    c.beginPath()
    c.setLineDash(part?[4,3]:[])
    c.strokeStyle=part?color+'be':color;c.lineWidth=1.65
    for(let i=part?index:0;i<=(part?data.length-1:index);i++)c.lineTo(X(i),Y(i))
    c.stroke()
  }
  c.setLineDash([])
  dot(c,X(index),Y(index),3,color)
}
