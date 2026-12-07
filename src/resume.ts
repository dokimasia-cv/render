// JSON Resume (https://jsonresume.org/schema), the parts the renderer reads,
// plus Dokimasia's extension under meta.dokimasia.

export type DocType = "resume" | "cv";
export type Region =
  | "us"
  | "ca"
  | "uk"
  | "ie"
  | "dach"
  | "nl"
  | "nordics"
  | "fr"
  | "lt"
  | "baltics"
  | "pl"
  | "in"
  | "jp"
  | "au"
  | "sg";

export type Profile = { network?: string; username?: string; url?: string };

export type Basics = {
  name?: string;
  label?: string;
  image?: string;
  email?: string;
  phone?: string;
  url?: string;
  summary?: string;
  location?: { city?: string; region?: string; countryCode?: string; address?: string };
  profiles?: Profile[];
};

export type Work = {
  name?: string;
  position?: string;
  location?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
  /** Non-standard: client work nested under a consultancy or freelance role. */
  engagements?: Work[];
  /** Heading shown above `engagements`, e.g. "Select Client Engagements". */
  engagementsTitle?: string;
  /** Non-standard: highlights under small headings ("Architecture", "Infrastructure"). Printed after `highlights`. */
  groups?: HighlightGroup[];
};

export type HighlightGroup = { title?: string; highlights?: string[] };

export type Education = {
  institution?: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
  score?: string;
};

export type Skill = { name?: string; level?: string; keywords?: string[] };

export type Project = {
  name?: string;
  description?: string;
  url?: string;
  keywords?: string[];
  highlights?: string[];
  /** The person's roles on the project, e.g. ["Contributor"]. */
  roles?: string[];
  startDate?: string;
  endDate?: string;
};

export type Volunteer = {
  organization?: string;
  position?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
};

export type Award = { title?: string; date?: string; awarder?: string; summary?: string };
export type Certificate = { name?: string; issuer?: string; date?: string; url?: string };
export type Publication = { name?: string; publisher?: string; releaseDate?: string; url?: string; summary?: string };
export type Language = { language?: string; fluency?: string };
export type Interest = { name?: string; keywords?: string[] };

/** Sections the renderers can order. */
export const SECTIONS = ["work", "projects", "skills", "education", "volunteer", "awards", "certificates", "publications", "languages", "interests"] as const;
export type SectionKey = (typeof SECTIONS)[number];

export const REGIONS: readonly Region[] = ["us", "ca", "uk", "ie", "dach", "nl", "nordics", "fr", "lt", "baltics", "pl", "in", "jp", "au", "sg"];
export function isRegion(v: unknown): v is Region {
  return typeof v === "string" && (REGIONS as readonly string[]).includes(v);
}

export type TemplateRef = { id: string; hash: string; spec?: unknown };

export type Resume = {
  basics: Basics;
  work?: Work[];
  education?: Education[];
  skills?: Skill[];
  projects?: Project[];
  volunteer?: Volunteer[];
  awards?: Award[];
  certificates?: Certificate[];
  publications?: Publication[];
  languages?: Language[];
  interests?: Interest[];
  meta?: {
    dokimasia?: {
      docType?: DocType;
      region?: Region;
      /** Order the sections appear in. Missing sections follow the template's order. */
      sectionOrder?: SectionKey[];
      /** Headings to print instead of the default ones, e.g. { projects: "Open source" }. */
      sectionTitles?: Partial<Record<SectionKey, string>>;
      /** Keywords rendered bold wherever they appear in prose. */
      emphasis?: string[];
      /** The look the PDF uses. Custom templates carry their spec. */
      template?: TemplateRef;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
};

// Input limits: plain JSON, bounded, with no keys that reach Object.prototype.
const MAX_DEPTH = 12;
const MAX_ARRAY = 500;
const MAX_KEYS = 200;
const MAX_STRING = 20_000;
const BANNED = new Set(["__proto__", "constructor", "prototype"]);

function clamp(v: unknown, depth = 0): unknown {
  if (typeof v === "string") return v.length > MAX_STRING ? v.slice(0, MAX_STRING) : v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "boolean" || v === null) return v;
  if (typeof v !== "object" || depth >= MAX_DEPTH) return undefined;
  if (Array.isArray(v)) return v.slice(0, MAX_ARRAY).map((x) => clamp(x, depth + 1)).filter((x) => x !== undefined);
  const out: Record<string, unknown> = {};
  let n = 0;
  for (const k of Object.keys(v)) {
    if (BANNED.has(k) || n++ >= MAX_KEYS) continue;
    const c = clamp((v as Record<string, unknown>)[k], depth + 1);
    if (c !== undefined) out[k] = c;
  }
  return out;
}

type Spec = "s" | [Spec] | { [key: string]: Spec };
const S = "s";
const ROLE = { name: S, position: S, location: S, url: S, startDate: S, endDate: S, summary: S, highlights: [S], engagementsTitle: S, groups: [{ title: S, highlights: [S] }] } satisfies Record<string, Spec>;
// Every field the renderer reads, with the type it expects.
const RESUME: Spec = {
  basics: { name: S, label: S, image: S, email: S, phone: S, url: S, summary: S, location: { city: S, region: S, countryCode: S, address: S }, profiles: [{ network: S, username: S, url: S }] },
  work: [{ ...ROLE, engagements: [{ ...ROLE }] }],
  education: [{ institution: S, area: S, studyType: S, startDate: S, endDate: S, score: S }],
  skills: [{ name: S, level: S, keywords: [S] }],
  projects: [{ name: S, description: S, url: S, keywords: [S], highlights: [S], roles: [S], startDate: S, endDate: S }],
  volunteer: [{ organization: S, position: S, url: S, startDate: S, endDate: S, summary: S, highlights: [S] }],
  awards: [{ title: S, date: S, awarder: S, summary: S }],
  certificates: [{ name: S, issuer: S, date: S, url: S }],
  publications: [{ name: S, publisher: S, releaseDate: S, url: S, summary: S }],
  languages: [{ language: S, fluency: S }],
  interests: [{ name: S, keywords: [S] }],
  meta: { dokimasia: { docType: S, region: S, sectionOrder: [S], sectionTitles: Object.fromEntries(SECTIONS.map((k) => [k, S])), emphasis: [S], template: { id: S, hash: S } } },
};

// Forces each known field into the type the renderer expects and drops what doesn't fit.
// Unknown fields are kept as they are, so a resume round-trips.
function fit(v: unknown, spec: Spec): unknown {
  if (spec === "s") return typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;
  if (Array.isArray(spec)) return Array.isArray(v) ? v.map((x) => fit(x, spec[0])).filter((x) => x !== undefined) : undefined;
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: Record<string, unknown> = { ...v };
  for (const k of Object.keys(spec)) {
    if (!(k in out)) continue;
    const f = fit(out[k], spec[k]);
    if (f === undefined) delete out[k];
    else out[k] = f;
  }
  return out;
}

/** A resume from untrusted input (a file, an API body), safe to render, or null when it isn't a JSON Resume object. */
export function parseResume(raw: unknown): Resume | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const basics = (raw as { basics?: unknown }).basics;
  if (basics !== undefined && (!basics || typeof basics !== "object" || Array.isArray(basics))) return null;
  const r = fit(clamp(raw), RESUME) as Resume;
  r.basics ??= {};
  return r;
}
