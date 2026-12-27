import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "./gaps.js";
const { longQueryRegex, readExport, findGaps, toCsv } = globalThis.Gaps;
const sample = readFileSync(new URL("sample.csv", import.meta.url), "utf8");
const head = "Top queries,Clicks,Impressions,CTR,Position\n";

test("counts words", () => {
  const re = new RegExp(longQueryRegex(8));
  assert.ok(!re.test("one two three four five six seven"));
  assert.ok(re.test("one two three four five six seven eight"));
});

test("keeps long, often shown, rarely clicked searches, most seen first", () => {
  const gaps = findGaps(readExport(sample));
  assert.deepEqual(gaps.map((g) => [g.impressions, g.fix]), [[1930, "answer"], [1410, "rank"], [900, "answer"]]);
  assert.equal(gaps[2].query, 'what does "deep cleaning" mean, and do i really need it');
});

test("reads tabs, Windows line ends and translated headers", () => {
  const rows = readExport("\uFEFFSuchanfragen\tKlicks\tImpressionen\tCTR\tPosition\r\na b\t1\t1.200\t0,1%\t8,4\r\n");
  assert.deepEqual(rows, [{ query: "a b", clicks: 1, impressions: 1200, ctr: 1 / 1200, position: 8.4 }]);
});

test("explains the wrong file", () => {
  assert.throws(() => readExport("PK\u0003"), /Unzip/);
  assert.throws(() => readExport("Top pages,Clicks,Impressions,CTR,Position\nx,1,1,1,1"), /Pages file/);
  assert.throws(() => readExport("Top queries,Now Clicks,Before Clicks\nx,1,2"), /Compare/);
  assert.throws(() => readExport("Date,Value\nx,1"), /No Clicks/);
  assert.throws(() => readExport(head), /No queries/);
  assert.throws(() => readExport(""), /empty/);
});

test("the exported list cannot run spreadsheet formulas", () => {
  const csv = toCsv(findGaps(readExport(head + '"=HYPERLINK(""x"")",0,9,0%,3'), { minWords: 1, minImpressions: 0, maxCtr: 1 }));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
});
