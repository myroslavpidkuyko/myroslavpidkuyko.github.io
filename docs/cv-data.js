// Both the screen and PDF render these same sections. Never retype paper titles here.
(function () {
  const {PROFILE:p, CV:c, PAPERS:papers, POLICY:policy} = window;
  // Keep the original separators intact on the site and in the PDF.
  window.authorParts = authors => authors.split(/(,\s*(?:and )?| and )/).map((text,index) => {
    const url = index % 2 === 0 ? window.COAUTHORS?.[text] : null;
    return {text, url:typeof url==='string' && /^https:\/\//.test(url) ? url : null};
  });
  function rows(data) {
    return data.map(([date, title, detail, note]) => ({date, title, detail, note}));
  }
  function works(data) {
    return data.filter(item => item.cv !== false).map(item => {
      const {title, authors, venue, year, status, links={}} = item;
      const link = links.Journal || links['Paper (PDF)'] || Object.values(item.editions||{})[0] || Object.values(links)[0];
      return {
        title, authors, date:year, link, detail:authors ? 'with ' + authors : '',
        note:[venue, status].filter(Boolean).join(' · ')
      };
    });
  }
  const group = key => works(papers.filter(paper => paper.group === key));
  const service = entries => entries.map(([title, detail]) => ({title, detail}));
  // Keep each role heading with its first course on screen and across PDF page breaks.
  const teaching = c.teaching.flatMap(({role, courses}) =>
    courses.map(([date, title, detail, link], index) => ({
      date, title, detail, link, subheading: index === 0 ? role : ''
    })));
  const sections = [
    ['Employment', rows(c.employment)],
    ['Education', rows(c.education)],
    ['Research interests', [{title:p.fields}]],
    ['Publications and accepted papers', group('published')],
    ['Working papers', group('working')],
    ['Policy contributions', works(policy)],
    ['Work in progress', group('progress')],
    ['Teaching', teaching, 'teaching'],
    ['Research experience', rows(c.research)],
    ['Awards, scholarships and grants', rows(c.awards)],
    ['Seminars and conferences', c.talks.map(([date, detail]) => ({date, detail}))],
    ['Professional activities', service(c.service)],
    ['Languages and computing', service(c.skills)]
  ];
  window.cvSections = sections.filter(([, items]) => items.length);
})();
