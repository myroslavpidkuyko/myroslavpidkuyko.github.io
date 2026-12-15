(function site() {
  'use strict';
  const {PROFILE:p, PAPERS:papers, POLICY:policy, MEDIA:media, RESOURCES:resources, CV:cv, cvSections} = window;
  const page = document.body.dataset.page;
  const find = id => document.getElementById(id);
  const esc = value => String(value??'').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  function anchor(url, label, cls='') {
    if (!url || !/^(?:https?:\/\/|mailto:|[a-z0-9._/-]+(?:#|$)|#)/i.test(url)) return esc(label);
    return `<a class="${cls}" href="${esc(url)}">${esc(label)}</a>`;
  }
  const linkRow = (items, cls='') => `<div class="links ${cls}">${Object.entries(items)
    .filter(([,url])=>url).map(([label,url])=>anchor(url,label)).join('')}</div>`;
  const title = text => `<h1>${esc(text)}</h1>`;
  const nav = {index:'Home',research:'Research',policy:'Policy',codes:'Data & code',media:'Media',cv:'CV',contact:'Contact'};
  const groups = {published:'Publications',working:'Working papers',progress:'Work in progress',earlier:'Earlier research'};
  const workIndex = new Map([...papers, ...policy].map(x => [x.id,x]));
  const workPath = id => (workIndex.get(id)?.group ? 'research' : 'policy') + '.html#' + id;
  const profileLinks = {'Google Scholar':p.scholar,'LinkedIn':p.linkedin,GitHub:p.github};
  const mail = 'mailto:'+p.email;
  const mast = find('masthead');
  mast.innerHTML = `<div class="wrap bar">
    <a class="brand" href="index.html" aria-label="${esc(p.name)} home">${esc(p.initials)}</a>
    <button id="menu" aria-expanded="false" aria-controls="navlinks">Menu <span></span></button>
    <nav id="navlinks" aria-label="Main">${Object.entries(nav).map(([key,label]) =>
      `<a ${key===page?'aria-current="page"':''} href="${key}.html">${esc(label)}</a>`).join('')}</nav>
  </div>`;
  const toggleMenu = open => {
    find('menu').setAttribute('aria-expanded',String(open));
    mast.classList.toggle('open',open);
  };
  find('menu').onclick = () => toggleMenu(!mast.classList.contains('open'));
  document.addEventListener('keydown', e => {
    if (e.key==='Escape' && mast.classList.contains('open')) { toggleMenu(false); find('menu').focus(); }
  });
  document.addEventListener('click', e => { if (!mast.contains(e.target)) toggleMenu(false); });
  find('footer').innerHTML = `<div>© ${new Date().getFullYear()} ${esc(p.name)}<span class="location"> · ${esc(p.city)}</span></div>
    ${linkRow({'Email':mail,'Google Scholar':p.scholar})}`;
  // Published titles open their journal. Other titles can fall back to the research entry.
  function paperTitle(item,label=item.title,fallback='') {
    const journal=item.links?.Journal;
    return journal ? anchor(journal,label,'journal-title') : anchor(fallback,label);
  }
  function paperDownloads(item) {
    const files={};
    function add(label,path) {
      if(/^papers\/[\w/-]+\.pdf$/i.test(path)) files[label]=path;
    }
    add('PDF',item.links?.['Paper (PDF)']);
    for(const [series,path] of Object.entries(item.editions||{})) add(series+' (PDF)',path);
    return linkRow(files);
  }
  function home() {
    const featured = papers.filter(a=>a.featured).sort((a,b)=>a.featured-b.featured);
    return `<section class="intro">
      <div class="identity">${title(p.name)}
        <p class="role">${esc(p.position)}, ${esc(p.institution)}</p></div>
      <p class="lead">${esc(p.intro)}</p>
      <p class="bio">${esc(p.bio)}</p>
      <div class="actions">${anchor('research.html','View research','button')}<button class="plain" id="download" type="button">CV (PDF)</button>${anchor(mail,'Email')}${anchor(p.scholar,'Google Scholar')}<span id="download-note" role="status"></span></div>
      <img class="portrait" src="${esc(p.portrait)}" width="1075" height="1365" fetchpriority="high" alt="${esc(p.name)}">
    </section>
    <section class="selected"><div class="heading-row"><h2>Selected research</h2>${anchor('research.html','All papers')}</div>
    ${featured.map(it => `<article class="feature">
      <div class="meta"><strong>${esc(it.status || it.homeVenue || it.venue || groups[it.group])}</strong>
      <span>${esc(it.status ? it.homeVenue||it.venue : it.date||it.year)}</span></div>
      <div><h3>${paperTitle(it,it.shortTitle||it.title,workPath(it.id))}</h3>
      <p>${esc(it.finding)}</p></div></article>`).join('')}</section>`;
  }
  function authorNames(authors) {
    return window.authorParts(authors).map(({text,url})=>anchor(url,text,'coauthor')).join('');
  }
  function credit(authors) {
    if (!authors) return '';
    return `<p class="authors">with ${authorNames(authors)}</p>`;
  }
  function policyLinks(item) {
    const links={...item.links};
    if (item.related) links['Related research']=workPath(item.related);
    if(media.some(m=>m.work===item.id && m.kind!=='Research commentary')) links['Media coverage']='media.html#'+item.id;
    if(media.some(m=>m.work===item.id && m.kind==='Research commentary')) links['Commentary']='media.html#commentary-'+item.id;
    return linkRow(links);
  }
  function paper(item) {
    const meta = [item.status, item.venue, item.year].filter(Boolean).join(' · ');
    return `<article class="entry" id="${esc(item.id)}" data-match>
      ${meta?`<p class="publication">${esc(meta)}</p>`:''}
      <h3>${paperTitle(item)}</h3>${credit(item.authors)}
      ${item.finding?`<p class="finding">${esc(item.finding)}</p>`:''}
      ${paperDownloads(item)}
      ${item.abstract?`<details class="abstract"><summary>Research summary</summary><p>${esc(item.abstract)}</p></details>`:''}
    </article>`;
  }
  function search(label) {
    return `<div class="search"><label class="sr" for="query">${esc(label)}</label>
      <input id="query" type="search" placeholder="${esc(label)}" autocomplete="off">
      <button id="reset" hidden>Clear</button></div>
      <p role="status" id="results"></p>`;
  }
  function research() {
    return title('Research') +
      `<nav class="jumps" aria-label="Research sections">${Object.entries(groups)
       .filter(([id])=>papers.some(item=>item.group===id))
       .map(([id,label])=>anchor('#'+id,label)).join('')}</nav>`+
       search('Search by title, topic or author')+
       Object.entries(groups).map(([id,label])=>{
         const entries=papers.filter(item=>item.group===id);
         return entries.length?`<section class="collection" id="${id}"><h2>${label}</h2>${entries.map(paper).join('')}</section>`:'';
       }).join('');
  }
  function contributions() {
    return title('Policy contributions') + search('Search reports, authors or institutions') +
      `<section class="collection list">${policy.map(it => `<article class="entry" id="${esc(it.id)}" data-match>
        <h3>${esc(it.title)}</h3>
        <p class="publication">${esc(it.venue)} · ${esc(it.year)}</p>${credit(it.authors)}
        ${policyLinks(it)}</article>`).join('')}</section>`;
  }
  function toolsPage() {
    const entries = [...resources, ...papers.filter(it=>it.links?.Replication).map(it=>({
      title:it.title, category:'Replication', paper:it.id,
      description:[it.venue,it.year].filter(Boolean).join(', '), links:{'Replication files':it.links.Replication}
    }))];
    return title('Data & code') + entries.map(it => `<article class="split entry"><strong class="label">${esc(it.category)}</strong><div>
      <h3>${it.paper && workIndex.has(it.paper) ? paperTitle(workIndex.get(it.paper),it.title) : esc(it.title)}</h3><p>${esc(it.description)}</p>
      ${linkRow({...it.links,...(it.paper ? {'Research details':workPath(it.paper)}:{})})}</div></article>`).join('');
  }
  function coverage() {
    const sections = [
      ['Press coverage','Articles are grouped by the paper or report they cover. “Named in article” means the journalist mentions me by name. The other articles cover findings from reports or surveys I contributed to.',false],
      ['Research commentary','Columns and analysis discussing the research, listed separately from press coverage.',true]
    ];
    return title('Media')+sections.map(([heading,lead,commentary])=>{
      const items=media.filter(it=>(it.kind==='Research commentary')===commentary);
      const ids=[...new Set(items.map(it=>it.work))];
      return `<section class="press"><h2>${heading}</h2><p class="bio">${lead}</p>`+ids.map(id=>{
        const item=workIndex.get(id);
        if(!item) return '';
        return `<article id="${commentary?'commentary-':''}${esc(id)}" class="press-group"><h3>${paperTitle(item,item.shortTitle||item.title,workPath(id))}</h3>
        ${items.filter(i=>i.work===id).map(it=>`<div class="clip">
          <div class="meta"><strong>${esc(it.outlet)}</strong>
          <time datetime="${esc(it.date)}">${new Date(it.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></div>
          <div>${anchor(it.link,it.title)}<div class="caption">${esc(it.kind)} · ${it.language==='es'?'Spanish':'English'}</div></div></div>`).join('')}</article>`;
      }).join('')+'</section>';
    }).join('');
  }
  function row(it) {
    return `<div class="cv-row"><div class="year">${esc(it.date)}</div><div>
      ${it.title?`<strong>${it.link?anchor(it.link,it.title):esc(it.title)}</strong>`:''}
      ${it.detail?`<div>${it.authors ? 'with '+authorNames(it.authors) : esc(it.detail)}</div>`:''}
      ${it.note?`<div class="cv-note">${esc(it.note)}</div>`:''}</div></div>`;
  }
  function cvItem(it) {
    const heading=it.subheading ? `<h3 class="cv-subheading">${esc(it.subheading)}</h3>` : '';
    return heading + (it.link?.startsWith('cv.html#') ? course(it) : row(it));
  }
  function resume() {
    return `<div class="heading-row">${title('Curriculum vitae')}
      <button class="button" id="download" type="button">Download CV (PDF)</button></div>
      <div id="download-note" role="status"></div>
      <div class="contact-cv"><h2>${esc(p.name)}</h2><p>${esc(p.position)}, ${esc(p.institution)}</p>
      <p>${esc(p.unit)} · ${esc(p.address.join(', '))}</p>${anchor(mail,p.email)}</div>
      <div class="heading-row cv-tools"><span>Updated ${esc(cv.updated)}</span><button class="plain" id="expand">Expand all sections</button></div>
      ${cvSections.map(([name,items,id],idx)=>`<details class="cv-section"${id?` id="${esc(id)}"`:''}${idx<3?' open':''}>
      <summary>${esc(name)}</summary>${items.map(cvItem).join('')}</details>`).join('')}`;
  }
  function course({date,title:name,detail,link}) {
    const id=link?.split('#')[1];
    const info=window.COURSES?.[id];
    if(!info) return row({date,title:name,detail,link});
    const list=items=>'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
    return `<article id="${esc(id)}" class="cv-row syllabus"><span class="year">${esc(date)}</span>
      <div><strong>${esc(name)}</strong><div>${esc(detail)}</div>
        <details><summary>Course outline</summary><p>${esc(info.overview)}</p>${list(info.topics)}
        ${info.reading?'<strong>Reading</strong>'+list(info.reading):''}</details>
        ${info.links?linkRow(info.links):''}
      </div></article>`;
  }
  function contact() {
    return title('Contact')+`<div class="contact-grid"><section><h2>${esc(p.name)}</h2>
      <p>${esc(p.position)}<br>${anchor(p.unitUrl,p.unit)}<br>${esc(p.institution)}</p>
      ${anchor(mail,p.email)}${linkRow(profileLinks)}</section>
      <section><h2>Office</h2><address>${p.address.map(esc).join('<br>')}</address>
      ${linkRow({'Curriculum vitae':'cv.html','All links':'links.html'})}</section></div>`;
  }
  function links(){
    return title('Links') +
      `<div class="contact-grid"><section><h2>Profiles</h2>${linkRow(profileLinks)}
      <p>${anchor(p.unitUrl,p.unit)}<br>${esc(p.institution)}</p></section>
      <section><h2>Resources</h2>${linkRow({'Data & code':'codes.html','Curriculum vitae':'cv.html','Contact':'contact.html'})}</section></div>`;
  }
  const pages={index:home,research,policy:contributions,codes:toolsPage,media:coverage,cv:resume,contact,links};
  find('main').innerHTML=pages[page]();
  if (find('query')) {
    const query=find('query');
    const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const entries=[...document.querySelectorAll('[data-match]')];
    const filter=()=>{
      const q=fold(query.value.trim());
      let n=0;
      entries.forEach(el=>{el.hidden=!fold(el.textContent).includes(q); if(!el.hidden)n++;});
      document.querySelectorAll('.collection').forEach(el=>el.hidden=!el.querySelector('[data-match]:not([hidden])'));
      document.querySelectorAll('.jumps a').forEach(el=>el.hidden=find(el.hash.slice(1)).hidden);
      find('reset').hidden=!q;
      find('results').textContent=q ? (n ? n+(n===1?' result':' results') : 'No results. Try a different title or author.') : '';
    };
    query.oninput=filter;
    find('reset').onclick=()=>{query.value='';filter();query.focus();};
  }
  if(page==='cv') {
    const parts=[...document.querySelectorAll('.cv-section')];
    const label=()=>find('expand').textContent=parts.every(d=>d.open)?'Collapse all sections':'Expand all sections';
    parts.forEach(d=>d.ontoggle=label);
    find('expand').onclick=()=>{const open=!parts.every(d=>d.open);parts.forEach(d=>d.open=open);label();};
  }
  function reveal() {
    const id=location.hash.slice(1);
    if(!id) return;
    if(id==='download' && page==='cv') { find(id).focus({preventScroll:true}); return; }
    const target=find(id);
    if(!target) return;
    if(target.classList.contains('cv-section')) target.open=true;
    if(target.classList.contains('syllabus')){
      target.closest('.cv-section').open=true;
      target.querySelector('details').open=true;
    }
    if(target.hidden && find('query')) find('reset').click();
    target.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',reveal);
  if(location.hash) (document.fonts?.ready || Promise.resolve()).then(()=>requestAnimationFrame(reveal));
})();
