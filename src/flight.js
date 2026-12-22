// Mode transitions keep a paused replay separate from the editable plan.
let mode='replay',archive,selected=0,speed=8,historyStack=[]
const homePoint=new V(0,2,85),pilot=homePoint.clone(),motion=new V(),keys=new Set()
let bearing=0,command=[],axes=[0,0,0,0],elapsed=0,toastTimer
function toast(message){
 $('notice').textContent=message;$('notice').hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').hidden=true,3400)
}
function setMode(next){
 if(mode==='replay'&&next!==mode&&points)archive=[points,sim,$('name').textContent,t,kind]
 if(mode==='manual')backupFlight()
 if(fpv){if(document.fullscreenElement)document.exitFullscreen();setFPV(false)}
 playing=false;release();command=[];mode=next
 $('save').disabled=$('play').disabled=$('seek').disabled=false
 document.body.classList.remove('wide')
 for(let id of ['manual','planning','replay']){
  document.body.classList.toggle(id,next===id);$(id).classList.toggle('on',next===id)
 }
 $('notice').hidden=true
 $('logs').inert=next==='manual'
 resize()
}
$('replay').onclick=()=>{
 if(mode==='manual')return finishFlight()
 if(mode==='planning'){setMode('replay');load(...archive)}
}
function labelTask(title,origin){
 $('source').textContent='● '+title
 info(['SIM-07',origin,points.length+' 个','—',fmt(total)])
}
function ring(){
 return Array.from({length:9},(_,i)=>new V(Math.round(85*Math.sin(i*pi/4)),95,Math.round(85*Math.cos(i*pi/4))))
}
let draft=ring(),closed=true
try{
 const saved=JSON.parse(localStorage.getItem('windRoute2'))
 if(saved&&Array.isArray(saved.coords)&&saved.coords.length<=99&&saved.coords.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.abs(a[0])<=140&&Math.abs(a[2])<=140&&a[1]>=2&&a[1]<=230)&&Number.isFinite(saved.speed)){
  draft=saved.coords.map(a=>new V(...a));closed=draft.length>2&&draft[0].equals(draft.at(-1))&&saved.closed!==false;speed=clamp(saved.speed,1,20)
 }
}catch{}
function storePlan(){
 try{localStorage.setItem('windRoute2',JSON.stringify({coords:draft.map(v=>v.toArray()),speed,closed}));$('stored').textContent='已本地保存'}
 catch{$('stored').textContent='仅本次会话'}
}
function remember(){
 historyStack.push([draft.map(v=>v.clone()),selected,speed,closed])
 if(historyStack.length>50)historyStack.shift()
}
function compilePlan(){
 let seconds=0
 return draft.map((v,i)=>{
  if(i)seconds+=Math.max(.1,v.distanceTo(draft[i-1])/speed)
  return {t:seconds,p:v.clone(),msg:'航点 '+(i+1)+' · 高度 '+v.y+' m'}
 })
}
const planMap=$('planMap'),ctx=planMap.getContext('2d')
function drawPlan(){
 const x=v=>310+v.x*2,y=v=>310+v.z*2
 ctx.fillStyle='#061728';ctx.fillRect(0,0,620,620)
 ctx.strokeStyle='#193849';ctx.lineWidth=2;ctx.beginPath()
 for(let i=10;i<620;i+=50){ctx.moveTo(i,0);ctx.lineTo(i,620);ctx.moveTo(0,i);ctx.lineTo(620,i)}ctx.stroke()
 ctx.textAlign='center';ctx.font='bold 28px sans-serif';ctx.fillStyle='#9db9ca'
 ctx.fillText('↑ N',310,38);ctx.fillText('50 m',75,577);ctx.fillRect(25,590,100,3)
 ctx.fillStyle='#eea856';ctx.fillRect(190,306,240,8);ctx.fillText('风机',310,293)
 ctx.fillStyle='#68efbf';ctx.fillText('H',310,514)
 ctx.beginPath();draft.forEach(v=>ctx.lineTo(x(v),y(v)));ctx.lineWidth=5;ctx.strokeStyle='#42e7ff';ctx.stroke()
 draft.forEach((v,i)=>{
  if(closed&&i===draft.length-1)return
  ctx.beginPath();ctx.arc(x(v),y(v),24,0,pi*2);ctx.fillStyle=i===selected?'#ffc061':'#0e6986';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()
  ctx.fillStyle=i===selected?'#09172b':'white';ctx.fillText(closed&&i===draft.length-1?1:i+1,x(v),y(v)+10)
 })
}
function refreshPlan(preserve=true){
 if(!preserve)$('notice').hidden=true
 if(closed){
  if(draft.length<3)closed=false
  else draft[draft.length-1]=draft[0].clone()
 }
 $('closed').textContent=closed?'解环':'闭合'
 $('closed').disabled=!closed&&(draft.length<2||draft.length>=99)

 selected=clamp(selected,0,Math.max(0,draft.length-(closed?2:1)))
 const v=draft[selected],rows=compilePlan(),ok=rows.length>=2
 $('summary').textContent=rows.length+' 个点'
 $('wpTitle').textContent=v?'航点 '+(selected+1):'点击上图加点'
 for(let [id,val] of [['east',v?.x],['south',v?.z],['alt',v?.y],['speed',speed]]){
  $(id).value=val??'';$(id).disabled=val==null
 }
 $('run').disabled=$('review').disabled=!ok;$('removeWp').disabled=!v;$('undo').disabled=!historyStack.length
 $('waypoints').replaceChildren(...draft.map((v,i)=>{
  let b=document.createElement('button');b.textContent=(i+1)+'　E '+v.x+'　S '+v.z+'　H '+v.y
  b.classList.toggle('on',i===selected);b.onclick=()=>{selected=closed&&i===draft.length-1?0:i;refreshPlan();seek(points[i].t)}
  return b
 }))
 const base=v||homePoint
 load(ok?rows:[{t:0,p:base.clone(),msg:'等待添加航点'},{t:1,p:base.clone()}],false,'航线预演',preserve&&ok?Math.min(t,rows.at(-1).t):0,'plan',preserve)
 labelTask('航线规划','模拟航点')
 $('estimate').textContent=ok?Math.round(points.at(-1).dist)+' m　·　预计 '+fmt(total)+'　·　直线连接':'请至少设置两个航点'
 $('save').disabled=$('play').disabled=$('seek').disabled=!ok
 $('earlier').disabled=selected===0;$('later').disabled=selected>=draft.length-(closed?2:1)
 drawPlan();storePlan()
}
$('planning').onclick=()=>{
 if(mode==='manual'){finishFlight()}
 setMode('planning');refreshPlan(false)
}
function toReplay(){
 if(draft.length<2)return
 setMode('replay');load(compilePlan(),false,'自定义航线',0,'plan');labelTask('模拟航线','规划航点')
}
$('review').onclick=toReplay
$('run').onclick=()=>{playing=false;seek(0);$('rate').value='1×';toggle();toast('模拟巡航 · 从首点出发，空格暂停')}
$('ring').onclick=()=>{useTemplate(ring(),true)}
$('clearRoute').onclick=()=>{remember();closed=false;draft=[];refreshPlan()}
$('undo').onclick=()=>{if(historyStack.length){[draft,selected,speed,closed]=historyStack.pop();refreshPlan()}}
$('removeWp').onclick=()=>{remember();if(closed)draft.pop();draft.splice(selected,1);if(closed&&draft.length>1)draft.push(draft[0].clone());else closed=false;refreshPlan()}
for(let [id,key] of [['east','x'],['south','z'],['alt','y'],['speed','speed']]){
 $(id).onchange=e=>{
  const input=e.target
  if(input.value!==''){
   remember();let n=clamp(Math.round(+input.value),+input.min,+input.max)
   if(id==='speed')speed=n;else draft[selected][key]=n
  }
  refreshPlan()
 }
}
for(const [id,step] of [['earlier',-1],['later',1]]){
 $(id).onclick=()=>{
  remember()
  const [v]=draft.splice(selected,1)
  selected+=step;draft.splice(selected,0,v);refreshPlan()
 }
}
function mapPoint(e){
 const r=planMap.getBoundingClientRect(),f=n=>clamp(Math.round(n/r.width*310-155),-140,140)
 return new V(f(e.clientX-r.left),draft[selected]?.y??95,f(e.clientY-r.top))
}
planMap.onpointerdown=e=>{
 let v=mapPoint(e),near=q=>Math.hypot(q.x-v.x,q.z-v.z)<12,hit=draft[selected]&&near(draft[selected])?selected:draft.findLastIndex(near)
 if(closed&&hit===draft.length-1)hit=0
 if(hit<0&&draft.length>=99)return toast('最多 99 个点')
 remember();planMap.setPointerCapture(e.pointerId)
 if(hit<0){appendPoint(v)}else selected=hit
 drawPlan()
}
planMap.onpointermove=e=>{if(planMap.hasPointerCapture(e.pointerId)){draft[selected]=mapPoint(e);if(closed&&selected===0)draft.at(-1).copy(draft[0]);drawPlan()}}
planMap.onlostpointercapture=()=>refreshPlan()
function release(){
 keys.clear();axes.fill(0)
 for(const [pad,id] of captures)if(pad.hasPointerCapture(id))pad.releasePointerCapture(id)
 captures.clear()
 for(let pad of document.querySelectorAll('.pad div'))pad.style.transform=''
}
function brake(){release();command=[];motion.set(0,0,0)}
window.addEventListener('blur',brake)
document.addEventListener('visibilitychange',()=>{if(document.hidden)brake()})
function manualKey(e){
 if(e.code==='Space'){e.preventDefault();brake();return}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
  e.preventDefault();if(e.repeat)return;keys.add(e.code);command=[]
 }
}
window.addEventListener('keyup',e=>keys.delete(e.code))
for(let [id,i] of [['leftPad',0],['rightPad',2]]){
 const pad=$(id)
 pad.onpointerdown=e=>{captures.set(pad,e.pointerId);pad.setPointerCapture(e.pointerId);command=[];pad.onpointermove(e)}
 pad.onpointermove=e=>{
  if(!pad.hasPointerCapture(e.pointerId))return
  const r=pad.getBoundingClientRect(),limit=r.width/2-16,x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.max(limit,Math.hypot(x,y))
  axes[i]=x/d;axes[i+1]=y/d
  pad.firstChild.style.transform='translate('+limit*x/d+'px,'+limit*y/d+'px)'
 }
 pad.onlostpointercapture=()=>{captures.delete(pad);axes[i]=axes[i+1]=0;pad.firstChild.style.transform=''}
}
$('manual').onclick=()=>{
 if(mode==='manual')return
 setMode('manual');pilot.copy(homePoint);bearing=elapsed=roll=bodyPitch=lastBackup=0;motion.set(0,0,0)
 load([{p:pilot.clone(),t:0,pose:[0,0,0,0],msg:'模拟遥控开始'},{p:pilot.clone(),t:.01}],false,'遥控飞行 · 07 号风机',0,'flight')
 labelTask('模拟遥控','手动飞行');$('tilt').value=0;points[1].pose=[0,0,0,0]
 camera.position.set(75,76,205);orbit.target.set(0,60,35);orbit.update()
 toast('点击起飞或按 W 上升 · 接近告警仅作模拟提示')
}
function auto(...targets){brake();command=targets}
$('lift').onclick=()=>auto(new V(pilot.x,Math.max(30,pilot.y),pilot.z))
$('land').onclick=()=>auto(new V(pilot.x,2,pilot.z))
$('stop').onclick=brake
$('returnHome').onclick=()=>{
 let h=Math.max(pilot.y,175)
 auto(new V(pilot.x,h,pilot.z),new V(0,h,85),homePoint)
}
$('pin').onclick=()=>{
 if(draft.length>=99)return toast('航点已满')
 remember();appendPoint(pilot.clone().round());storePlan();toast('已追加航点 '+draft.length+' · 切换至航线规划查看')
}
function stepFlight(dt){
 if(!dt||document.querySelector('dialog[open]'))return
 let old=pilot.clone(),rate=+$('gear').value
 if(command.length){
  const v=command[0].clone().sub(pilot)
  if(v.length()<=rate*dt)pilot.copy(command.shift())
  else pilot.addScaledVector(v.normalize(),rate*dt)
 }else{
  const axis=(i,pos,neg)=>clamp(axes[i]+Number(keys.has(pos))-Number(keys.has(neg)),-1,1)
  bearing+=axis(0,'KeyD','KeyA')*dt*1.4
  pilot.y=clamp(pilot.y-axis(1,'KeyS','KeyW')*dt*7,2,230)
  if(pilot.y>2){
   let move=new V(axis(2,'ArrowRight','ArrowLeft'),0,axis(3,'ArrowDown','ArrowUp')).clampLength(0,1)
   move.applyAxisAngle(new V(0,1,0),-bearing)
   pilot.addScaledVector(move,rate*dt)
   pilot.x=clamp(pilot.x,-140,140);pilot.z=clamp(pilot.z,-140,140)
  }
 }
 motion.copy(pilot).sub(old).divideScalar(dt)
 const damp=1-Math.exp(-dt*7)
 roll+=(-clamp(motion.x*Math.cos(bearing)+motion.z*Math.sin(bearing),-15,15)-roll)*damp
 bodyPitch+=(-clamp(motion.x*Math.sin(bearing)-motion.z*Math.cos(bearing),-15,15)-bodyPitch)*damp
 elapsed+=dt;t=total=elapsed
 const end=points.at(-1)
 end.pose=[bearing*rad,bodyPitch,roll,+$('tilt').value];end.p.copy(pilot);end.t=t;end.dist+=old.distanceTo(pilot)
 if(t-points.at(-2).t>=.25)points.push({p:pilot.clone(),t:t+.00001,dist:end.dist,pose:end.pose})
 $('seek').max=t;dirty=true
 if(t-lastBackup>=2){lastBackup=t;backupFlight()}
 if(points.length>=49000)finishFlight()
}
function pilotHUD(){
 $('state').textContent=command.length?'自动动作':pilot.y<=2?'已着陆':motion.length()<.01?'悬停':'手飞'
 $('status').textContent='H '+pilot.y.toFixed(1)+' m　·　航向 '+Math.round((bearing*rad%360+360)%360)+'°'
 $('params').children[5].lastChild.textContent=Math.round((bearing*rad%360+360)%360)+'°'
 $('info').children[2].lastChild.textContent=points.length+' 个'
 $('info').children[4].lastChild.textContent=fmt(t)
 if(fpv)return
 const arrow=pilot.clone().add(new V(Math.sin(bearing),0,-Math.cos(bearing))).project(camera)
 const base=pilot.clone().project(camera),g=overlay.getContext('2d')
 if(Math.abs(base.z)<1){
  g.save();g.translate((1+base.x)*W/2,(1-base.y)*H/2)
  g.rotate(Math.atan2((base.y-arrow.y)*H,(arrow.x-base.x)*W))
  g.fillStyle='#ffca60';g.beginPath();g.moveTo(24,0);g.lineTo(12,6);g.lineTo(12,-6);g.fill();g.restore()
 }

}
function finishFlight(){
 const a=points.filter((q,i)=>!i||q.t>points[i-1].t)
 if(a.length<2)a.push({p:pilot.clone(),t:.01})
 a.at(-1).msg='模拟遥控结束'
 setMode('replay');load(a,false,'手飞轨迹',0,'flight');labelTask('手飞回放','位置采样')
}
$('finish').onclick=finishFlight
