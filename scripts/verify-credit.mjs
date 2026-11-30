import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { jsPDF } = require("jspdf");

const appSource = readFileSync("src/App.tsx", "utf8");
assert.match(appSource, /Created by Logan Simpson/);
assert.match(appSource, /https:\/\/leancyberadvisory\.com\//);
assert.match(appSource, /footer-credit/);
assert.match(appSource, /className="footer-link"/);

const pdfSource = readFileSync("src/lib/pdfReport.ts", "utf8");
assert.match(pdfSource, /Created by Logan Simpson · /);
assert.match(pdfSource, /textWithLink/);
assert.match(pdfSource, /https:\/\/leancyberadvisory\.com\//);
assert.match(
  pdfSource,
  /noticeHeight \+ creditGap \+ creditLineHeight/,
  "PDF must reserve space for notice and credit together",
);

function writeFooter(doc, margin, contentWidth, startY) {
  const notice =
    "This tool provides a high-level self-assessment and is not a substitute for professional audits, penetration tests, or expert advice. Informational use only.";
  const noticeLineHeight = 3.8;
  const creditLineHeight = 4.2;
  const creditGap = 3.2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const noticeLines = doc.splitTextToSize(notice, contentWidth);
  const noticeHeight = noticeLines.length * noticeLineHeight;
  let y = startY;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + noticeHeight + creditGap + creditLineHeight + 2 > pageHeight - margin) {
    doc.addPage();
    y = margin;
  }
  const pageBefore = doc.getNumberOfPages();
  doc.setTextColor(92, 113, 124);
  doc.text(noticeLines, margin, y);
  y += noticeHeight + creditGap;
  const creditPrefix = "Created by Logan Simpson · ";
  const firmName = "Lean Cyber Advisory";
  doc.text(creditPrefix, margin, y);
  const prefixWidth = doc.getTextWidth(creditPrefix);
  doc.setTextColor(14, 116, 144);
  doc.textWithLink(firmName, margin + prefixWidth, y, {
    url: "https://leancyberadvisory.com/",
  });
  assert.equal(
    doc.getNumberOfPages(),
    pageBefore,
    "credit must stay on the same page as the notice",
  );
}

function countOccurrences(haystack, needle) {
  let count = 0;
  let idx = 0;
  while ((idx = haystack.indexOf(needle, idx)) !== -1) {
    count += 1;
    idx += needle.length;
  }
  return count;
}

function assertPdfCredit(label, startY) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 16;
  const contentWidth = doc.internal.pageSize.getWidth() - margin * 2;
  writeFooter(doc, margin, contentWidth, startY);
  const out = join(tmpdir(), `sacaf-credit-${label}.pdf`);
  const data = doc.output("arraybuffer");
  writeFileSync(out, Buffer.from(data));
  const raw = readFileSync(out, "utf8");
  unlinkSync(out);
  assert.equal(
    countOccurrences(raw, "Created by Logan Simpson"),
    1,
    `${label}: credit appears exactly once`,
  );
  assert.match(raw, /https:\/\/leancyberadvisory\.com\/?/, `${label}: firm URL embedded`);
  assert.match(raw, /\/URI\s*\(/, `${label}: clickable PDF link annotation present`);
}

// Short report: footer fits on page 1.
assertPdfCredit("short", 40);
// Multi-page pressure: footer near the bottom so ensureSpace may page-break once for both.
assertPdfCredit("multipage", 260);

console.log("verify-credit: all checks passed");
