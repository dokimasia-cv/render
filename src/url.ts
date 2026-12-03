// A normalised http(s) URL, or undefined. Resume text is untrusted: a link in the PDF is http(s) or nothing.
// Text typed without a scheme ("dvh.sh/work") gets https.
export function webHref(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const t = raw.trim();
  if (!t || t.length > 2000) return undefined;
  // "host:8080/x" is a host and port, not a scheme.
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(t) ? t : `https://${t}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}
