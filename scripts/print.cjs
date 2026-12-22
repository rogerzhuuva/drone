const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.goto(pathToFileURL(path.resolve(__dirname,'../docs/guide.html')).href)
 console.log(await p.evaluate(()=>[...document.querySelectorAll('section')].map(s=>s.lastElementChild.getBoundingClientRect().bottom-s.getBoundingClientRect().top)))
 await p.pdf({path:path.resolve(__dirname,'../docs/WindTrace.pdf'),preferCSSPageSize:true,printBackground:true})
}finally{await browser.close()}
})()
