import type { Resume } from "./resume.js";

export type Segment = { text: string; bold: boolean };

// Keywords bolded wherever they appear in prose. Stored as an extension
// (`meta.dokimasia.emphasis`) so the strings stay plain JSON Resume.
export function emphasisTerms(resume: Resume): string[] {
  return resume.meta?.dokimasia?.emphasis ?? [];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function emphasize(text: string, terms: string[]): Segment[] {
  const words = terms.map((t) => t.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  // Legacy inline **x** markers still render bold.
  const parts = [...words.map((w) => `(?<![\\w-])${escape(w)}(?![\\w])`), "\\*\\*.+?\\*\\*"];
  const re = new RegExp(parts.join("|"), "g");
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[0].replace(/^\*\*|\*\*$/g, ""), bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
}
