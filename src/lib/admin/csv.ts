/**
 * One CSV cell. A spreadsheet runs a cell that starts with =, +, - or @ as a formula, and anyone can sign up with an
 * address like =1+1@example.com, so such a cell gets an apostrophe in front.
 */
const cell = (text: string) => {
  const safe = runsAsFormula(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

export const runsAsFormula = (text: string): boolean => /^[=+\-@]/.test(text);

/** A CSV download with today's date in its name, never kept in a cache. */
export function csvResponse(name: string, rows: string[][]): Response {
  return new Response(rows.map((r) => `${r.map(cell).join(",")}\r\n`).join(""), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
