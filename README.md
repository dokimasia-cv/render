# @dokimasia/render

Turn a [JSON Resume](https://jsonresume.org/schema) into a PDF with the templates from [Dokimasia](https://dokimasia.cc).

- **Resume and CV templates, kept apart.** Ten resume presets (classic, compact, modern, serif, mono, minimal, executive, bold, technical, dense) and three CV presets (cv, academic, cv-modern). A CV never gets a resume template, and the other way round.
- **ATS-safe.** One column, real text, no tables or images, standard PDF fonts. Every preset passes Dokimasia's ATS layout check.
- **Templates are data.** A template is a small JSON object. Tune one, store it in the resume under `meta.dokimasia.template`, and it renders the same anywhere. Each look has a SHA-256 hash.
- **No dependencies of its own.** It needs `react` and `@react-pdf/renderer`, which you install.

## Install

```sh
npm install @dokimasia/render react @react-pdf/renderer
```

## Server (Node or Bun)

```ts
import { parseResume, renderPdf } from "@dokimasia/render";

const resume = parseResume(JSON.parse(input)); // null when it isn't a JSON Resume
if (!resume) throw new Error("not a resume");
const pdf = await renderPdf(resume, "modern"); // Uint8Array
```

Leave out the template to use the one in `meta.dokimasia.template`, or the default for `meta.dokimasia.docType` ("resume" or "cv").

## Browser

```tsx
import { pdf } from "@react-pdf/renderer";
import { ResumePdf, PRESETS } from "@dokimasia/render";

const blob = await pdf(<ResumePdf resume={resume} template={PRESETS.serif} />).toBlob();
```

## Dates in other languages

Dates print in English ("Mar 2023 - Present") unless you pass `dates`: 12 short month names, January first, and the word for an open end.

```ts
const es = { months: ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sept.", "oct.", "nov.", "dic."], present: "actualidad" };
await renderPdf(resume, "modern", { dates: es }); // "mar. 2023 - actualidad"
// In the browser: <ResumePdf resume={resume} dates={es} />
```

## Cover letters

`LetterPdf` (browser) and `renderLetterPdf` (server) print a letter under the resume's own header, in its template. A blank line in the body starts a new paragraph.

```ts
const pdf = await renderLetterPdf(resume, "Hello Acme team,\n\nI build payment systems...", { date: "December 5, 2026" });
```

## Custom templates

```ts
import { PRESETS, parseTemplate, templateMeta } from "@dokimasia/render";

const mine = parseTemplate({ ...PRESETS.classic, id: "custom", name: "Mine", accent: "#0f766e" });
resume.meta = { ...resume.meta, dokimasia: { ...resume.meta?.dokimasia, template: await templateMeta(mine!) } };
```

`parseTemplate` checks everything (fonts, sizes, margins, colours, section order) and returns `null` for anything else, so templates from files or requests are safe to use.

| Field | Values |
|---|---|
| `for` | `"resume"`, `"cv"` or `"both"` |
| `font` | `body` and `heading`: `"helvetica"`, `"times"`, `"courier"`; `size` 7 to 13 |
| `page` | `size`: `"auto"` (Letter in the US and Canada, A4 elsewhere), `"LETTER"`, `"A4"`; `x`, `y` margins 12 to 72 pt |
| `accent` | hex colour, for links and accent headings |
| `headings` | `style`: `"rule"`, `"plain"`, `"caps"`; `color`: `"text"`, `"accent"` |
| `header` | `"center"` or `"left"` |
| `density` | `"normal"` or `"compact"` |
| `order` | optional default section order |
| `dates` | optional: `"right"` (default) or `"below"` the entry title |
| `bullet` | optional: `"dot"` (default), `"dash"`, `"arrow"` |
| `nameSize` | optional: `"normal"` (default) or `"large"` |
| `skills` | optional: `"lines"` (one per group, default) or `"inline"` (one line) |

## Input

Pass anything from outside through `parseResume`. It bounds size and depth, drops `__proto__` and similar keys, and coerces each field the renderer reads to the type it expects, so a bad file gives a plain PDF, not a crash. Links in the PDF are http(s) only.

## Licence

MIT
