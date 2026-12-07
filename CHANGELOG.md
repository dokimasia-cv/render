# Changelog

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
