import { jsPDF } from "jspdf";
import type { Answers, SacafData } from "../types";
import {
  BENCHMARK_SOURCE,
  PEER_BENCHMARKS,
  deltaLabel,
  showPeerBenchmarks,
} from "./benchmarks";
import {
  TIERS,
  categoriesInOrder,
  categoryAverage,
  formatScore,
  matureItems,
  naItems,
  numericAnswerCount,
  recommendationsNeedingAttention,
  tierAverage,
  tierDescription,
} from "./scoring";
import { PRIORITIES_HEADING, reportSummary } from "./reportSummary";

function wrap(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 5): number {
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  for (const line of lines) {
    y = ensureSpace(doc, y, lineHeight);
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

function ensureSpace(doc: jsPDF, y: number, needed: number, margin = 16): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed <= pageHeight - margin) return y;
  doc.addPage();
  return margin;
}

export function buildSacafReport(data: SacafData, answers: Answers): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const { scores, maturity, priorities, emptyMessage } = reportSummary(data, answers);
  const gaps = recommendationsNeedingAttention(data.questions, answers);
  const mature = matureItems(data.questions, answers);
  const notApplicable = naItems(data.questions, answers);
  const scoredCount = numericAnswerCount(data.questions, answers);
  const categories = categoriesInOrder(data.questions);
  const includeBenchmarks = showPeerBenchmarks(data.version);
  const date = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  doc.setFillColor(11, 63, 58);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(244, 251, 249);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("SACAF Assessment Report", margin, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Beta ${data.version}  ·  ${date}`, margin, 20);

  y = 35;
  const cardGap = 2;
  const cardWidth = (contentWidth - (scores.length - 1) * cardGap) / scores.length;
  scores.forEach(({ label, score }, index) => {
    const x = margin + index * (cardWidth + cardGap);
    if (index === 0) {
      doc.setFillColor(11, 63, 58);
      doc.setTextColor(255);
    } else {
      doc.setFillColor(238, 244, 242);
      doc.setTextColor(11, 63, 58);
    }
    doc.roundedRect(x, y, cardWidth, 27, 2, 2, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(label, x + 3, y + 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(`${formatScore(score)} / 3`, x + 3, y + 15);
    if (index === 0 && maturity) {
      doc.setFontSize(9);
      doc.text(maturity.label, x + 3, y + 22);
    }
  });
  y += 38;
  doc.setTextColor(19, 32, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(PRIORITIES_HEADING, margin, y);
  y += 9;
  for (const { id, score, title, reason } of priorities) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(58, 77, 87);
    doc.text(`Q${id} · ${score}/3`, pageWidth - margin, y, { align: "right" });
    doc.setTextColor(11, 63, 58);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    y = wrap(doc, title, margin, y, contentWidth - 28, 6);
    doc.setTextColor(19, 32, 40);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    y = wrap(doc, reason, margin, y, contentWidth, 5) + 5;
  }
  if (!priorities.length) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    y = wrap(doc, emptyMessage, margin, y, contentWidth) + 5;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(92, 113, 124);
  y = wrap(
    doc,
    `Coverage: ${scoredCount} scored${notApplicable.length ? ` · ${notApplicable.length} N/A (excluded from averages)` : ""} · Beta ${data.version}`,
    margin, y, contentWidth, 4,
  ) + 8;
  y = ensureSpace(doc, y, includeBenchmarks ? 64 : 24);
  doc.setTextColor(19, 32, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Peer benchmarks", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(92, 113, 124);
  const benchmarkCaption = includeBenchmarks
    ? BENCHMARK_SOURCE
    : `Modeled Saudi/global peer benchmarks remain labeled Beta 0.6. A Beta ${data.version} comparison is omitted until affected questions are re-estimated from supporting evidence.`;
  y = wrap(doc, benchmarkCaption, margin, y, contentWidth, 4) + 3;
  if (includeBenchmarks) {
    const colX = [
      margin,
      margin + 34,
      margin + 54,
      margin + 88,
      margin + 124,
      margin + 150,
    ];
    const headers = [
      "Measure",
      "Yours",
      "Saudi Private Sector",
      "Global Private Sector",
      "vs SA",
      "vs GL",
    ];
    doc.setFillColor(19, 40, 56);
    doc.rect(margin, y, contentWidth, 9, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    headers.forEach((header, i) => {
      const lines = doc.splitTextToSize(header, i === 2 || i === 3 ? 32 : 22) as string[];
      doc.text(lines, colX[i] + 1, y + (lines.length > 1 ? 3.2 : 5.5));
    });
    y += 9;

    for (const row of PEER_BENCHMARKS) {
      const yours = scores.find(({ label }) => label === row.measure)?.score ?? null;
      const values = [
        row.measure,
        formatScore(yours),
        row.saudi.toFixed(2),
        row.global.toFixed(2),
        deltaLabel(yours, row.saudi),
        deltaLabel(yours, row.global),
      ];
      if (row.measure === "Overall") {
        doc.setFillColor(236, 242, 247);
        doc.rect(margin, y, contentWidth, 7, "F");
        doc.setFont("helvetica", "bold");
      } else {
        doc.setFont("helvetica", "normal");
      }
      doc.setTextColor(19, 32, 40);
      doc.setFontSize(8);
      values.forEach((value, i) => doc.text(value, colX[i] + 1, y + 4.8));
      y += 7;
    }
  }
  y += 6;

  if (maturity) {
    y = ensureSpace(doc, y, 16);
    doc.setTextColor(19, 32, 40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`${maturity.label} maturity`, margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(58, 77, 87);
    y = wrap(doc, maturity.description.replace(/\n+/g, " "), margin, y, contentWidth, 5);
    y += 6;
  }

  y = ensureSpace(doc, y, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(19, 32, 40);
  doc.text("Tier breakdown", margin, y);
  y += 7;

  for (const tier of TIERS) {
    const score = tierAverage(tier, data.questions, answers);
    const desc = tierDescription(tier, score, data);
    y = ensureSpace(doc, y, 22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`${tier}: ${formatScore(score)} / 3`, margin, y);
    y += 5;
    if (desc) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(58, 77, 87);
      y = wrap(doc, desc.replace(/\n+/g, " "), margin, y, contentWidth, 4.5);
      doc.setTextColor(19, 32, 40);
    }
    y += 4;
  }

  y = ensureSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Category averages", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const category of categories) {
    const score = categoryAverage(category, data.questions, answers);
    const tier = data.questions.find((q) => q.category === category)?.tier ?? "";
    y = ensureSpace(doc, y, 6);
    doc.text(`${category} (${tier}) — ${formatScore(score)}`, margin, y);
    y += 5;
  }

  y += 4;
  y = ensureSpace(doc, y, 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Recommendations (score below 3)", margin, y);
  y += 7;

  if (gaps.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    y = wrap(doc, "Every control scored a 3.", margin, y, contentWidth);
  } else {
    for (const { question, score, notes } of gaps) {
      y = ensureSpace(doc, y, 28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(19, 32, 40);
      y = wrap(doc, `Q${question.id}. ${question.question}`, margin, y, contentWidth, 4.8);
      y = ensureSpace(doc, y, 15);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(92, 113, 124);
      doc.text(`${question.tier} · ${question.category} · Score ${score}`, margin, y);
      y += 5;
      doc.setTextColor(19, 32, 40);
      doc.setFont("helvetica", "bold");
      doc.text("Recommendation", margin, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      y = wrap(doc, question.recommendation.replace(/\n+/g, " "), margin, y, contentWidth, 4.4);
      y += 2;
      y = ensureSpace(doc, y, 9);
      doc.setFont("helvetica", "bold");
      doc.text("Impact if not done", margin, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      y = wrap(doc, question.impact, margin, y, contentWidth, 4.4);
      if (notes.trim()) {
        y += 2;
        y = ensureSpace(doc, y, 9);
        doc.setFont("helvetica", "bold");
        doc.text("Notes", margin, y);
        y += 4;
        doc.setFont("helvetica", "normal");
        y = wrap(doc, notes, margin, y, contentWidth, 4.4);
      }
      y += 5;
    }
  }

  if (mature.length > 0) {
    y = ensureSpace(doc, y, 16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(19, 32, 40);
    doc.text("Reported as mature (score 3)", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const q of mature) {
      y = ensureSpace(doc, y, 8);
      y = wrap(doc, `Q${q.id}. ${q.question}`, margin, y, contentWidth, 4.4);
      y += 1;
    }
  }

  if (notApplicable.length > 0) {
    y = ensureSpace(doc, y, 16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(19, 32, 40);
    doc.text("Marked not applicable", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const q of notApplicable) {
      y = ensureSpace(doc, y, 8);
      y = wrap(doc, `Q${q.id}. ${q.question}`, margin, y, contentWidth, 4.4);
      y += 1;
    }
  }

  y = ensureSpace(doc, y, 18);
  doc.setFontSize(8);
  doc.setTextColor(92, 113, 124);
  wrap(
    doc,
    "This tool provides a high-level self-assessment and is not a substitute for professional audits, penetration tests, or expert advice. Informational use only.",
    margin,
    y,
    contentWidth,
    3.8,
  );

  return doc;
}

export function downloadSacafReport(data: SacafData, answers: Answers): void {
  buildSacafReport(data, answers).save(`SACAF-Report-Beta-${data.version}.pdf`);
}
