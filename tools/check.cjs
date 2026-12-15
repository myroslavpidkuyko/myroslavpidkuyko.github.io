const {chromium} = require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true});
 try {
 const root=process.env.SITE_URL || 'http://127.0.0.1:8137/';
 if(process.env.SITE_URL){
   const current=await fetch(root+'app.js?check=teaching-cv');
   console.log('Published application',current.status,current.url);
   assert.equal(current.status,200);
   assert.equal((await current.text()).trim()===fs.readFileSync('app.js','utf8').trim(),true,'Published site is still updating');
   const res=await fetch(root);assert.equal(res.status,200);
   console.log('Homepage at /preview/ returned',res.status);
   const archive=await fetch(root+'teaching.html?check=cv-only');
   console.log('Removed preview teaching page',archive.status);
   assert.equal(archive.status,404);
 }
 const paths=['index','research','cv','policy','codes','media','contact','links'];
 const errs=[];
 fs.mkdirSync('checks',{recursive:true});
 for(const width of [1440,390,800,320]){
   const page=await browser.newPage({viewport:{width,height:width>810?960:844},acceptDownloads:true});
   page.on('pageerror',e=>errs.push(e.message));
   page.on('console',msg=>{if(msg.type()==='error') errs.push(msg.text())});
   page.on('response',r=>{if(r.status()>=400) errs.push([r.status(),r.url()])});
   for(const name of paths) {
     await page.goto(root+name+'.html');
     await page.evaluate(()=>document.fonts.ready);
     const data=await page.evaluate(()=>[document.documentElement.scrollWidth,document.querySelectorAll('h1').length,document.querySelectorAll('[data-match]').length,Array.from(document.links).map(a=>a.getAttribute('href'))]);
     if(data[0]>width+1 || data[1]!==1) errs.push(name+' '+width+' overflow/h1 '+data[0]+' '+data[1]);
     if(data[3].some(u=>u.includes('dropbox.com')))errs.push('Dropbox visitor link '+name);
     for(const u of data[3])if(!/^(https?:|mailto:|#)/.test(u)&&!fs.existsSync(u.split('#')[0]))errs.push(name+' misdirected '+u);
     if((width===1440||width===390)&&['index','research','cv','policy','media'].includes(name))await page.screenshot({path:'checks/'+name+width+'.jpg',quality:81,fullPage:name==='index'});
     assert.equal(await page.locator('a[href*="teaching.html"]').count(),0);
     if(name==='cv')assert.equal(await page.locator('article.syllabus').count(),3);
     else assert(!(await page.locator('body').innerText()).includes('Teaching'));
     if(name==='index') {
       assert.equal(await page.locator('.portrait').evaluate(e=>e.naturalWidth),1075);
       assert.equal(await page.locator('.feature').count(),3);
       if(width<760){await page.click('#menu');assert(await page.isVisible('#navlinks'));await page.keyboard.press('Escape');assert(!await page.isVisible('#navlinks'))}
       if(width===390){const event=page.waitForEvent('download',{timeout:14000});await page.click('#download');let file=await event;console.log('CV on mobile',file.suggestedFilename());}
     }
     if(name==='cv' && width===1440){
       await page.click('#expand');assert.equal(await page.locator('.cv-section:not([open])').count(),0);
       await page.click('#expand');assert.equal(await page.locator('.cv-section[open]').count(),0);
       const event=page.waitForEvent('download',{timeout:14000});await page.click('#download');
       const file=await event;await file.saveAs('checks/cv.pdf');
       console.log('Generated',file.suggestedFilename(),fs.statSync('checks/cv.pdf').size);
     }
     if(name==='research'){
       assert.equal(data[2],17);
       await page.fill('#query','Garcia-Miralles');
       assert(await page.locator('[data-match]:visible').count()>=2);
       await page.fill('#query','no entries here');
       assert.equal(await page.locator('[data-match]:visible').count(),0);
       await page.click('#reset');await page.locator('details.abstract summary').first().click();
       assert(await page.locator('details.abstract p').first().isVisible());
     }
     if(name==='policy') assert.equal(data[2],11);
     if(name==='media') assert(await page.locator('.clip').count()===21);
   }
   await page.goto(root+'index.html');await page.locator('.feature h3 a').first().click();
   await page.waitForSelector('article:target',{timeout:3000});
   await page.goto(root+'cv.html#numecon');
   await page.waitForSelector('article#numecon details[open] p',{timeout:5000});
   await page.goto(root+'policy.html');
   await page.fill('#query','financial competences');
   assert.equal(await page.locator('.entry:visible').count(),2);
   await page.click('#reset');
   await page.locator('a[href="media.html#housing-affordability"]').first().click();
   await page.waitForSelector('article:target',{timeout:5000});
   console.log(width,'All pages checked'); await page.close();
 }
 if(process.env.SITE_URL){
   let count=0;
   for(const f of fs.readdirSync('papers').filter(f=>f.endsWith('.pdf'))){
     const u='papers/'+f;const r=await fetch(root+u);
     assert.equal(r.status,200,u);assert.equal(Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(u)),true,u);
     count++;
   }
   console.log('Public PDF files byte-for-byte identical',count);
 }
 console.log(JSON.stringify(errs.slice(0,20)));assert.equal(errs.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
