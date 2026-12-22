const $=id=>document.getElementById(id),V=T.Vector3,pi=Math.PI,rad=180/pi,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.5,6000),cam=new T.PerspectiveCamera(55,2,.25,6000)
if(!document.createElement('canvas').getContext('webgl2')){
 $('stage').innerHTML='<h3>需要 WebGL 2，请在 Chrome 中启用图形加速并重新打开。</h3>'
 throw Error('WebGL 2 unavailable')
}
const makeRenderer=id=>new T.WebGLRenderer({canvas:$(id),antialias:true,preserveDrawingBuffer:id==='map'})
const renderer=makeRenderer('map'),feed=makeRenderer('feed'),orbit=new OrbitControls(camera,$('map'))
scene.background=new T.Color(0xaccad9)
scene.fog=new T.FogExp2(0x6c96aa,.00077)
scene.add(new T.HemisphereLight(0xe2f3ff,0xa7b19a,1.67))
const sun=new T.DirectionalLight(0xfff1d5,2.25)
sun.position.set(-230,310,130);scene.add(sun)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-200,right:200,top:200,bottom:-200,far:850})
sun.shadow.normalBias=.19
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
function mesh(parent,geo,color,x=0,y=0,z=0){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.78}))
 m.position.set(x,y,z);parent.add(m);m.castShadow=true;return m
}
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z)
const cyl=(p,x,y,z,a,b,h,col)=>mesh(p,new T.CylinderGeometry(a,b,h,24),col,x,y,z)
const white=0xf1f5f6,red=0xe14232
function turbine(x,y,z){
 const g=group(scene,x,y,z)
 cyl(g,0,1,0,6,7,2,0x87939a)
 cyl(g,0,47,0,1.8,3.35,94,white)
 cyl(g,0,8,0,3.27,3.37,6,0x1987a9)
 box(g,0,94,-2,5.5,5.4,12,white);box(g,0,95,-2,5.6,.55,11,0x008ac0)
 cyl(g,0,97.2,-6,.4,.4,1,red)
 mesh(g,new T.SphereGeometry(3,24,18),white,0,94,5)
 for(let i=0;i<3;i++){
  let b=group(g,0,94,5);b.rotation.z=2*pi*i/3+.12
  for(const [a,h,w1,w2,c] of [[1,7,1,2.3,white],[8,42,2.3,.88,white],[50,3,.88,.76,red],[53,3,.76,.6,white],[56,5,.6,.16,red]]){
   let s=cyl(b,0,a+h/2,0,w2,w1,h,c);s.scale.z=.43
  }
 }
 return g
}
turbine(0,0,0)
let seed=778
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const table=Float32Array.from({length:65536},rand)
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 u*=u*(3-2*u);v*=v*(3-2*v)
 const f=(i,j)=>table[(i&255)+256*(j&255)]
 return (1-v)*(f(a,b)*(1-u)+f(a+1,b)*u)+v*(f(a,b+1)*(1-u)+f(a+1,b+1)*u)
}
function ground(x,z){
 let d=Math.hypot(x,z)
 return clamp((d-105)/290,0,1)*(360*noise(x/480+4,z/480)-166+98*noise(x/145,z/145)+30*noise(x/43,z/43)+8*noise(x/12,z/12)-30)
}
const geo=new T.PlaneGeometry(4200,4200,450,450).rotateX(-pi/2),pos=geo.attributes.position,colors=[],col=new T.Color()
for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),z=pos.getZ(i),h=ground(x,z)
 pos.setY(i,h)
 let n=noise(x/95,z/95)*.52+noise(x/31,z/31)*.29+rand()*.19
 col.setHSL(.445-.17*n,.37+.19*n,.032+.135*n*n)
 colors.push(col.r,col.g,col.b)
}
geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
let land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));scene.add(land);land.receiveShadow=true
for(let [x,z] of [[-420,-330],[0,-540],[355,-376],[515,15],[-510,120]])turbine(x,ground(x,z)-4,z)
const pad=cyl(scene,0,-.48,0,28,29,1,0x697472);pad.receiveShadow=true
let road=box(scene,0,.02,61,8,.05,89,0x8d9287);road.receiveShadow=true
cyl(scene,0,.08,85,6,6,.15,0x424e57)
for(let x of [-1.5,1.5])box(scene,x,.17,85,.62,.1,5,white)
box(scene,0,.17,85,3,.1,.55,white)
const trees=new T.InstancedMesh(new T.ConeGeometry(1,1,6),new T.MeshLambertMaterial(),32000),obj=new T.Object3D()
let k=0
for(let j=0;j<35000&&k<32000;j++){
 let x=rand()*1100-550,z=rand()*1100-550
 if(Math.hypot(x,z)<32||Math.abs(x)<8&&z>0&&z<110||noise(x/80,z/80)<.19)continue
 let h=5+rand()*11;obj.position.set(x,ground(x,z)+h*.27,z);obj.scale.set(h*.32,h,h*.32);obj.updateMatrix()
 trees.setMatrixAt(k,obj.matrix);trees.setColorAt(k++,col.setHSL(.34+rand()*.09,.39+rand()*.24,.032+rand()*.053))
}
trees.count=k;trees.receiveShadow=true;scene.add(trees)
const route={visible:true},drone=group(scene)
box(drone,0,0,0,3.2,1.6,4,0xffb534)
for(let a of [-1,1]){
 box(drone,0,0,0,12,.45,.6,0x172130).rotation.y=a*pi/4
 for(let b of [-1,1]){
  cyl(drone,4*a,.4,4*b,.8,.8,1,0xffb534)
  let r=cyl(drone,4*a,1,4*b,2.5,2.5,.15,white)
  r.material.transparent=true;r.material.opacity=.7
 }
}
box(drone,0,-1.3,1,1.5,1.3,1.6,0x162639)
let points,events,t,total,playing=false,follow=false,idx,lastEvent,sim,bounds,dirty=true
const fmt=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>('0'+n).slice(-2)).join(':')
const fields=(id,labels)=>{$(id).replaceChildren(...labels.split(' ').map(l=>{let row=document.createElement('div');row.innerHTML='<span>'+l+'</span><b></b>';return row}));let nodes=[...$(id).querySelectorAll('b')];return vals=>nodes.forEach((el,i)=>el.textContent=vals[i])}
const info=fields('info','任务编号 数据来源 轨迹节点 开始时间 飞行时长'),params=fields('params','东向位置 南向位置 相对高度 水平速度 垂直速度 航向角 累计航程 飞行时间'),battery=fields('battery','剩余电量 电池温度 电池电压'),gimbal=fields('gimbal','偏航角 俯仰角')
function demo(){
 setMode('replay')
 let a=[],add=(t,x,y,z,msg='')=>a.push({t,p:new V(x,y,z),msg})
 add(0,0,1,85,'检查设备，准备起飞');add(32,0,1,85,'垂直起飞');add(76,0,180,85,'到达安全高度');add(151,82,180,42,'进入正面巡检区');add(179,82,98,42,'云台对准轮毂')
 for(let side of [1,-1]){
  let start=side===1?185:690,s=side===1?'迎风面':'背风面'
  for(let i=0;i<3;i++){
   let angle=.12+[2,1,0][i]*pi*2/3,u=-Math.sin(angle),v=Math.cos(angle),time=start+86*i
   for(let j=0;j<=6;j++){
    let r=62-10*j
    add(time+j*11,r*u+v*7,94+r*v-u*7,side*(31+4*Math.sin(j)),s+' · 叶片 '+(i+1)+' / '+(j===0?'叶尖':j===6?'叶根':'拍摄点 '+j))
   }
   add(time+74,-v*8,94+u*8,side*34,'叶片 '+(i+1)+' 拍摄完成')
  }
  if(side===1){
   add(448,63,88,48,'检查塔筒外观');add(484,64,46,45);add(534,84,97,35,'拉升至参考点');add(580,60,130,31);add(628,66,180,18,'跨越机组');add(666,66,180,-36,'进入背面巡检区')
  }
 }
 add(954,-46,98,-45,'结束拍摄，开始返航');add(980,-72,180,-58,'到达返航高度');add(997,-82,180,-65,'回放结束')
 load(a,true,'山岭风场 · 07 号风机',362)
}
function reset(){
 follow=false;$('follow').classList.remove('on')
 orbit.target.copy(bounds.center)
 camera.position.copy(bounds.center).addScaledVector(new V(.64,.63,1).normalize(),bounds.radius*1.27/Math.sin(Math.min(1,camera.aspect)*21/rad))
 orbit.update()
}
function load(a,isDemo,name,start=0,type=isDemo?'demo':'csv',preserve=false){
 kind=type
 profileCache=null
 if(!preserve){
  route.visible=true;$('track').classList.add('on')
  closeVideo()
 }
 points=a;sim=isDemo;t=start;total=a.at(-1).t;idx=0;lastEvent=-1;playing=false
 let dist=0
 a.forEach((q,i)=>{if(i)dist+=q.p.distanceTo(a[i-1].p);q.dist=dist})
 events=a.filter(q=>q.msg)
 if(!events.length)events=[{t:0,msg:'开始回放'},{t:total,msg:'回放结束'}]
 $('name').textContent=name;$('source').textContent=sim?'● 模拟任务':'● 本地轨迹'
 $('seek').max=total;$('count').textContent='共 '+events.length+' 条'
 info([sim?'WT-07-1218':'CSV',sim?'模拟航线':'本地 CSV',a.length+' 个',sim?'17:58:26':'—',fmt(total)])
 $('weatherTag').textContent=sim?'模拟':'未提供'
 $('weather').innerHTML=['气温','相对湿度','风向','风速'].map((l,i)=>'<div><span>'+l+'</span>'+(sim?['16.2 °C','68 %','东北','3.8 m/s'][i]:'—')+'</div>').join('')
 $('logs').replaceChildren(...events.map(q=>{let b=document.createElement('button');b.textContent=q.msg;let s=document.createElement('small');s.textContent=fmt(q.t);b.append(s);b.onclick=()=>seek(q.t);return b}))
 const path=a.map(q=>q.p)
 bounds=new T.Box3().setFromPoints([...path,new V(-60,0,0),new V(60,170,0)]).getBoundingSphere(new T.Sphere())
 if(!preserve)reset()
 if(kind==='flight')labelTask('手飞回放','手飞采样')
 if(kind==='plan')labelTask('模拟航线','规划航点')
 if(preserve)sync()
 dirty=true
}
const video=document.querySelector('video')
function closeVideo(){dirty=true;video.pause();if(video.src)URL.revokeObjectURL(video.src);video.removeAttribute('src');video.hidden=true;$('feed').hidden=false;$('camtype').textContent='模拟云台'}
function sync(){
 if(video.hidden||!video.readyState)return
 video.playbackRate=parseFloat($('rate').value)
 if(Math.abs(video.currentTime-Math.min(video.duration,t))>(playing ? .4 : .04)&&!video.seeking)video.currentTime=Math.min(t,video.duration)
 if(!playing||t>=video.duration)video.pause()
 else if(video.paused)video.play().catch(()=>{})
}
$('file').onchange=e=>{let f=e.target.files[0];if(!f)return;closeVideo();video.src=URL.createObjectURL(f);video.hidden=false;$('feed').hidden=true;$('camtype').textContent='本地录像 · 点击退出';e.target.value='';video.onloadeddata=sync}
video.onerror=()=>{if(video.src){closeVideo();alert('浏览器无法播放此录像，请使用兼容的 MP4 或 WebM。')}}
$('preview').onclick=()=>{if(!video.hidden)closeVideo()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('preview').requestFullscreen()
function download(url,name){let a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
$('save').onclick=()=>{
 let rows=points.map(q=>[q.t,...q.p.toArray(),/^[=+@-]/.test(q.msg)?"'"+q.msg:q.msg].join(','))
 download(URL.createObjectURL(new Blob(['\ufefftime_s,east_m,height_m,south_m,event\n'+rows.join('\n')],{type:'text/csv'})),'flight.csv')
}
$('csv').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value=''
 try{
  if(f.size>8000000)throw Error('文件超过 8 MB')
  const a=parseCSV(await f.text())
  if(!canReplace())return
  setMode('replay');load(a,false,f.name)
 }catch(err){alert(err.message)}
}
function seek(v){t=clamp(v,0,total);if(t===total)playing=false;dirty=true;sync()}
function toggle(){if($('play').disabled)return;last=performance.now();if(t>=total)t=0;playing=!playing;dirty=true;sync()}
$('play').onclick=toggle;$('seek').oninput=e=>seek(+e.target.value)
$('prev').onclick=()=>seek(events.findLast(q=>q.t<t-.2)?.t??0)
$('next').onclick=()=>seek(events.find(q=>q.t>t+.01)?.t??total)
$('demo').onclick=()=>{if(canReplace())demo()};$('help').onclick=()=>{brake();document.querySelector('dialog').showModal()}
$('home').onclick=reset
$('wide').onclick=()=>{document.body.classList.toggle('wide');resize();reset()}
$('follow').onclick=()=>{follow=!follow;$('follow').classList.toggle('on',follow);dirty=true}
$('track').onclick=()=>{route.visible=!route.visible;$('track').classList.toggle('on',route.visible);dirty=true}
$('compass').onclick=()=>{const d=orbit.getDistance();camera.position.copy(orbit.target).add(new V(0,.55,1).normalize().multiplyScalar(d));orbit.update()}
for(let [id,m] of [['plus',.78],['minus',1.28]])$(id).onclick=()=>{camera.position.sub(orbit.target).multiplyScalar(m).add(orbit.target);orbit.update()}
$('shot').onclick=()=>{let c=document.createElement('canvas');c.width=$('map').width;c.height=$('map').height;for(let id of ['map','overlay'])c.getContext('2d').drawImage($(id),0,0);download(c.toDataURL(),'inspection.png')}
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.target.matches('input[type=number]'))return
 if(mode==='manual'){manualKey(e);return}
 if(e.target.matches('select'))return
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();seek(t+(e.code==='ArrowLeft'?-5:5))}
}
const graph=$('graph'),overlay=$('overlay'),ratio=Math.min(devicePixelRatio,2)
let W,H
function resize(){
 W=$('stage').clientWidth;H=$('stage').clientHeight
 for(let [r,c,w,h] of [[renderer,camera,W,H],[feed,cam,$('preview').clientWidth||320,$('preview').clientHeight||160]]){
  r.setPixelRatio(ratio);r.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix()
 }
 for(let el of [graph,overlay]){el.width=el.clientWidth*ratio;el.height=el.clientHeight*ratio;el.getContext('2d').scale(ratio,ratio)}
 dirty=true
}
new ResizeObserver(resize).observe($('stage'));new ResizeObserver(resize).observe($('preview'))
orbit.maxPolarAngle=pi*.495;orbit.minDistance=12;orbit.maxDistance=3900;orbit.addEventListener('change',()=>dirty=true)
function graphSeek(e){seek((e.clientX-graph.getBoundingClientRect().left-35)/(graph.clientWidth-40)*total)}
graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);graphSeek(e)}
graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))graphSeek(e)}
let profileCache
function chart(){
 let g=graph.getContext('2d'),w=graph.clientWidth,h=graph.clientHeight
 if(!w||!h)return
 if(!profileCache||profileCache.w!==w||profileCache.h!==h){
  let lo=0,hi=1
  for(const q of points){lo=Math.min(lo,q.p.y);hi=Math.max(hi,q.p.y)}
  profileCache={w,h,lo,hi,layers:[]}
 }
 const {lo,hi,layers}=profileCache
 let x=s=>35+(w-40)*s/total,y=a=>h-9-(h-19)*(a-lo)/(hi-lo)
 function stroke(x1,y1,x2,y2,c){g.strokeStyle=c;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
 const main=g
 if(!layers.length)for(let done of [false,true]){
  const layer=document.createElement('canvas')
  layer.width=graph.width;layer.height=graph.height
  layers.push(layer);g=layer.getContext('2d');g.scale(ratio,ratio)
 g.font='10px monospace';g.fillStyle='#80a1b9'

 for(let v of [lo,(lo+hi)/2,hi]){g.fillText(Math.round(v),0,y(v)+3);stroke(35,y(v),w,y(v),'#1e394e')}
 g.setLineDash([2,3]);for(let q of events)stroke(x(q.t),5,x(q.t),h-6,'#34526a');g.setLineDash([])

  g.save();g.beginPath();g.rect(0,0,w,h);g.clip()
  let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,done?'#00cbe5aa':'#28789288');grad.addColorStop(1,'#047aab00')
  g.beginPath();points.forEach(q=>g.lineTo(x(q.t),y(q.p.y)));g.strokeStyle=done?'#56efff':'#428eaa';g.lineWidth=1.6;g.stroke()
  g.lineTo(w-5,h);g.lineTo(35,h);g.fillStyle=grad;g.fill();g.restore()
 }
 g=main;g.clearRect(0,0,w,h);g.drawImage(layers[0],0,0,w,h)
 g.save();g.beginPath();g.rect(0,0,x(t),h);g.clip();g.clearRect(0,0,w,h);g.drawImage(layers[1],0,0,w,h);g.restore()
 stroke(x(t),4,x(t),h-5,'#b7faff');g.fillStyle='#abffff';g.beginPath();g.arc(x(t),y(drone.position.y),3.5,0,pi*2);g.fill()
}
function overlayDraw(){
 const g=overlay.getContext('2d');g.clearRect(0,0,W,H)
 function mark(p,label,color){
  let v=p.clone().project(camera);if(Math.abs(v.z)>1)return
  let x=(1+v.x)*W/2,y=(1-v.y)*H/2
  g.fillStyle=color;g.strokeStyle='white';g.beginPath();g.arc(x,y,label?5:10,0,pi*2)
  if(label){g.fill();g.stroke();g.fillStyle='#071827df';g.fillRect(x-21,y-35,42,21);g.fillStyle='white';g.font='12px sans-serif';g.textAlign='center';g.fillText(label,x,y-20)}
  else{g.strokeStyle=color;g.lineWidth=1.5;g.stroke()}
 }
 if(route.visible){
  const q=new V()
  function drawLeg(start,end,done){
   g.beginPath()
   let pen=false
   function vertex(p){
    q.copy(p).project(camera)
    if(Math.abs(q.z)>1){pen=false;return}
    const x=(1+q.x)*W/2,y=(1-q.y)*H/2
    if(pen)g.lineTo(x,y);else g.moveTo(x,y)
    pen=true
   }
   if(!done)vertex(drone.position)
   for(let j=start;j<=end;j++)vertex(points[j].p)
   if(done)vertex(drone.position)
   g.setLineDash(done?[]:[5,5])
   g.lineWidth=3.4;g.strokeStyle='#03172766';g.stroke()
   g.lineWidth=1.65;g.strokeStyle=done?'#63f3ff':'#c1e2f3bb';g.stroke()
  }
  g.save();g.lineJoin='round'
  drawLeg(idx+1,points.length-1,false);drawLeg(0,idx,true)
  g.restore()
  if(mode==='planning')draft.forEach((q,i)=>{if(!closed||i<draft.length-1)mark(q,String(i+1),i===selected?'#ffba45':'#00aca9')});else{mark(points[0].p,'起点','#09ddab');if(mode!=='manual')mark(points.at(-1).p,'终点','#ffb649')}}
 mark(drone.position,'','#ffc75d')
 let scale=2*orbit.getDistance()*Math.tan(21/rad)/H,m=10**Math.floor(Math.log10(scale*90))
 if(m/scale<18)m*=5;else if(m/scale<36)m*=2
 g.fillStyle='white';g.textAlign='left';g.font='12px monospace';g.fillText(+m.toFixed(2)+' m',18,H-26);g.fillRect(18,H-20,m/scale,2)
}
function draw(){
 while(idx<points.length-2&&points[idx+1].t<=t)idx++
 while(idx&&points[idx].t>t)idx--
 let a=points[idx],b=points[idx+1],u=(t-a.t)/(b.t-a.t),p=drone.position.lerpVectors(a.p,b.p,u),vel=b.p.clone().sub(a.p).divideScalar(b.t-a.t)
 let target=new V(0,94,5)
 const pose=viewPose(a,b,u)
 if(mode==='manual'){p.copy(pilot);vel.copy(motion)}
 if(pose){
  const angle=pose[0]/rad,pitch=pose[3]/rad
  target.copy(p).add(new V(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch)))
 }else if(kind==='plan'){
  target.y=clamp(p.y,5,153)
  if(Math.abs(p.z)>=30&&Math.abs(p.z)<=34&&Math.abs(p.y-94)>3)target.x=p.x
 }else if(sim&&((t>=185&&t<443)||(t>=690&&t<948))){
  let j=((t>=690?t-690:t-185)/86)|0,angle=.12+[2,1,0][j]*pi*2/3
  let dir=new V(-Math.sin(angle),Math.cos(angle),0)
  target.addScaledVector(dir,clamp(p.clone().sub(target).dot(dir),0,60))
 }
 cam.position.copy(p);cam.lookAt(target)
 let delta=target.sub(p),yaw=Math.atan2(delta.x,-delta.z)*rad
 const heading=((pose?pose[0]:Math.atan2(vel.x,-vel.z)*rad)%360+360)%360
 if(pose){
  yaw=heading
  cam.rotation.set(pose[3]/rad,-pose[0]/rad,0,'YXZ')
  drone.rotation.set(-pose[1]/rad,Math.PI-pose[0]/rad,-pose[2]/rad,'YXZ')
 }else drone.rotation.set(0,Math.atan2(delta.x,delta.z),0,'YXZ')
 instruments(p,vel,heading,pose)
 drone.scale.setScalar(clamp(camera.position.distanceTo(p)/350,.13,3))
 if(follow){camera.position.add(p.clone().sub(orbit.target));orbit.target.copy(p);orbit.update()}
 $('compass').style.transform='rotate('+orbit.getAzimuthalAngle()*rad+'deg)'
 let stamp=sim?'2026-12-18 '+fmt(64706+t):fmt(t)
 $('clock').textContent=stamp;$('stamp').textContent=stamp;$('camtag').textContent='◉  '+fmt(t)
 $('state').textContent=playing?'回放中':t===total?'已结束':'已暂停'
 $('height').textContent=p.y.toFixed(1)+' m';$('play').textContent=playing?'Ⅱ':'▶';$('time').textContent=fmt(t)+' / '+fmt(total);$('seek').value=t
 const val=(v,s=' m')=>v.toFixed(1)+s
 params([val(p.x),val(p.z),val(p.y),val(Math.hypot(vel.x,vel.z),' m/s'),val(vel.y,' m/s'),val(heading,'°'),val(a.dist+(b.dist-a.dist)*u),fmt(t)])
 battery(sim?[Math.round(98-56*t/total)+' %',val(26+8*t/total,' °C'),val(51-5*t/total,' V')]:['—','—','—'])
 gimbal([val(yaw,'°'),val(Math.atan2(delta.y,Math.hypot(delta.x,delta.z))*rad,'°')])
 let e=events.findLastIndex(q=>q.t<=t)
 if(e!==lastEvent){
  let logs=$('logs');logs.querySelector('.on')?.classList.remove('on')
  let el=logs.children[e];if(el){el.classList.add('on');logs.scrollTop=el.offsetTop-logs.children[0].offsetTop-logs.clientHeight*.4}
  lastEvent=e
 }
 if(fpv)renderCockpit()
 else{renderer.render(scene,camera);overlayDraw()}
 if(mode==='manual')pilotHUD();else chart()
 if(video.hidden&&!fpv&&!document.body.classList.contains('wide')){
  drone.visible=false;feed.render(scene,cam);drone.visible=true
 }else sync()
}
/*FLIGHT*/
let last=performance.now()
resize();demo()
function frame(now){
 if(mode==='manual')stepFlight(clamp((now-last)/1000,0,.15))
 else if(playing){t=Math.min(total,t+Math.max(0,now-last)*.001*parseFloat($('rate').value));if(t>=total)playing=false;dirty=true}
 last=now
 if(dirty){
  draw();dirty=false
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
