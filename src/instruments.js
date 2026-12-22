let fpv=false,roll=0,bodyPitch=0
const cockpit=cam.clone()
function setFPV(on){
 fpv=on;orbit.enabled=!on
 document.body.classList.toggle('fpv',on)
 $('fpv').textContent=on?'退出 FPV':'FPV'
 $('hud').hidden=!on
 resize()
}
$('fpv').onclick=()=>{
 if(fpv){
  if(document.fullscreenElement)document.exitFullscreen()
  setFPV(false)
 }else{
  setFPV(true)
  document.documentElement.requestFullscreen?.().catch(()=>toast('当前使用窗口内驾驶视图'))
 }
}
document.addEventListener('fullscreenchange',()=>{if(fpv&&!document.fullscreenElement)setFPV(false)})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&fpv)setFPV(false)})
function viewPose(a,b,u){
 if(mode==='manual')return [bearing*rad,bodyPitch,roll,+$('tilt').value]
 if(!a.pose||!b.pose)return null
 // Continuous yaw is recorded without wrapping at north.
 return a.pose.map((v,i)=>v+(b.pose[i]-v)*u)
}
function instruments(p,vel,heading,pose){
 const clearance=simClearance(p)
 const edge=mode==='manual'?Math.min(140-Math.abs(p.x),140-Math.abs(p.z),230-p.y):Infinity
 const warnings=[]
 if(clearance<6)warnings.push(clearance<=0?'模拟碰撞 · 风机':'接近风机 '+clearance.toFixed(1)+' m')
 if(edge<8)warnings.push(edge<=0?'已达模拟边界':'距边界 '+edge.toFixed(1)+' m')
 if(p.y<ground(p.x,p.z)+1)warnings.push('接近模拟地面')
 $('warning').hidden=!warnings.length
 $('warning').textContent=warnings.join('　')
 $('warning').classList.toggle('danger',clearance<=0||edge<=0)
 $('hudData').textContent='H '+p.y.toFixed(1)+' m  ·  '+vel.length().toFixed(1)+' m/s  ·  '+Math.round(heading)+'°  ·  '+(pose?'云台 '+pose[3].toFixed(0)+'°':'模拟镜头')
 $('attitude').textContent=pose?'俯仰 '+pose[1].toFixed(1)+'°　横滚 '+pose[2].toFixed(1)+'°':'姿态未记录'
}
function simClearance(p){
 // Distance to simplified volumes of the central turbine only.
 let d=Math.hypot(p.x,p.z,p.y-clamp(p.y,0,94))-3.9
 d=Math.min(d,Math.hypot(p.x,p.y-94,p.z-clamp(p.z,-8,5))-4.5)
 for(let i=0;i<3;i++){
  const a=.12+i*2*pi/3,x=-Math.sin(a),y=Math.cos(a)
  const r=clamp(p.x*x+(p.y-94)*y,0,61)
  d=Math.min(d,Math.hypot(p.x-r*x,p.y-94-r*y,p.z-5)-2.6)
 }
 return d
}
function renderCockpit(){
 cockpit.position.copy(cam.position);cockpit.quaternion.copy(cam.quaternion)
 cockpit.aspect=W/H;cockpit.updateProjectionMatrix()
 drone.visible=false;renderer.render(scene,cockpit);drone.visible=true
 overlay.getContext('2d').clearRect(0,0,W,H)
}
