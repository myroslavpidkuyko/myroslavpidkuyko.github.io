# Myroslav Pidkuyko · academic website

[Open the live preview](https://myroslavpidkuyko.github.io/preview/) · [Edit the live preview folder](https://github.com/myroslavpidkuyko/myroslavpidkuyko.github.io/tree/master/preview)

The `academic-redesign` branch contains a standalone copy of the site. GitHub Pages serves the preview from `master/preview/`. The two copies do not sync automatically. For a change to the live preview, edit the corresponding file in that folder on `master`. Keep the old homepage in place until you decide to replace it.

## Where to make changes

| To change | Edit |
| --- | --- |
| Colours, fonts, column width, portrait size | [theme.css](theme.css) |
| Spacing, navigation layout, mobile and print styles | [style.css](style.css) |
| Name, homepage text, office, email and profiles | [data/profile.js](data/profile.js) |
| Photo | Replace [portrait.jpg](portrait.jpg) or edit the portrait filename in the profile |
| Publications, projects and featured research | [data/papers.js](data/papers.js) |
| Co-author websites | [data/coauthors.js](data/coauthors.js) |
| Policy contributions in their displayed order | [data/policy.js](data/policy.js) |
| Press and research commentary | [data/media.js](data/media.js) |
| Data and code resources | [data/resources.js](data/resources.js) |
| Employment, education, teaching, talks and CV date | [data/cv.js](data/cv.js) |
| Course outlines and syllabuses shown only in the CV | [data/courses.js](data/courses.js) |

For a different accent, change `--accent` in the theme to a six-digit colour such as `#332288`. The PDF reads `--accent`, `--ink` and `--muted` from the same file. Check the contrast of links and white button text after changing colours.

## Adding a paper

1. Upload the public PDF to [papers](papers/) beside the other documents. Use a short lowercase filename with hyphens.
2. Add a record inside the array in [data/papers.js](data/papers.js). Separate adjacent records with a comma. Keep the existing assignment and closing bracket.
3. Choose a unique, permanent `id`. It also forms the direct URL for that paper, for example `research.html#my-paper`.
4. Update `updated` in [data/cv.js](data/cv.js) if you have changed the CV.

```json
{
  "id": "my-paper",
  "group": "working",
  "title": "Title of the paper",
  "authors": "First Coauthor and Second Coauthor",
  "venue": "Working paper series and number",
  "year": "2026",
  "finding": "A short statement of the main result.",
  "abstract": "A longer summary for the expandable section.",
  "links": {
    "Paper (PDF)": "papers/my-paper.pdf"
  },
  "editions": {
    "Banco de España WP 1234": "papers/dt1234e.pdf"
  }
}
```

- Choose `published`, `working`, `progress` or `earlier`. Move the same record when a paper is accepted to keep its links working. Use an empty authors string for solo work.
- In [data/coauthors.js](data/coauthors.js), match each name exactly as written in a paper and enter an HTTPS link to the author’s personal page, institution or research profile. Separate co-authors with commas and a final “and”. Links appear on Research, Policy and in both CV formats. Unlisted names are displayed as plain text.
- Add a numeric `featured` value to show a paper on the homepage. Lower numbers come first. Use `shortTitle` or `homeVenue` when you need a shorter label.
- Add `Journal` to `links` with the full DOI URL to make the title clickable. Leave it out while the paper is unpublished.
- Use `Paper (PDF)` for the main manuscript and `editions` for official series versions. Use paths inside `papers/`. Each edition label gets “(PDF)” automatically. Omit an entry when there is no corresponding file.
- Put a replication URL in `links.Replication` to show it on Data & code. Briefs and media have their own entries on Policy and Media.
- Published work, working papers, work in progress and policy contributions feed the online CV and its PDF. Use `"cv": false` to omit a record. Earlier research stays in the archive.
- To add a policy contribution, copy one record in the policy file. Use `related` to point to a research id. The policy page follows the order of the file.
- To link press coverage to a publication or contribution, set `work` to the matching id in the media file. Use `Named in article` when the journalist names the researcher, `Report coverage` or `Survey coverage` for institutional findings, and `Research commentary` for analysis. Dates use YYYY-MM-DD. Article descriptions are in English. The language code describes the linked original.

## Running and checking the site

No build step or external service is needed. From the directory containing the website, run `python3 -m http.server 8000` and visit [localhost](http://localhost:8000/). Use this local server when checking the PDF so the browser can read the bundled fonts.

- [app.js](app.js) renders the pages. [cv-data.js](cv-data.js) controls which sections appear in the web CV and PDF. [cv-pdf.js](cv-pdf.js) creates the downloadable file locally in the visitor’s browser, including collapsed sections.
- The HTML files set the page titles and search descriptions. JavaScript is required for interactive content and PDF generation.
- Check the new entry on Research or Policy, follow each document link, and download the CV. When moving the site, keep all relative paths together. Links in the generated PDF point to the site where it was generated.
- Lato, Lora and jsPDF are distributed locally with their licence files in [fonts](fonts/) and [vendor](vendor/).
