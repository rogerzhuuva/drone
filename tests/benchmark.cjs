const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  await page.goto(pathToFileURL(process.cwd()+'/index.html').href)
  for(const n of [1000,10000,50000]){
   const data=['time_s,east_m,height_m,south_m,event']
   for(let i=0;i<n;i++)data.push([i,i%100,90+Math.round(Math.sin(i/50)*30),40,''].join(','))
   await page.setInputFiles('#csv',{name:n+'.csv',mimeType:'text/csv',buffer:Buffer.from(data.join('\n'))})
   await page.waitForFunction(n=>document.getElementById('name').textContent===n+'.csv',n)
   await page.click('#play')
   console.log(n,await page.evaluate(async()=>{
    const times=[]
    let prev=performance.now()
    for(let i=0;i<70;i++){
     await new Promise(requestAnimationFrame)
     let now=performance.now()
     if(i>=10)times.push(now-prev)
     prev=now
    }
    times.sort((a,b)=>a-b)
    return [times[30],times[56]].map(v=>v.toFixed(1))
   }))
   await page.click('#play')
  }
 }finally{await browser.close()}
})()
