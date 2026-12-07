import { createElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { LetterPdf, ResumePdf } from "./pdf.js";
import type { DateWords } from "./dates.js";
import type { Resume } from "./resume.js";
import { PRESETS, type Template } from "./template.js";

/**
 * A resume as PDF bytes, on a server (Node or Bun). In a browser, use
 * `pdf(<ResumePdf resume={r} />).toBlob()` from @react-pdf/renderer instead.
 * Pass input from outside through `parseResume` first. `opts.dates` writes dates in another
 * language; English when left out.
 */
export async function renderPdf(resume: Resume, template?: Template | string, opts: { dates?: DateWords } = {}): Promise<Uint8Array> {
  const t = typeof template === "string" ? (Object.hasOwn(PRESETS, template) ? PRESETS[template] : undefined) : template;
  if (typeof template === "string" && !t) throw new Error(`unknown template "${template}"`);
  // ResumePdf renders a <Document>; react-pdf's type only accepts the Document element itself.
  const doc = createElement(ResumePdf, { resume, template: t, dates: opts.dates }) as unknown as ReactElement<DocumentProps>;
  return new Uint8Array(await renderToBuffer(doc));
}

/** A cover letter as PDF bytes, with the resume's header and template. A blank line in `body` starts a paragraph. */
export async function renderLetterPdf(resume: Resume, body: string, opts: { date?: string; template?: Template } = {}): Promise<Uint8Array> {
  const doc = createElement(LetterPdf, { resume, body, ...opts }) as unknown as ReactElement<DocumentProps>;
  return new Uint8Array(await renderToBuffer(doc));
}
