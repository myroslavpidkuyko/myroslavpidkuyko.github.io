const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright-core');
const root='https://myroslavpidkuyko.github.io/preview/';
(async()=>{
  for(let n=0;n<12;n++){
    const response=await fetch(root+'data/coauthors.js?profiles='+n);
    if(response.ok && (await response.text()).trim()===fs.readFileSync('data/coauthors.js','utf8').trim())break;
    if(n===11) throw Error('New profile file not yet served');
    await new Promise(resolve=>setTimeout(resolve,5000));
  }
  for(const n of [822,1105]){
    const path='papers/suerf-'+n+'.pdf';
    const response=await fetch(root+path);
    assert.equal(response.status,200);
    assert(Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync(path)));
    console.log('Verified hosted SUERF brief',n);
  }
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true});
  try {
    let errors=[];
    for (const width of [1440,390,800,320]) {
      const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});
      page.on('pageerror',err=>errors.push(err.message));
      page.on('response',resp=>{if(resp.status()>=400)errors.push([resp.status(),resp.url()])});
      for (const name of ['index','research','policy','codes','media','contact','links','cv']){
        await page.goto(root+name+'.html');
        await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.locator('h1').count(),1,name);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
        if(['research','codes'].includes(name))assert.equal(await page.locator('a[href="https://doi.org/10.7910/DVN/EEOQFC"]').count(),1);
        if(['research','policy','cv'].includes(name)){
          assert(await page.evaluate(()=>[...document.querySelectorAll('a.coauthor')].every(a=>a.getAttribute('href')===window.COAUTHORS[a.textContent])));
          assert.equal(await page.evaluate(()=>Object.keys(window.COAUTHORS).length),74);
        }
        if(name==='research'){
          assert.equal(await page.locator('#consumption-taxes .coauthor').count(),2);
          assert.equal(await page.locator('a[href*="papers/suerf-"]').count(),2);
          await page.fill('#query','Garcia-Miralles');
          assert(await page.locator('article:visible').count()>=2);
          await page.click('#reset');
          await page.locator('#fiscal-drag details.authors summary').click();
          assert.equal(await page.locator('#fiscal-drag .coauthor:visible').count(),32);
        }
        if(name==='policy'){
          assert.equal(await page.locator('article').count(),13);
          for(const n of [822,1105]){
            assert.equal(await page.locator('#suerf-'+n+' a[href="papers/suerf-'+n+'.pdf"]').count(),1);
          }
        }
        if(name==='cv'){
          await page.click('#expand');
          assert.equal(await page.locator('.cv-row a.coauthor:visible').count(),126);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
          await page.click('#expand');
        }
        if((name==='index'&&width===390)||(name==='cv'&&width===1440)){
          const event=page.waitForEvent('download',{timeout:14000});
          await page.click('#download');const download=await event;
          await download.saveAs('/tmp/'+name+'.pdf');
          console.log('Downloaded from',name,download.suggestedFilename());
        }
      }
      console.log('Checked all pages at',width);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
