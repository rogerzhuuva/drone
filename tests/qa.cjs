const assert=require('node:assert/strict')
const output=__dirname+'/../test-results/'
require('node:fs').mkdirSync(output,{recursive:true})
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let p=await browser.newPage({viewport:{width:1440,height:850}})
p.on('pageerror',err=>{throw err});p.on('console',m=>console.log(m.text().slice(0,160)))
await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
await p.waitForTimeout(1700)
await p.screenshot({path:output+'replay.png'})
await p.click('#play');await p.waitForTimeout(700);await p.click('#play')
console.log(await p.locator('#time').textContent())
await p.click('#follow');await p.click('#next');await p.click('#home')
await p.setInputFiles('#csv',{name:'test.csv',mimeType:'text/csv',buffer:Buffer.from('t,x,y,z,event\n0,0,0,0,start\n30,22,77,5,end')})
await p.waitForTimeout(300);await p.click('#next');await p.waitForFunction(()=>document.querySelector('#time').textContent==='00:00:30 / 00:00:30');console.log(await p.locator('#time').textContent())
await p.click('#prev')
await p.waitForFunction(()=>document.querySelector('#time').textContent.startsWith('00:00:00'))
if(process.argv[2]){
 await p.setInputFiles('#file',process.argv[2])
 await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
 await p.click('#play')
 await p.waitForFunction(()=>document.querySelector('video').currentTime>0.2)
 await p.click('#play')
 await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-Number(document.querySelector('#seek').value))<0.45)
 await p.click('#preview')
}
await p.click('#demo')
await p.click('#wide')
await p.click('#wide')
await p.click('#graph')
await p.waitForFunction(()=>document.querySelector('#seek').value>400)
for(let button of ['#shot','#save']){
 let [d]=await Promise.all([p.waitForEvent('download'),p.click(button)])
 assert.equal(await d.failure(),null);console.log(d.suggestedFilename())
}
}finally{await browser.close()}
})()
