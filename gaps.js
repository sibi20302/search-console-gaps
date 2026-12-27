// Finds long searches that a site is shown for but rarely clicked on.
// Input: the Queries.csv from a Google Search Console export.
(() => {
  const DEFAULTS = { minWords: 8, minImpressions: 50, maxCtr: 0.02 };
  const FIX = { answer: "Add a direct answer", rank: "Ranks too low", unknown: "Check ranking" };

  // Search Console filter for N or more words, e.g. ^(\S+\s+){7,}\S+$ for 8.
  const longQueryRegex = (n) => `^(\\S+\\s+){${Math.max(1, n) - 1},}\\S+$`;

  function parseCsv(text) {
    const src = text.replace(/^\uFEFF/, "");
    const first = src.split(/\r?\n/, 1)[0];
    const delimiter = ["\t", ";", ","].find((d) => first.includes(d)) ?? ",";
    const rows = [];
    let row = [], field = "", quoted = false;
    const endRow = () => {
      row.push(field);
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
      field = "";
    };
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (quoted) {
        if (c !== '"') field += c;
        else if (src[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && !field) quoted = true;
      else if (c === delimiter) { row.push(field); field = ""; }
      else if (c === "\n") endRow();
      else if (c !== "\r") field += c;
    }
    endRow();
    return rows;
  }

  // Accepts 1,200 and 1.200 and 1 200.
  const count = (s = "") => {
    const digits = s.replace(/[\s,.']/g, "");
    return /^\d+$/.test(digits) ? Number(digits) : NaN;
  };
  const rank = (s = "") => parseFloat(s.replace(",", ".")) || null;

  function readExport(text) {
    if (text.startsWith("PK")) throw new Error("That is the zip file. Unzip it and choose Queries.csv.");
    const [header, ...body] = parseCsv(text);
    if (!header) throw new Error("The file is empty.");
    const names = header.map((h) => h.trim().toLowerCase());
    if (names.filter((n) => n.includes("clicks")).length > 1)
      throw new Error("This export compares two date ranges. Turn off Compare and export again.");
    if (["top pages", "page"].includes(names[0]))
      throw new Error("That is the Pages file. Choose Queries.csv instead.");
    let at = ["clicks", "impressions", "position"].map((n) => names.indexOf(n));
    // Other languages use the same column order with translated names.
    if (at[0] < 0 && at[1] < 0 && names.length === 5) at = [1, 2, 4];
    if (at[0] < 0 || at[1] < 0)
      throw new Error("No Clicks and Impressions columns found. Choose Queries.csv from the export.");
    const rows = body.map((cells) => {
      const clicks = count(cells[at[0]]);
      const impressions = count(cells[at[1]]);
      return {
        query: cells[0].trim().replace(/\s+/g, " "),
        clicks,
        impressions,
        ctr: impressions ? clicks / impressions : 0,
        position: at[2] < 0 ? null : rank(cells[at[2]]),
      };
    }).filter((r) => r.query && r.clicks >= 0 && r.impressions >= 0);
    if (!rows.length) throw new Error("No queries found in that file.");
    return rows;
  }

  function findGaps(rows, { minWords, minImpressions, maxCtr } = DEFAULTS) {
    const long = new RegExp(longQueryRegex(minWords));
    return rows
      .filter((r) => long.test(r.query) && r.impressions >= minImpressions && r.ctr <= maxCtr)
      // Below page one, few clicks are normal. A better answer will not help until rank improves.
      .map((r) => ({ ...r, fix: r.position === null ? "unknown" : r.position <= 10 ? "answer" : "rank" }))
      .sort((a, b) => b.impressions - a.impressions);
  }

  // Search text is untrusted, so a cell must not start a spreadsheet formula.
  function toCsv(gaps) {
    const cell = (v) => `"${String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
    return [
      ["Query", "Impressions", "Clicks", "CTR %", "Position", "Suggested fix"],
      ...gaps.map((g) => [g.query, g.impressions, g.clicks, (g.ctr * 100).toFixed(1), g.position ?? "", FIX[g.fix]]),
    ].map((r) => r.map(cell).join(",")).join("\r\n");
  }

  globalThis.Gaps = { DEFAULTS, FIX, longQueryRegex, readExport, findGaps, toCsv };
})();
