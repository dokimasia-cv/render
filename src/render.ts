import { createElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { ResumePdf } from "./pdf.js";
import type { Resume } from "./resume.js";
import { PRESETS, type Template } from "./template.js";

/**
 * A resume as PDF bytes, on a server (Node or Bun). In a browser, use
 * `pdf(<ResumePdf resume={r} />).toBlob()` from @react-pdf/renderer instead.
 * Pass input from outside through `parseResume` first.
 */
export async function renderPdf(resume: Resume, template?: Template | string): Promise<Uint8Array> {
  const t = typeof template === "string" ? (Object.hasOwn(PRESETS, template) ? PRESETS[template] : undefined) : template;
  if (typeof template === "string" && !t) throw new Error(`unknown template "${template}"`);
  // ResumePdf renders a <Document>; react-pdf's type only accepts the Document element itself.
  const doc = createElement(ResumePdf, { resume, template: t }) as unknown as ReactElement<DocumentProps>;
  return new Uint8Array(await renderToBuffer(doc));
}
