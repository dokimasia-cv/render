import { Font } from "@react-pdf/renderer";

// Embedded fonts ship as files in the package (fonts/, each with its licence).
// They are registered the first time a template asks for them, so templates on
// the standard fonts never load a byte.

const WEIGHTS = [
  { file: "Geist-Regular.ttf", fontWeight: 400 },
  { file: "Geist-Italic.ttf", fontWeight: 400, fontStyle: "italic" },
  { file: "Geist-Medium.ttf", fontWeight: 500 },
  { file: "Geist-SemiBold.ttf", fontWeight: 600 },
  { file: "Geist-Bold.ttf", fontWeight: 700 },
  { file: "Geist-Black.ttf", fontWeight: 900 },
] as const;

// A file path on a server, a URL in a browser (bundlers resolve `new URL(…, import.meta.url)`).
function source(file: string): string {
  const url = new URL(`../fonts/${file}`, import.meta.url);
  return url.protocol === "file:" ? decodeURIComponent(url.pathname.replace(/^\/([A-Za-z]:)/, "$1")) : url.href;
}

let geist = false;

/** Registers Geist (SIL OFL 1.1) once: family "Geist" with every weight, and "Geist-Bold" for the bold slot. */
export function registerGeist(): void {
  if (geist) return;
  geist = true;
  Font.register({ family: "Geist", fonts: WEIGHTS.map(({ file, ...w }) => ({ src: source(file), ...w })) });
  Font.register({ family: "Geist-Bold", src: source("Geist-Bold.ttf") });
}
