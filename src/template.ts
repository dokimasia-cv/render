import { SECTIONS, type DocType, type Region, type Resume, type SectionKey, type TemplateRef } from "./resume.js";

// A template is data, not a component: one renderer (pdf.tsx) reads it. That keeps
// presets cheap to add, lets people tune their own, and lets a resume file carry
// the exact look it was exported with (meta.dokimasia.template).

/** Fonts a template can use. The PDF standard fonts need nothing embedded; the rest ship with the package. */
export const FONTS = {
  helvetica: { regular: "Helvetica", bold: "Helvetica-Bold" },
  times: { regular: "Times-Roman", bold: "Times-Bold" },
  courier: { regular: "Courier", bold: "Courier-Bold" },
  /** Embedded (SIL OFL 1.1, bundled in the package). Adds about 120 KB per weight used to the PDF. */
  geist: { regular: "Geist", bold: "Geist-Bold" },
} as const;
export type FontId = keyof typeof FONTS;

export type Template = {
  /** Preset id, or "custom". */
  id: string;
  name: string;
  /** Resumes and CVs are different documents: a template is made for one of them, or both. */
  for: DocType | "both";
  font: { body: FontId; heading: FontId; size: number };
  /** "auto" is Letter in the US and Canada, A4 elsewhere. */
  page: { size: "auto" | "LETTER" | "A4"; x: number; y: number };
  /** Hex colour for links, and for headings when `headings.color` is "accent". */
  accent: string;
  /** "spaced" is caps with wide letter spacing over a light rule. */
  headings: { style: "rule" | "plain" | "caps" | "spaced"; color: "text" | "accent" };
  /** "card" sets name, headline and contacts on a tinted rounded panel (`colors.tint`). */
  header: "center" | "left" | "card";
  density: "normal" | "compact";
  /** Default section order, before any order the person set. CVs lead with education. */
  order?: SectionKey[];
  /** Where entry dates go: right-aligned on the title line (default), or on their own line under it. */
  dates?: "right" | "below";
  /** Bullet mark. Default "dot". */
  bullet?: "dot" | "dash" | "arrow" | "disc";
  /** Size of the person's name. Default "normal". */
  nameSize?: "normal" | "large";
  /** Skills as one line per group (default), or all on one line. */
  skills?: "lines" | "inline" | "chips";
  /** How `meta.dokimasia.emphasis` keywords show: bold (default), or in the accent colour. */
  emphasis?: "bold" | "accent";
  /** Entry title lines: "Position | Org" (default), or the org in bold then the position in the accent colour. */
  titles?: "position-first" | "org-first";
  /** Extra colours. Each falls back to a neutral default. */
  colors?: { name?: string; muted?: string; tint?: string; chip?: string; group?: string };
};

export const COLOR_KEYS = ["name", "muted", "tint", "chip", "group"] as const;

/** The characters each `bullet` value prints. "disc" needs an embedded font; standard fonts print "•" instead. */
export const BULLETS = { dot: "•", dash: "–", arrow: "›", disc: "●" } as const;

const CLASSIC: Template = {
  id: "classic",
  name: "Classic",
  for: "resume",
  font: { body: "helvetica", heading: "helvetica", size: 9 },
  page: { size: "auto", x: 24, y: 20 },
  accent: "#1a4fb5",
  headings: { style: "rule", color: "text" },
  header: "center",
  density: "normal",
};

// Resume presets: one or two pages, experience first. CV presets: longer documents
// that lead with education, publications and awards. They never mix in the picker.
export const PRESETS: Record<string, Template> = {
  classic: CLASSIC,
  compact: { ...CLASSIC, id: "compact", name: "Compact", font: { ...CLASSIC.font, size: 8.5 }, page: { size: "auto", x: 18, y: 16 }, density: "compact" },
  modern: { ...CLASSIC, id: "modern", name: "Modern", accent: "#0f766e", headings: { style: "caps", color: "accent" }, header: "left" },
  serif: { ...CLASSIC, id: "serif", name: "Serif", font: { body: "times", heading: "times", size: 10 }, accent: "#7c2d12" },
  mono: { ...CLASSIC, id: "mono", name: "Mono", font: { body: "courier", heading: "courier", size: 8.5 }, accent: "#1f2937", headings: { style: "caps", color: "text" }, header: "left" },
  minimal: { ...CLASSIC, id: "minimal", name: "Minimal", accent: "#374151", headings: { style: "plain", color: "text" }, header: "left", bullet: "dash", dates: "below" },
  executive: { ...CLASSIC, id: "executive", name: "Executive", font: { body: "helvetica", heading: "times", size: 9.5 }, page: { size: "auto", x: 36, y: 28 }, accent: "#1e3a5f", headings: { style: "rule", color: "accent" }, nameSize: "large" },
  bold: { ...CLASSIC, id: "bold", name: "Bold", accent: "#b91c1c", headings: { style: "caps", color: "accent" }, header: "left", nameSize: "large", bullet: "arrow" },
  technical: { ...CLASSIC, id: "technical", name: "Technical", font: { body: "helvetica", heading: "courier", size: 9 }, accent: "#4338ca", headings: { style: "caps", color: "text" }, header: "left", bullet: "arrow", skills: "inline", order: ["skills", "work", "projects", "education"] },
  dense: { ...CLASSIC, id: "dense", name: "Dense", font: { body: "helvetica", heading: "helvetica", size: 8 }, page: { size: "auto", x: 16, y: 14 }, density: "compact", headings: { style: "caps", color: "text" }, skills: "inline" },
  cv: {
    id: "cv",
    name: "CV",
    for: "cv",
    font: { body: "helvetica", heading: "helvetica", size: 9.5 },
    page: { size: "auto", x: 36, y: 32 },
    accent: "#1e3a8a",
    headings: { style: "caps", color: "accent" },
    header: "left",
    density: "normal",
  },
  academic: {
    id: "academic",
    name: "Academic CV",
    for: "cv",
    font: { body: "times", heading: "times", size: 10.5 },
    page: { size: "auto", x: 54, y: 48 },
    accent: "#111111",
    headings: { style: "rule", color: "text" },
    header: "center",
    density: "normal",
    order: ["education", "publications", "work", "awards", "projects", "certificates", "skills", "languages", "volunteer", "interests"],
  },
  // Tinted header card, skill chips, grouped bullets and accent keywords, in Geist.
  card: {
    id: "card",
    name: "Card",
    for: "cv",
    font: { body: "geist", heading: "geist", size: 9 },
    page: { size: "A4", x: 34, y: 21 },
    accent: "#4049c4",
    headings: { style: "spaced", color: "accent" },
    header: "card",
    density: "normal",
    order: ["skills", "work", "projects", "education"],
    bullet: "disc",
    nameSize: "large",
    skills: "chips",
    emphasis: "accent",
    titles: "org-first",
    colors: { name: "#0d1a66", muted: "#5b5f6a", tint: "#dde0fd", chip: "#e7e8f8", group: "#7a4f86" },
  },
  "cv-modern": {
    id: "cv-modern",
    name: "Modern CV",
    for: "cv",
    font: { body: "helvetica", heading: "helvetica", size: 9.5 },
    page: { size: "auto", x: 40, y: 36 },
    accent: "#0f766e",
    headings: { style: "rule", color: "accent" },
    header: "left",
    density: "normal",
    nameSize: "large",
    dates: "below",
    order: ["education", "work", "publications", "projects", "awards", "certificates", "skills", "languages", "volunteer", "interests"],
  },
};

/** The default preset for a document type. */
export function defaultTemplate(docType: DocType): Template {
  return Object.values(PRESETS).find((t) => t.for === docType) ?? CLASSIC;
}

/** Presets offered for a document type. */
export function presetsFor(docType: DocType): Template[] {
  return Object.values(PRESETS).filter((t) => t.for === docType || t.for === "both");
}

export function pageSize(t: Template, region?: Region): "LETTER" | "A4" {
  if (t.page.size !== "auto") return t.page.size;
  return !region || region === "us" || region === "ca" ? "LETTER" : "A4";
}

const HEX = /^#[0-9a-f]{6}$/i;
const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const oneOf = <T extends string>(v: unknown, xs: readonly T[]): v is T => typeof v === "string" && (xs as readonly string[]).includes(v);
const fontId = (v: unknown): v is FontId => oneOf(v, Object.keys(FONTS) as FontId[]);

/** A template from untrusted input (an imported file, an API body), or null. Unknown keys are dropped. */
export function parseTemplate(x: unknown): Template | null {
  if (!x || typeof x !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- every field is checked below before use
  const o = x as Record<string, any>;
  const ok =
    typeof o.id === "string" && /^[a-z0-9-]{1,40}$/.test(o.id) &&
    typeof o.name === "string" && o.name.length > 0 && o.name.length <= 60 &&
    oneOf(o.for, ["resume", "cv", "both"] as const) &&
    fontId(o.font?.body) && fontId(o.font?.heading) && num(o.font?.size, 7, 13) &&
    oneOf(o.page?.size, ["auto", "LETTER", "A4"] as const) && num(o.page?.x, 12, 72) && num(o.page?.y, 12, 72) &&
    typeof o.accent === "string" && HEX.test(o.accent) &&
    oneOf(o.headings?.style, ["rule", "plain", "caps", "spaced"] as const) && oneOf(o.headings?.color, ["text", "accent"] as const) &&
    oneOf(o.header, ["center", "left", "card"] as const) &&
    oneOf(o.density, ["normal", "compact"] as const) &&
    (o.dates === undefined || oneOf(o.dates, ["right", "below"] as const)) &&
    (o.bullet === undefined || oneOf(o.bullet, ["dot", "dash", "arrow", "disc"] as const)) &&
    (o.nameSize === undefined || oneOf(o.nameSize, ["normal", "large"] as const)) &&
    (o.skills === undefined || oneOf(o.skills, ["lines", "inline", "chips"] as const)) &&
    (o.emphasis === undefined || oneOf(o.emphasis, ["bold", "accent"] as const)) &&
    (o.titles === undefined || oneOf(o.titles, ["position-first", "org-first"] as const)) &&
    (o.colors === undefined || (!!o.colors && typeof o.colors === "object" && !Array.isArray(o.colors) &&
      Object.keys(o.colors).every((k) => oneOf(k, COLOR_KEYS) && typeof o.colors[k] === "string" && HEX.test(o.colors[k])))) &&
    (o.order === undefined || (Array.isArray(o.order) && o.order.length <= SECTIONS.length && new Set(o.order).size === o.order.length && o.order.every((k: unknown) => oneOf(k, SECTIONS))));
  if (!ok) return null;
  return {
    id: o.id,
    name: o.name,
    for: o.for,
    font: { body: o.font.body, heading: o.font.heading, size: o.font.size },
    page: { size: o.page.size, x: o.page.x, y: o.page.y },
    accent: o.accent.toLowerCase(),
    headings: { style: o.headings.style, color: o.headings.color },
    header: o.header,
    density: o.density,
    ...(o.order ? { order: [...o.order] } : {}),
    ...(o.dates ? { dates: o.dates } : {}),
    ...(o.bullet ? { bullet: o.bullet } : {}),
    ...(o.nameSize ? { nameSize: o.nameSize } : {}),
    ...(o.skills ? { skills: o.skills } : {}),
    ...(o.emphasis ? { emphasis: o.emphasis } : {}),
    ...(o.titles ? { titles: o.titles } : {}),
    ...(o.colors && Object.keys(o.colors).length
      ? { colors: Object.fromEntries(Object.entries(o.colors as Record<string, string>).map(([k, v]) => [k, v.toLowerCase()])) }
      : {}),
  };
}

// Sorted keys at every level, so the same template always gives the same text.
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}

/** "sha256:<hex>" of the template's canonical JSON. Same look, same hash. */
export async function templateHash(t: Template): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(t)));
  return `sha256:${[...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** The template a resume asks for in `meta.dokimasia.template`, else the default for its
 * document type. A resume template is never used for a CV, or the other way round. */
export function templateOf(resume: Resume): Template {
  const m = resume.meta?.dokimasia;
  const docType: DocType = m?.docType === "cv" ? "cv" : "resume";
  const fits = (t: Template | null): t is Template => !!t && (t.for === docType || t.for === "both");
  const want = m?.template;
  const custom = want?.spec ? parseTemplate(want.spec) : null;
  if (fits(custom)) return custom;
  const preset = typeof want?.id === "string" && Object.hasOwn(PRESETS, want.id) ? PRESETS[want.id] : null;
  if (fits(preset)) return preset;
  return defaultTemplate(docType);
}

/** What goes in `meta.dokimasia.template`: presets by id and hash, custom ones with their spec too. */
export async function templateMeta(t: Template): Promise<TemplateRef> {
  const hash = await templateHash(t);
  return Object.hasOwn(PRESETS, t.id) && PRESETS[t.id] === t ? { id: t.id, hash } : { id: "custom", hash, spec: t };
}

/** Print order: the person's own order first, then the template's (a CV leads with education), then the rest. */
export function sectionOrder(resume: Resume): SectionKey[] {
  const stored = (resume.meta?.dokimasia?.sectionOrder ?? []).filter((k) => (SECTIONS as readonly string[]).includes(k));
  return [...new Set([...stored, ...(templateOf(resume).order ?? []), ...SECTIONS])];
}
