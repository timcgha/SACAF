import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const app = await createServer({
  configFile: false,
  cacheDir: "node_modules/.vite-report-tests",
  server: { middlewareMode: true, ws: false },
  appType: "custom",
  logLevel: "error",
});

try {
  const { reportSummary, PRIORITIES_HEADING } = await app.ssrLoadModule("/src/lib/reportSummary.ts");
  const { Report } = await app.ssrLoadModule("/src/components/Report.tsx");
  const { buildSacafReport } = await app.ssrLoadModule("/src/lib/pdfReport.ts");

  for (const version of ["0.6", "0.6.1", "0.7"]) {
    const data = JSON.parse(readFileSync(`src/data/sacaf-${version}.json`, "utf8"));
    function answersWith(score, overrides = {}) {
      return Object.fromEntries(data.questions.map(({ id }) => [
        id, { score: Object.hasOwn(overrides, id) ? overrides[id] : score, notes: "PRIVATE-NOTE" },
      ]));
    }

    function checkOutputs(answers, expectedIds) {
      const summary = reportSummary(data, answers);
      assert.deepEqual(summary.priorities.map((item) => item.id), expectedIds);
      const html = renderToStaticMarkup(createElement(Report, { data, answers }));
      const webSummary = html.slice(0, html.indexOf("Peer benchmarks")).replaceAll("&#x27;", "'");
      // Each wrapped line is a separate text run in this jsPDF layout.
      const firstPage = buildSacafReport(data, answers).internal.pages[1].join("\n")
        .split("\n").filter((line) => line.startsWith("(") && line.endsWith(") Tj"))
        .map((line) => line.slice(1, -4).replace(/\\([()\\])/g, "$1")).join(" ");
      assert.ok(firstPage.includes("Coverage:"));
      const pdfSummary = firstPage.slice(0, firstPage.indexOf("Coverage:"));
      for (const output of [webSummary, pdfSummary]) {
        assert.ok(output.includes(PRIORITIES_HEADING));
        assert.ok(!output.includes("PRIVATE-NOTE"));
        let previous = -1;
        for (const { title, reason } of summary.priorities) {
          const position = output.indexOf(title);
          assert.ok(position > previous, `Missing or misordered priority: ${title}`);
          assert.ok(output.includes(reason), `Missing priority reason: ${reason}`);
          previous = position;
        }
        if (!expectedIds.length) assert.ok(output.includes(summary.emptyMessage));
      }
      for (const id of expectedIds) {
        assert.ok(webSummary.includes(`href="#recommendation-q${id}"`));
        assert.ok(html.includes(`id="recommendation-q${id}"`));
      }
      return summary;
    }

    const pair = checkOutputs(answersWith(3, { 2: 1, 14: 1 }), [2, 14]);
    assert.equal(pair.priorities[0].title, "Confirm which AI tools are in use");
    assert.match(pair.priorities[0].reason, /suppliers need review under Q14/);
    checkOutputs(answersWith(3, { 14: 1 }), [14]);
    checkOutputs(answersWith(2), [2, 4, 16]);
    checkOutputs(answersWith(3), []);
    checkOutputs(answersWith(3, { 2: 2, 14: 2, 18: 0 }), [2, 18, 14]);
    assert.deepEqual(reportSummary(data, answersWith(null)).priorities, []);

    for (const { id } of data.questions) {
      const [unknown] = reportSummary(data, answersWith(3, { [id]: 0 })).priorities;
      assert.ok(unknown.title.startsWith("Verify "), `Unconfirmed Q${id} in ${version}`);
    }
    const q5 = checkOutputs(answersWith(3, { 5: 1 }), [5]).priorities[0];
    assert.match(q5.title, version === "0.7" ? /confidential-data/ : /origin/);
    if (version === "0.7") {
      const na = checkOutputs(answersWith(3, { 10: "na" }), []);
      assert.deepEqual(na.scores.map(({ score }) => score), [3, 3, 3, 3]);
    }
  }
  console.log("verify-report: priority selection and web/PDF checks passed for all three versions");
} finally {
  await app.close();
}
