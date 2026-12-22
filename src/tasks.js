// Persistent task format. Coordinate order matches Three.js (east, up, south).
let kind='demo',lastBackup=0,backupFailed=false
const backupKey='windtrace.flight.v22'
const captures=new Map()
function appendPoint(v){
 selected=draft.length-(closed?1:0)
 draft.splice(selected,0,v)
}
function useTemplate(coords,loop=false){
 remember();draft=coords;closed=loop;selected=0;refreshPlan(false)
}
$('closed').onclick=()=>{
 remember()
 closed=!closed
 if(closed){
  if(!draft.at(-1).equals(draft[0])||draft.length===2)draft.push(draft[0].clone())
  if(selected===draft.length-1)selected=0
 }
 refreshPlan()
}
$('templates').onchange=e=>{
 const id=e.target.value
 if(!id)return
 e.target.value=''
 if(id==='tower')return useTemplate([10,35,60,85].map(y=>new V(0,y,32)))
 if(id==='hub')return useTemplate([[0,96,32],[36,96,32],[36,96,-32],[-36,96,-32],[-36,96,32],[0,96,32]].map(v=>new V(...v)),true)
 const route=[]
 for(let i=0;i<3;i++){
  const angle=.12+2*pi*i/3
  for(let r of [6,31,60,6])route.push(new V(-Math.sin(angle)*r,94+Math.cos(angle)*r,id==='front'?32:-32).round())
 }
 useTemplate(route)
}
function parseCSV(text){
 const [header,...rows]=text.trim().split(/\r?\n/)
 const keys=['time_s','east_m','height_m','south_m','event']
 const aliases=new Map([['t','time_s'],['x','east_m'],['y','height_m'],['z','south_m']])
 const names=header.toLowerCase().split(',').map(v=>aliases.get(v.trim())||v.trim())
 const order=keys.map(k=>names.indexOf(k))
 if(order.slice(0,4).includes(-1)||names.some(n=>!keys.includes(n))||new Set(names).size!==names.length)
  throw Error('无法识别表头。请使用 time_s,east_m,height_m,south_m,event，事件列可省略。')
 let prev=-1
 const result=rows.map((row,i)=>{
  const cells=row.split(',').map(v=>v.trim())
  const values=order.slice(0,4).map(j=>cells[j])
  const [s,x,y,z]=values.map(Number)
  if(cells.length>names.length||values.some(v=>!v||!Number.isFinite(+v))||(!i&&s!==0)||s<=prev||s>=86400||Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>800)
   throw Error('请检查第 '+(i+2)+' 行的时间、坐标或列数')
  prev=s
  return {t:s,p:new V(x,y,z),msg:cells[order[4]]||''}
 })
 if(result.length<2||result.length>50000||result.filter(q=>q.msg).length>2000)throw Error('支持 2 至 50000 个节点，最多 2000 条事件')
 return result
}
function snapshot(){
 return {
  format:'WindTrace/2.2',kind,name:$('name').textContent,
  cursor:mode==='manual'?0:t,editing:mode==='planning',
  plan:{coords:draft.map(v=>v.toArray()),speed,closed},
  samples:points.map(q=>[q.t,...q.p.toArray(),q.msg||'',q.pose||null])
 }
}
function validateTask(data){
 const {format,kind,name,cursor,plan,samples,editing}=data
 const valid=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
 if(format!=='WindTrace/2.2'||!['demo','plan','flight','csv'].includes(kind)||typeof name!=='string'||typeof editing!=='boolean'||
  !Array.isArray(samples)||samples.length<2||samples.length>50000||!Number.isFinite(cursor)||cursor<0||
  !plan||!Number.isFinite(plan.speed)||plan.speed<1||plan.speed>20||typeof plan.closed!=='boolean'||
  !Array.isArray(plan.coords)||plan.coords.length>99||!plan.coords.every(a=>valid(a,3)&&Math.abs(a[0])<=140&&Math.abs(a[2])<=140&&a[1]>=2&&a[1]<=230))
  throw Error('不支持的任务版本、航线或记录格式')
 if(plan.closed&&(plan.coords.length<3||plan.coords[0].some((v,i)=>v!==plan.coords.at(-1)[i])))throw Error('闭合点不一致')
 let prev=-1,count=0
 const samples3d=samples.map((row,i)=>{
  if(!Array.isArray(row)||row.length!==6)throw Error('采样列数错误')
  const [s,x,y,z,msg,pose]=row
  if(!valid([s,x,y,z],4)||s<=prev||(!i&&s!==0)||s>=86400||Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>800||
   typeof msg!=='string'||/[\r\n,]/.test(msg)||(msg&&++count>2000)||
   (pose!==null&&(!valid(pose,4)||pose.some(v=>Math.abs(v)>1e7))))throw Error('无效的任务采样 '+(i+1))
  prev=s
  return {t:s,p:new V(x,y,z),msg,pose}
 })
 if(cursor>prev||editing&&kind!=='plan')throw Error('任务进度或模式错误')
 return samples3d
}
function restoreTask(data,restorePlan){
 const samples=validateTask(data)
 if(!canReplace())return
 if(restorePlan){
  remember()
  draft=data.plan.coords.map(a=>new V(...a));speed=data.plan.speed;closed=data.plan.closed;selected=0;storePlan()
 }
 $('files').close()
 setMode('replay')
 load(samples,data.kind==='demo',data.name,data.cursor,data.kind)
 if(restorePlan&&data.editing){
  setMode('planning');refreshPlan(false);seek(Math.min(data.cursor,total))
 }
}
function backupFlight(){
 if(mode!=='manual'||!elapsed)return true
 try{
  localStorage.setItem(backupKey,JSON.stringify(snapshot()))
  backupFailed=false
  return true
 }catch{
  if(!backupFailed)toast('本地保存失败，请通过任务文件下载记录')
  backupFailed=true
  return false
 }
}
function canReplace(){
 if(mode!=='manual')return true
 brake()
 const saved=backupFlight()
 return confirm(saved?'手飞已临时保存。确定切换任务？取消可继续手飞。':'自动保存失败。确定放弃当前手飞？取消后可先下载任务。')
}
window.addEventListener('pagehide',backupFlight)
document.addEventListener('visibilitychange',()=>{if(document.hidden)backupFlight()})
$('tasks').onclick=()=>{
 brake();playing=false;dirty=true;video.pause()
 let saved=false
 try{saved=!!localStorage.getItem(backupKey)}catch{}
 $('recover').disabled=!saved||mode==='manual'
 $('recoveryInfo').textContent=mode==='manual'?'请先保存当前手飞。开始新的手飞后，旧备份会被替换。':(saved?'可恢复最近一次手飞。':'暂无手飞备份。')+' 手飞每 2 秒尝试保存，新记录将替换上次备份。'
 $('files').showModal()
}
$('exportTask').onclick=()=>{
 const file=new Blob([JSON.stringify(snapshot())],{type:'application/json'})
 download(URL.createObjectURL(file),'WindTrace-'+kind+'.json')
 $('files').close()
}
$('openTask').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  if(file.size>32000000)throw Error('任务文件超过 32 MB')
  restoreTask(JSON.parse(await file.text()),true)
 }catch(err){alert('无法打开任务。'+err.message)}
}
$('recover').onclick=()=>{
 try{restoreTask(JSON.parse(localStorage.getItem(backupKey)),false)}
 catch(err){alert('无法恢复记录。'+err.message)}
}
