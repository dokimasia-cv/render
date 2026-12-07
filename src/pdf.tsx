import { createContext, useContext } from "react";
import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { webHref } from "./url.js";
import { isRegion, type DocType, type Region, type Resume, type SectionKey, type Work } from "./resume.js";
import { emphasisTerms, emphasize } from "./emphasis.js";
import { ENGLISH_DATES, showDate, showRange, type DateWords } from "./dates.js";
import { BULLETS, FONTS, pageSize, PRESETS, sectionOrder, templateOf, type Template } from "./template.js";
import { registerGeist } from "./fonts.js";

// Lines break between words only. Hyphenated breaks ("busi-ness") and splits at a word's own
// hyphen ("low-|level") come out of text extraction as two words, which ATS keyword matching misses.
Font.registerHyphenationCallback((word) => [word]);

// One renderer for every template. Single column, no tables, images or columns,
// so ATS read it in order. The classic preset is the original dvh.sh layout.
function styles(t: Template) {
  const body = FONTS[t.font.body];
  const head = FONTS[t.font.heading];
  const z = t.font.size;
  const tight = t.density === "compact";
  const gap = (n: number) => (tight ? n * 0.7 : n);
  const headColor = t.headings.color === "accent" ? t.accent : "#111111";
  // Embedded fonts carry real weights and an italic; the standard ones only regular and bold.
  const embedded = t.font.body === "geist" || t.font.heading === "geist";
  if (embedded) registerGeist();
  const rich = t.font.body === "geist";
  const weight = (w: number) => (rich ? { fontFamily: "Geist", fontWeight: w } : { fontFamily: w >= 600 ? body.bold : body.regular });
  const muted = t.colors?.muted ?? "#555555";
  const card = t.header === "card";
  const align: "left" | "center" = t.header === "center" ? "center" : "left";
  const spaced = t.headings.style === "spaced";
  return StyleSheet.create({
    page: {
      paddingVertical: t.page.y,
      paddingHorizontal: t.page.x,
      fontFamily: body.regular,
      fontSize: z,
      lineHeight: tight ? 1.2 : rich ? 1.3 : 1.32,
      color: rich ? "#16181d" : "#111111",
      // Ligatures (fi, fl, tt) break copy-paste and ATS parsing.
      ...(rich ? { fontFeatureSettings: { liga: false, clig: false, calt: false } } : {}),
    },
    card: card ? { backgroundColor: t.colors?.tint ?? "#eef0f6", borderRadius: 18, paddingVertical: 13, paddingHorizontal: 22, marginBottom: gap(8) } : {},
    name: {
      fontSize: t.nameSize === "large" ? (card ? z + 17 : z + 9) : z + 5,
      ...(head === FONTS.geist ? { fontFamily: "Geist", fontWeight: 900, letterSpacing: card ? -0.6 : 0, lineHeight: 1.1 } : { fontFamily: head.bold }),
      textAlign: align,
      marginBottom: card ? 0 : 3,
      color: t.colors?.name ?? headColor,
    },
    headline: card ? { marginTop: 4, fontSize: z + 2.5, color: muted } : { textAlign: align, color: "#333333", marginBottom: 3 },
    headlineAccent: { color: t.accent, ...weight(500) },
    contact: card ? { marginTop: 6 } : { textAlign: align, marginBottom: gap(8) },
    contactLink: card ? { color: t.accent, textDecoration: "none", ...weight(600) } : { color: t.accent, textDecoration: "none" },
    summary: card ? { marginHorizontal: 4, marginBottom: 2, fontSize: z + 0.5, color: muted } : { marginBottom: 4 },
    link: { color: t.accent, textDecoration: "none" },
    muted: { color: muted },
    section: {
      fontSize: z + 1,
      fontFamily: head.bold,
      ...(head === FONTS.geist ? { fontFamily: "Geist", fontWeight: 700 } : {}),
      color: headColor,
      marginTop: spaced ? gap(10) : gap(6),
      marginBottom: spaced ? gap(5) : gap(4),
      ...(t.headings.style === "caps" || spaced ? { textTransform: "uppercase" as const, letterSpacing: spaced ? 2 : 0.8 } : {}),
      ...(t.headings.style === "rule" ? { borderBottom: "1px solid #bbbbbb", paddingBottom: 2 } : {}),
      ...(spaced ? { borderBottom: "0.75px solid #e2e4ef", paddingBottom: 3 } : {}),
    },
    entry: { marginBottom: gap(6) },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 },
    title: { fontSize: z + 1, fontFamily: body.bold },
    org: { fontSize: z + 3, ...weight(700) },
    position: { fontSize: z + 1.5, color: t.accent },
    date: { color: muted, ...weight(500) },
    entrySummary: { marginTop: 1, color: muted, ...(rich ? { fontStyle: "italic" as const } : {}) },
    group: { marginTop: 5, marginBottom: 1, fontSize: z - 1.5, letterSpacing: 0.6, color: t.colors?.group ?? t.accent, ...weight(700) },
    bullet: t.bullet === "disc" && rich ? { flexDirection: "row", marginTop: 1.5 } : { flexDirection: "row", marginLeft: 8 },
    dot: t.bullet === "disc" && rich ? { width: 9, fontSize: z - 2, paddingTop: 1.2 } : { marginRight: 4 },
    bold: { fontFamily: body.bold },
    em: t.emphasis === "accent" ? { color: t.accent, ...weight(500) } : { fontFamily: body.bold },
    semi: weight(600),
    accent: { color: t.accent },
    small: { fontSize: z - 1, color: muted },
    skillRow: { flexDirection: "row", marginBottom: 2.5 },
    skillLabel: { width: z * 7.3, paddingTop: 2, ...weight(600) },
    chips: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
    chip: { borderRadius: 8, paddingVertical: 1, paddingHorizontal: 6, marginRight: 3, marginBottom: 2, fontSize: z - 0.5, backgroundColor: t.colors?.chip ?? "#eeeeee" },
  });
}
type Styles = ReturnType<typeof styles>;
const S = createContext<Styles>(styles(PRESETS.classic));
// Template choices that change markup rather than style.
const T = createContext<Template>(PRESETS.classic);
// Month names and the open-end word, in the resume's language.
const D = createContext<DateWords>(ENGLISH_DATES);

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+$/;

// Resume text is untrusted: a link in the exported PDF is http(s) or nothing.
function Url({ url }: { url: string }) {
  const s = useContext(S);
  const to = webHref(url);
  return to ? <Link style={s.link} src={to}>{bare(url)}</Link> : <Text style={s.muted}>{bare(url)}</Text>;
}

function bare(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

// "**x**" in resume text renders bold.
function Rich({ text, terms }: { text: string; terms: string[] }) {
  const s = useContext(S);
  return <>{emphasize(text, terms).map((p, i) => (p.bold ? <Text key={i} style={s.em}>{p.text}</Text> : p.text))}</>;
}

function Bullets({ items, terms }: { items?: string[]; terms: string[] }) {
  const s = useContext(S);
  const t = useContext(T);
  // "●" is not in the standard fonts' encoding.
  const mark = t.bullet === "disc" && t.font.body !== "geist" ? BULLETS.dot : BULLETS[t.bullet ?? "dot"];
  return (
    <>
      {(items ?? []).map((h, i) => (
        <View key={i} style={s.bullet} wrap={false}>
          <Text style={s.dot}>{mark}</Text>
          <Text style={{ flex: 1 }}><Rich text={h} terms={terms} /></Text>
        </View>
      ))}
    </>
  );
}

// One line of text per item: "Title, detail" on the left and a date on the right when there is one.
function Row({ title, detail, date, url }: { title?: string; detail?: string; date?: string; url?: string }) {
  const s = useContext(S);
  return (
    <View style={s.row}>
      <Text>
        {title && <Text style={s.bold}>{title}</Text>}
        {detail && `${title ? ", " : ""}${detail}`}
        {url && <Text>{"  "}<Url url={url} /></Text>}
      </Text>
      {date && <Text style={s.muted}>{date}</Text>}
    </View>
  );
}

// An entry's title line. Dates sit on the right, or under the title when the template says so.
// With `titles: "org-first"` the org is bold and the position follows in the accent colour.
function Head({ title, date, org, position }: { title: string; date: string; org?: string; position?: string }) {
  const s = useContext(S);
  const t = useContext(T);
  if (t.titles === "org-first" && (org || position)) {
    const line = (
      <Text>
        {org && <Text style={s.org}>{org}</Text>}
        {position && <Text style={s.position}>{org ? " " : ""}{position}</Text>}
      </Text>
    );
    if (t.dates === "below") return <View>{line}{date && <Text style={s.small}>{date}</Text>}</View>;
    return <View style={s.row}>{line}{date && <Text style={s.date}>{date}</Text>}</View>;
  }
  if (t.dates === "below")
    return (
      <View>
        <Text style={s.title}>{title}</Text>
        {date && <Text style={s.small}>{date}</Text>}
      </View>
    );
  return (
    <View style={s.row}>
      <Text style={s.title}>{title}</Text>
      <Text style={s.muted}>{date}</Text>
    </View>
  );
}

// The one-line summary under an entry title: plain, or muted (italic in an embedded font) with org-first titles.
function Summary({ text, terms }: { text?: string; terms: string[] }) {
  const s = useContext(S);
  if (!text) return null;
  return <Text style={useContext(T).titles === "org-first" ? s.entrySummary : undefined}><Rich text={text} terms={terms} /></Text>;
}

function Groups({ groups, terms }: { groups?: Work["groups"]; terms: string[] }) {
  const s = useContext(S);
  return (
    <>
      {(groups ?? []).map((g, i) => (
        <View key={i}>
          {g.title && <Text style={s.group} minPresenceAhead={24}>{g.title.toUpperCase()}</Text>}
          <Bullets items={g.highlights} terms={terms} />
        </View>
      ))}
    </>
  );
}

const DEFAULT_TITLES: Record<SectionKey, string> = {
  work: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  volunteer: "Volunteering",
  awards: "Awards",
  certificates: "Certifications",
  publications: "Publications",
  languages: "Languages",
  interests: "Interests",
};

function Heading({ name, resume }: { name: SectionKey; resume: Resume }) {
  const s = useContext(S);
  const own = resume.meta?.dokimasia?.sectionTitles?.[name]?.trim().slice(0, 60);
  return <Text style={s.section} minPresenceAhead={40}>{own || DEFAULT_TITLES[name]}</Text>;
}

function Section({ name, resume, terms }: { name: SectionKey; resume: Resume; terms: string[] }) {
  const d = useContext(D);
  const s = useContext(S);
  const t = useContext(T);
  const inline = t.skills === "inline";
  const orgFirst = t.titles === "org-first";
  switch (name) {
    case "work":
      if (!resume.work?.length) return null;
      return (
        <>
          <Heading name="work" resume={resume} />
          {resume.work.map((w, i) => (
            <View key={i} style={s.entry} wrap={!!w.engagements?.length || !!w.groups?.length}>
              <Head title={[w.position, w.name].filter(Boolean).join(" | ")} org={w.name} position={w.position} date={showRange(w.startDate, w.endDate, d)} />
              <Summary text={w.summary} terms={terms} />
              <Bullets items={w.highlights} terms={terms} />
              <Groups groups={w.groups} terms={terms} />
              {w.url && <Url url={w.url} />}
              {!!w.engagements?.length && (
                <View style={{ marginLeft: 12, marginTop: 3 }}>
                  {w.engagementsTitle && <Text style={s.bold}>{w.engagementsTitle}</Text>}
                  {w.engagements.map((e, j) => (
                    <View key={j} style={{ marginTop: 3 }} wrap={false}>
                      <Head title={[e.position, e.name].filter(Boolean).join(" | ")} org={e.name} position={e.position} date={showRange(e.startDate, e.endDate, d)} />
                      <Summary text={e.summary} terms={terms} />
                      <Bullets items={e.highlights} terms={terms} />
                      <Groups groups={e.groups} terms={terms} />
                      {e.url && <Url url={e.url} />}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </>
      );
    case "projects":
      if (!resume.projects?.length) return null;
      return (
        <>
          <Heading name="projects" resume={resume} />
          {resume.projects.map((p, i) => (
            orgFirst ? (
              <View key={i} style={s.entry} wrap={false}>
                <Head title={p.name ?? ""} org={p.name} position={p.roles?.join(", ")} date={showRange(p.startDate, p.endDate, d)} />
                <Summary text={p.description} terms={terms} />
                {!!p.keywords?.length && <Text style={s.small}>{p.keywords.join(", ")}</Text>}
                <Bullets items={p.highlights} terms={terms} />
                {p.url && <Url url={p.url} />}
              </View>
            ) : (
            <View key={i} style={s.entry} wrap={false}>
              <View style={s.row}>
                <Text style={s.title}>{p.name}</Text>
                {p.url && <Url url={p.url} />}
              </View>
              {!!p.keywords?.length && <Text style={s.small}>{p.keywords.join(", ")}</Text>}
              {p.description && <Text><Rich text={p.description} terms={terms} /></Text>}
              <Bullets items={p.highlights} terms={terms} />
            </View>
            )
          ))}
        </>
      );
    case "skills":
      if (!resume.skills?.length) return null;
      return (
        <>
          <Heading name="skills" resume={resume} />
          {t.skills === "chips" ? (
            resume.skills.map((sk, i) => (
              <View key={i} style={s.skillRow} wrap={false}>
                {sk.name && <Text style={s.skillLabel}>{sk.name}</Text>}
                <View style={s.chips}>
                  {(sk.keywords ?? []).map((k, j) => (
                    <Text key={j} style={s.chip}>{k}</Text>
                  ))}
                </View>
              </View>
            ))
          ) : inline ? (
            <Text>{resume.skills.flatMap((sk) => (sk.keywords?.length ? sk.keywords : sk.name ? [sk.name] : [])).join(", ")}</Text>
          ) : (
            resume.skills.map((sk, i) => (
              <Text key={i} style={{ marginBottom: 1.5 }}>
                {sk.name && <Text style={s.bold}>{sk.name}{sk.keywords?.length ? ": " : ""}</Text>}
                {(sk.keywords ?? []).join(", ")}
              </Text>
            ))
          )}
        </>
      );
    case "education":
      if (!resume.education?.length) return null;
      return (
        <>
          <Heading name="education" resume={resume} />
          {resume.education.map((e, i) => orgFirst ? (
            <View key={i} style={{ ...s.row, marginBottom: 3 }} wrap={false}>
              <Text>
                <Text style={s.semi}>{e.institution}</Text>
                {(e.studyType || e.area) && <Text style={s.accent}> {[e.studyType, e.area].filter(Boolean).join(" ")}</Text>}
                {e.score && <Text style={s.muted}>{`, ${/[a-z%/:]/i.test(e.score) ? e.score : `GPA ${e.score}`}`}</Text>}
              </Text>
              <Text style={s.date}>{showRange(e.startDate, e.endDate, d)}</Text>
            </View>
          ) : (
            <View key={i} style={s.row}>
              <Text>
                {e.institution}
                {(e.studyType || e.area) && <Text style={s.bold}>, {[e.studyType, e.area].filter(Boolean).join(", ")}</Text>}
                {e.score && `, ${/[a-z%/:]/i.test(e.score) ? e.score : `GPA ${e.score}`}`}
              </Text>
              <Text style={s.muted}>{showRange(e.startDate, e.endDate, d)}</Text>
            </View>
          ))}
        </>
      );
    case "volunteer":
      if (!resume.volunteer?.length) return null;
      return (
        <>
          <Heading name="volunteer" resume={resume} />
          {resume.volunteer.map((v, i) => (
            <View key={i} style={s.entry} wrap={false}>
              <Head title={[v.position, v.organization].filter(Boolean).join(" | ")} date={showRange(v.startDate, v.endDate, d)} />
              {v.summary && <Text><Rich text={v.summary} terms={terms} /></Text>}
              <Bullets items={v.highlights} terms={terms} />
              {v.url && <Url url={v.url} />}
            </View>
          ))}
        </>
      );
    case "awards":
      if (!resume.awards?.length) return null;
      return (
        <>
          <Heading name="awards" resume={resume} />
          {resume.awards.map((a, i) => (
            <View key={i} style={{ marginBottom: 1.5 }}>
              <Row title={a.title} detail={a.awarder} date={showDate(a.date, d)} />
              {a.summary && <Text><Rich text={a.summary} terms={terms} /></Text>}
            </View>
          ))}
        </>
      );
    case "certificates":
      if (!resume.certificates?.length) return null;
      return (
        <>
          <Heading name="certificates" resume={resume} />
          {resume.certificates.map((c, i) => (
            <Row key={i} title={c.name} detail={c.issuer} date={showDate(c.date, d)} url={c.url} />
          ))}
        </>
      );
    case "publications":
      if (!resume.publications?.length) return null;
      return (
        <>
          <Heading name="publications" resume={resume} />
          {resume.publications.map((p, i) => (
            <View key={i} style={{ marginBottom: 1.5 }}>
              <Row title={p.name} detail={p.publisher} date={showDate(p.releaseDate, d)} url={p.url} />
              {p.summary && <Text><Rich text={p.summary} terms={terms} /></Text>}
            </View>
          ))}
        </>
      );
    case "languages":
      if (!resume.languages?.length) return null;
      return (
        <>
          <Heading name="languages" resume={resume} />
          <Text>{resume.languages.filter((l) => l.language).map((l) => `${l.language}${l.fluency ? ` (${l.fluency})` : ""}`).join(", ")}</Text>
        </>
      );
    case "interests":
      if (!resume.interests?.length) return null;
      return (
        <>
          <Heading name="interests" resume={resume} />
          <Text>{resume.interests.filter((n) => n.name || n.keywords?.length).map((n) => [n.name, n.keywords?.length ? (n.name ? `(${n.keywords.join(", ")})` : n.keywords.join(", ")) : ""].filter(Boolean).join(" ")).join(", ")}</Text>
        </>
      );
  }
}

// `dates` sets the month names and the word for an open end; English when left out.
type Props = { resume: Resume; template?: Template; region?: Region; docType?: DocType; dates?: DateWords };

// Name, headline and contact line: the same on a resume and its cover letter.
function Header({ basics: b }: { basics: Resume["basics"] }) {
  const s = useContext(S);
  const card = useContext(T).header === "card";
  const links = [b.url, ...(b.profiles ?? []).map((p) => p.url)].filter((u): u is string => !!u);
  // Plain " | " separators so parsers split contact details cleanly.
  const contacts: { text: string; href?: string }[] = [
    ...(b.email ? [{ text: b.email, href: EMAIL.test(b.email) ? `mailto:${b.email}` : undefined }] : []),
    ...(b.phone ? [{ text: b.phone }] : []),
    ...links.map((u) => ({ text: bare(u), href: webHref(u) })),
    ...(b.location?.address || b.location?.city ? [{ text: (b.location.address ?? b.location.city)! }] : []),
  ];
  if (card) {
    const where = b.location?.city ?? b.location?.region ?? b.location?.address;
    const links = contacts.filter((c) => c.text !== (b.location?.address ?? b.location?.city));
    return (
      <View style={s.card}>
        {b.name && <Text style={s.name}>{b.name}</Text>}
        {(b.label || where) && (
          <Text style={s.headline}>
            {b.label && <Text style={s.headlineAccent}>{b.label}</Text>}
            {b.label && where ? " · " : ""}
            {where}
          </Text>
        )}
        <Text style={s.contact}>
          {links.map((c, i) => (
            <Text key={i}>
              {i > 0 && <Text style={s.muted}>{"\u00a0•\u00a0"}</Text>}
              {c.href ? <Link style={s.contactLink} src={c.href}>{c.text}</Link> : <Text style={s.muted}>{c.text}</Text>}
            </Text>
          ))}
        </Text>
      </View>
    );
  }
  return (
    <>
      {b.name && <Text style={s.name}>{b.name}</Text>}
      {b.label && <Text style={s.headline}>{b.label}</Text>}
      <Text style={s.contact}>
        {contacts.map((c, i) => (
          <Text key={i}>
            {i > 0 && <Text style={s.muted}>{"  |  "}</Text>}
            {c.href ? <Link style={s.link} src={c.href}>{c.text}</Link> : <Text style={s.muted}>{c.text}</Text>}
          </Text>
        ))}
      </Text>
    </>
  );
}

// Template, region and document type default to what the resume's meta says.
export function ResumePdf({ resume, template = templateOf(resume), region, docType, dates = ENGLISH_DATES }: Props) {
  const m = resume.meta?.dokimasia;
  region ??= isRegion(m?.region) ? m.region : undefined;
  docType ??= m?.docType === "cv" ? "cv" : "resume";
  const s = styles(template);
  const kind = docType === "cv" ? "CV" : "resume";
  const terms = emphasisTerms(resume);
  return (
    <S.Provider value={s}>
    <T.Provider value={template}>
    <D.Provider value={dates}>
    <Document title={resume.basics.name ? `${resume.basics.name} ${kind}` : kind[0].toUpperCase() + kind.slice(1)} author={resume.basics.name} producer="Dokimasia" creator="Dokimasia">
      <Page size={pageSize(template, region)} style={s.page}>
        <Header basics={resume.basics} />
        {resume.basics.summary && <Text style={s.summary}><Rich text={resume.basics.summary} terms={terms} /></Text>}

        {sectionOrder(resume).map((key) => (
          <Section key={key} name={key} resume={resume} terms={terms} />
        ))}
      </Page>
    </Document>
    </D.Provider>
    </T.Provider>
    </S.Provider>
  );
}

type LetterProps = { resume: Resume; body: string; date?: string; template?: Template; region?: Region };

// A cover letter with the resume's header and look. `body` is plain text; a blank
// line starts a new paragraph. `date` is printed as given, above the body.
export function LetterPdf({ resume, body, date, template = templateOf(resume), region }: LetterProps) {
  const m = resume.meta?.dokimasia;
  region ??= isRegion(m?.region) ? m.region : undefined;
  const s = styles(template);
  const name = resume.basics.name;
  const paras = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <S.Provider value={s}>
    <T.Provider value={template}>
    <Document title={name ? `${name} cover letter` : "Cover letter"} author={name} producer="Dokimasia" creator="Dokimasia">
      <Page size={pageSize(template, region)} style={s.page}>
        <Header basics={resume.basics} />
        {date && <Text style={{ ...s.muted, marginBottom: 10 }}>{date}</Text>}
        {paras.map((p, i) => (
          <Text key={i} style={{ marginBottom: 8 }}>{p}</Text>
        ))}
      </Page>
    </Document>
    </T.Provider>
    </S.Provider>
  );
}
