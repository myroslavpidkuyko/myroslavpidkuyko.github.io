(function cvDownload(){
  'use strict';
  const {PROFILE:p, CV:cv, cvSections:sections} = window;
  const btn = document.getElementById('download');
  const status = document.getElementById('download-note');
  // Load PDF resources only when requested. Nothing is sent to a server.
  let library;
  function loadEngine() {
    if (window.jspdf) return Promise.resolve(window.jspdf);
    return new Promise((resolve,reject) => {
      const tag=document.createElement('script');
      tag.src='vendor/jspdf.umd.min.js';
      tag.onload=()=>resolve(window.jspdf);
      tag.onerror=reject;
      document.head.appendChild(tag);
    });
  }
  async function font(weight) {
    const response=await fetch('fonts/Lato-'+weight+'.ttf');
    if (!response.ok) throw new Error('Font unavailable');
    const bytes=new Uint8Array(await response.arrayBuffer());
    let data='';
    for(let i=0;i<bytes.length;i+=16384) data+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(data);
  }
  function generate([{jsPDF},regular,bold]) {
    const doc=new jsPDF({unit:'pt',format:'a4',compress:true,putOnlyUsedFonts:true});
    const style=getComputedStyle(document.documentElement);
    const color=(key,fallback)=>{
      const value=style.getPropertyValue('--'+key).trim();
      return /^#[0-9a-f]{6}$/i.test(value)?value:fallback;
    };
    const ink=color('ink','#132f48'), accent=color('accent','#006961'), muted=color('muted','#495e6d');
    const width=doc.internal.pageSize.getWidth(),height=doc.internal.pageSize.getHeight();
    const left=45,right=width-left, edge=height-52;
    const family=regular&&bold?'Lato':'helvetica';
    if(family==='Lato') {
      doc.addFileToVFS('Lato-Regular.ttf',regular);
      doc.addFileToVFS('Lato-Bold.ttf',bold);
      doc.addFont('Lato-Regular.ttf',family,'normal');
      doc.addFont('Lato-Bold.ttf',family,'bold');
    }
    const clean = s => family==='Lato' ? s : s.replace(/[^\x00-\xff–—’“”]/g,ch=>ch.normalize('NFD')[0]);
    doc.setProperties({title:p.name+' · Curriculum vitae',author:p.name,subject:'Academic CV'});
    const type=(size,weight='normal',color=ink)=>doc.setFont(family,weight).setFontSize(size).setTextColor(color);
    const rule=y=>doc.setDrawColor(193,207,210).setLineWidth(.65).line(left,y,right,y);
    let y=57;
    const line=(s,x,y,link)=>{
      const label=clean(s);
      doc.text(label,x,y);
      if(!link) return;
      const path=link.startsWith('http')||link.startsWith('mailto:')?link:
        new URL(link,location.protocol==='file:'?p.website:location.href).href;
      if(/^(https?:|mailto:)/i.test(path))doc.link(x,y-doc.getFontSize(),doc.getTextWidth(label),doc.getFontSize()+2,{url:path});
    };
    function nextPage(){
      doc.addPage();
      type(10,'bold',ink);line(p.name,left,35);
      type(9,'normal',muted);doc.text('Curriculum vitae',right,35,{align:'right'});
      rule(44);y=66;
    }
    type(24,'bold');line(p.name,left,y);
    type(9.4,'normal',muted);doc.text(cv.updated,right,y,{align:'right'});y+=20;
    type(11,'bold',accent);line(p.position+', '+p.institution,left,y);y+=15;
    type(9.6,'normal',muted);line(p.unit+' · '+p.address.join(', '),left,y);y+=14;
    type(9.6,'normal',accent);line(p.email,left,y,'mailto:'+p.email);
    line(p.website.replace(/^https?:\/\//,'').replace(/\/$/,''),left+doc.getTextWidth(p.email)+20,y,p.website);
    y+=12;
    const makeRow=it=>{
      const x=it.date?left+78:left;
      const rows=[];
      // A name can wrap across two lines. Link just its characters on each line.
      function add(s,size,weight,color,link,authors) {
        if(!s)return;
        type(size,weight,color);
        const text=clean(s);
        let cursor=0;
        const byline=[];
        if(authors) {
          let start='with '.length;
          for(const {text:name,url} of window.authorParts(authors)){
            const end=start+clean(name).length;
            if(url)byline.push({start,end,url});
            start=end;
          }
        }
        for(const portion of doc.splitTextToSize(text,right-x-2)) {
          const regions=[];
          const offset=text.indexOf(portion,cursor);
          if(offset>=0){
            for(const {start,end,url} of byline){
              const a=Math.max(0,start-offset),b=Math.min(portion.length,end-offset);
              if(a<b)regions.push({dx:doc.getTextWidth(portion.slice(0,a)),width:doc.getTextWidth(portion.slice(a,b)),url});
            }
            cursor=offset+portion.length;
          }
          rows.push({s:portion,size,weight,color,link,regions,step:size*1.29});
        }
      }
      add(it.title,10.6,'bold',it.link?accent:ink,it.link);
      add(it.detail,9.9,'normal',ink,null,it.authors);
      add(it.note,9.45,'normal',muted);
      return {x,rows,height:rows.reduce((total,row)=>total+row.step,0)};
    };
    for(const [heading,items] of sections){
      const blocks=items.map(makeRow);
      const subheadingSpace=items.map((it,i)=>it.subheading ? (i===0 ? 17 : 23) : 0);
      // Keep a grouped section together when it fits on one fresh page.
      if(subheadingSpace.some(Boolean)){
        const total=37+blocks.reduce((sum,b,i)=>sum+subheadingSpace[i]+b.height+6,0);
        if(y+total>edge && 66+total<=edge)nextPage();
      }
      for(const [i,it] of items.entries()){
        const block=blocks[i];
        const need=block.height+(i===0?37:0)+subheadingSpace[i];
        if(y+need>edge && y>68)nextPage();
        if(i===0){
          y+=15;type(13.5,'bold',ink);line(heading,left,y);rule(y+6);y+=22;
        }
        if(it.subheading){
          y+=subheadingSpace[i]-17;
          type(11.5,'bold',accent);line(it.subheading,left,y);y+=17;
        }
        if(it.date){type(9.5,'normal',muted);line(String(it.date),left,y);}
        for(const row of block.rows){
          if(y>edge)nextPage();
          type(row.size,row.weight,row.color);line(row.s,block.x,y,row.link);
          for(const r of row.regions)doc.link(block.x+r.dx,y-row.size,r.width,row.size+2,{url:r.url});
          y+=row.step;
        }
        y+=6;
      }
    }
    const pages=doc.getNumberOfPages();
    for(let i=1;i<=pages;i++){
      doc.setPage(i);rule(height-39);
      type(9,'normal',muted);line(p.name,left,height-24);
      doc.text(i+' / '+pages,right,height-24,{align:'right'});
    }
    return doc;
  }
  btn.addEventListener('click',async ()=>{
    btn.disabled=true;
    const original=btn.textContent;
    btn.textContent='Preparing PDF…';status.textContent='';
    try{
      const local=location.protocol==='file:';
      library ||= Promise.all([loadEngine(),local?null:font('Regular'),local?null:font('Bold')]);
      const doc=generate(await library);
      doc.save(p.name.replace(/\s+/g,'')+'_CV.pdf');
    }catch(error){
      library=null;
      status.textContent='PDF generation failed. Open the CV page and use Print to save a copy.';
      console.error(error);
    }finally{
      btn.disabled=false;btn.textContent=original;
    }
  });
  let before;
  window.addEventListener('beforeprint',()=>{
    before=[...document.querySelectorAll('.cv-section:not([open])')];
    before.forEach(part=>part.open=true);
  });
  window.addEventListener('afterprint',()=>before?.forEach(part=>part.open=false));
})();
