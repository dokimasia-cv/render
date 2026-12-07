import { expect, test } from "bun:test";
import type { Resume } from "./resume.js";
import { parseTemplate, PRESETS, presetsFor, sectionOrder, templateHash, templateMeta, templateOf } from "./template.js";

test("every preset passes its own validation", () => {
  for (const t of Object.values(PRESETS)) expect(parseTemplate(t)).toEqual(t);
});

test("the hash ignores key order and changes with any field", async () => {
  const t = PRESETS.classic;
  const shuffled = Object.fromEntries(Object.entries(t).reverse());
  expect(await templateHash(shuffled as typeof t)).toBe(await templateHash(t));
  expect(await templateHash({ ...t, accent: "#000000" })).not.toBe(await templateHash(t));
});

test("parseTemplate refuses bad values", () => {
  const t = PRESETS.classic;
  for (const bad of [
    { ...t, accent: "red" },
    { ...t, font: { ...t.font, body: "comic-sans" } },
    { ...t, font: { ...t.font, size: 40 } },
    { ...t, page: { ...t.page, x: -5 } },
    { ...t, order: ["work", "work"] },
    { ...t, order: ["__proto__"] },
    { ...t, id: "<script>" },
    { ...t, dates: "left" },
    { ...t, bullet: "star" },
    { ...t, nameSize: 30 },
    { ...t, skills: "grid" },
    { ...t, header: "banner" },
    { ...t, emphasis: "italic" },
    { ...t, titles: "org-last" },
    { ...t, colors: { tint: "blue" } },
    { ...t, colors: { glow: "#ffffff" } },
    { ...t, colors: ["#ffffff"] },
  ])
    expect(parseTemplate(bad)).toBeNull();
});

test("resumes and CVs never share a template", () => {
  const resumeIds = presetsFor("resume").map((t) => t.id);
  const cvIds = presetsFor("cv").map((t) => t.id);
  expect(resumeIds.filter((id) => cvIds.includes(id))).toEqual([]);
  const cv = { basics: {}, meta: { dokimasia: { docType: "cv", template: { id: "modern", hash: "x" } } } } as Resume;
  expect(templateOf(cv).for).toBe("cv");
  const resume = { basics: {}, meta: { dokimasia: { template: { id: "academic", hash: "x" } } } } as Resume;
  expect(templateOf(resume).id).toBe("classic");
});

test("a custom spec is used when valid and a bad one falls back", async () => {
  const mine = { ...PRESETS.serif, id: "mine", name: "Mine", accent: "#ff0000" };
  const ref = await templateMeta(mine);
  expect(ref.id).toBe("custom");
  expect(templateOf({ basics: {}, meta: { dokimasia: { template: ref } } } as Resume).accent).toBe("#ff0000");
  expect(templateOf({ basics: {}, meta: { dokimasia: { template: { id: "custom", hash: "x", spec: { ...mine, accent: "nope" } } } } } as Resume).id).toBe("classic");
});

test("the academic CV leads with education unless the person set an order", () => {
  const cv = { basics: {}, meta: { dokimasia: { docType: "cv", template: { id: "academic", hash: "x" } } } } as Resume;
  expect(sectionOrder(cv)[0]).toBe("education");
  cv.meta!.dokimasia!.sectionOrder = ["work"];
  expect(sectionOrder(cv)[0]).toBe("work");
});

test("a template without the new fields hashes as before", async () => {
  const card = parseTemplate(PRESETS.card)!;
  expect(card.colors?.tint).toBe("#dde0fd");
  const { emphasis, titles, colors, ...rest } = card;
  expect(Object.keys(parseTemplate({ ...rest })!)).not.toContain("colors");
});
