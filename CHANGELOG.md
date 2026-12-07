# Changelog

## 0.5.0

- `card` CV preset: Geist, a tinted header panel, skill chips, grouped highlights and keywords in the accent colour.
- `geist` font, embedded from files bundled in the package (SIL OFL 1.1, `fonts/Geist-OFL.txt`). Registered only when a template uses it.
- Optional template fields: `header: "card"`, `headings.style: "spaced"`, `skills: "chips"`, `bullet: "disc"`, `emphasis` (bold or accent), `titles` (position-first or org-first) and `colors`. Templates without them hash as before.
- JSON Resume extensions: `work[].groups` (highlights under small headings), `projects[].roles`, `meta.dokimasia.sectionTitles`.
- Lines break between words only, never inside a word or at its own hyphen, so extracted text keeps whole keywords. This can move line breaks in every preset.
- Emphasis no longer matches inside hyphenated words ("designed" in "Co-designed").
- A span that starts and ends in the same period prints once ("2026", not "2026 - 2026").

## 0.4.0

- `dates` option on `ResumePdf` and `renderPdf` (third argument): month names and the word for an open end, so dates print in the resume's language. English when left out, so existing output is unchanged.
- `DateWords` type and `ENGLISH_DATES` export.

## 0.3.0

- `LetterPdf` and `renderLetterPdf`: a cover letter with the same name, headline and contact line as the resume, in its template. A blank line in the body starts a paragraph.

## 0.2.0

- Four optional template fields: `dates` (right or below the title), `bullet` (dot, dash, arrow), `nameSize` (normal or large) and `skills` (one line per group, or all inline). Templates without them render and hash as before.
- Six new presets: minimal, executive, bold, technical and dense for resumes, cv-modern for CVs.
- `BULLETS` export: the character each bullet value prints.

## 0.1.0

- First release: `ResumePdf`, `renderPdf`, seven presets (five resume, two CV), custom templates with `parseTemplate`, `templateHash` and `templateMeta`, and `parseResume` for untrusted input.
