import { expect, test } from "bun:test";
import { renderLetterPdf, renderPdf } from "./render.js";
import { parseResume } from "./resume.js";
import { PRESETS } from "./template.js";

// Made-up person: no real resume text in this repo.
const SAMPLE = {
  basics: { name: "Test Person", label: "Software Engineer", email: "test@example.com", url: "example.com", summary: "Builds **web** apps." },
  work: [{ name: "Acme", position: "Engineer", startDate: "2022-01", highlights: ["Cut build time 40% by caching dependencies"] }],
  education: [{ institution: "Example University", studyType: "BSc", area: "Mathematics", endDate: "2021" }],
  skills: [{ name: "Languages", keywords: ["TypeScript", "Go"] }],
  publications: [{ name: "A paper", publisher: "A journal", releaseDate: "2023-05" }],
  meta: { dokimasia: { emphasis: ["TypeScript"] } },
};

test("every preset renders a PDF", async () => {
  for (const t of Object.values(PRESETS)) {
    const resume = parseResume({ ...SAMPLE, meta: { dokimasia: { ...SAMPLE.meta.dokimasia, docType: t.for === "cv" ? "cv" : "resume" } } })!;
    const bytes = await renderPdf(resume, t);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  }
});

test("an unknown preset id is refused", async () => {
  await expect(renderPdf(parseResume(SAMPLE)!, "nope")).rejects.toThrow("unknown template");
});

test("parseResume coerces wrong types instead of letting the renderer crash", async () => {
  const r = parseResume({ basics: { name: 5 }, work: "not a list", skills: [{ keywords: "x" }, 3], volunteer: [{ highlights: [1, "ok", {}] }] })!;
  expect(r.basics.name).toBe("5");
  expect(r.work).toBeUndefined();
  expect(r.skills).toEqual([{}]);
  expect(r.volunteer).toEqual([{ highlights: ["1", "ok"] }]);
  expect((await renderPdf(r)).length).toBeGreaterThan(500);
});

test("parseResume refuses what isn't a resume and drops prototype keys", () => {
  expect(parseResume(null)).toBeNull();
  expect(parseResume([1])).toBeNull();
  expect(parseResume({ basics: "x" })).toBeNull();
  const r = parseResume(JSON.parse('{"basics":{},"__proto__":{"polluted":1}}'))!;
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  expect(Object.keys(r)).toEqual(["basics"]);
});

test("a cover letter renders with the resume's header", async () => {
  const bytes = await renderLetterPdf(parseResume(SAMPLE)!, "Hello Acme team,\n\nI build things.\n\nThanks,\nTest Person", { date: "December 5, 2026" });
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
});

test("a single-date span prints once and keywords skip hyphenated words", async () => {
  const { showRange } = await import("./dates.js");
  const { emphasize } = await import("./emphasis.js");
  expect(showRange("2026", "2026")).toBe("2026");
  expect(emphasize("Co-designed and designed", ["designed"]).filter((p) => p.bold).length).toBe(1);
});
