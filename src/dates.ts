/** Words for writing dates: 12 short month names, January first, and the word for an open end. */
export type DateWords = { months: string[]; present: string };

export const ENGLISH_DATES: DateWords = {
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  present: "Present",
};

// "2025-04" -> "Apr 2025", "2024" -> "2024".
export function showDate(iso?: string, words: DateWords = ENGLISH_DATES): string {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  return m ? `${words.months[Number(m) - 1] ?? m} ${y}` : y;
}

export function showRange(start?: string, end?: string, words: DateWords = ENGLISH_DATES): string {
  if (!start && !end) return "";
  // One date when a span starts and ends together ("2026", not "2026 - 2026").
  if (start && start === end) return showDate(start, words);
  return `${showDate(start, words)} - ${end ? showDate(end, words) : words.present}`;
}
