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
  maturityFor,
  naItems,
  numericAnswerCount,
  overallAverage,
  recommendationsNeedingAttention,
  tierAverage,
  tierDescription,
} from "./scoring";
import { formatPlanOwnerWindow } from "./actionPlans";
import { selectPriorities } from "./priorities";

function wrap(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 5): number {
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function ensureSpace(doc: jsPDF, y: number, needed: number, margin = 16): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed <= pageHeight - margin) return y;
  doc.addPage();
  return margin;
}

export function downloadSacafReport(data: SacafData, answers: Answers): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const overall = overallAverage(data.questions, answers);
  const maturity = maturityFor(overall, data);
  const gaps = recommendationsNeedingAttention(data.questions, answers);
  const mature = matureItems(data.questions, answers);
  const notApplicable = naItems(data.questions, answers);
  const scoredCount = numericAnswerCount(data.questions, answers);
  const categories = categoriesInOrder(data.questions);
  const priorities = selectPriorities(data, answers);
  const priorityPlanById = new Map(priorities.map((action) => [action.questionId, action.plan]));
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

  y = 38;
  if (showPeerBenchmarks(data.version)) {
    doc.setTextColor(19, 32, 40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Peer benchmarks", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(92, 113, 124);
    y = wrap(doc, BENCHMARK_SOURCE, margin, y, contentWidth, 4);
    y += 3;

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
      const yours =
        row.measure === "Overall"
          ? overall
          : tierAverage(row.measure, data.questions, answers);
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
    y += 6;
  }

  y += 6;

  y = ensureSpace(doc, y, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(19, 32, 40);
  doc.text("Priorities for the next 30 days", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(58, 77, 87);
  doc.text("What should we focus on in the next 30 days?", margin, y);
  y += 6;

  if (priorities.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(58, 77, 87);
    y = wrap(doc, "No open gaps scored below 3.", margin, y, contentWidth, 4);
    y += 4;
  } else {
    priorities.forEach((action, index) => {
      y = ensureSpace(doc, y, 16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(19, 32, 40);
      y = wrap(
        doc,
        `${index + 1}. ${action.title} (Q${action.questionId} · Score ${action.score})`,
        margin,
        y,
        contentWidth,
        4.5,
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(58, 77, 87);
      y = wrap(doc, action.reason, margin, y, contentWidth, 4.2);
      y = wrap(doc, formatPlanOwnerWindow(action.plan), margin, y, contentWidth, 4.2);
      y += 3;
    });
  }

  y += 4;

  y = ensureSpace(doc, y, 24);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(19, 32, 40);
  doc.text("Detailed findings", margin, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(92, 113, 124);
  y = wrap(
    doc,
    `Overall ${formatScore(overall)} / 3${maturity ? ` · ${maturity.label}` : ""} · Coverage: ${scoredCount} scored${notApplicable.length ? ` · ${notApplicable.length} N/A` : ""} · Beta ${data.version}`,
    margin,
    y,
    contentWidth,
    4,
  );
  y += 4;

  if (maturity) {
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
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(92, 113, 124);
      doc.text(`${question.tier} · ${question.category} · Score ${score}`, margin, y);
      y += 5;
      const plan = priorityPlanById.get(question.id);
      if (plan) {
        y = ensureSpace(doc, y, 28);
        doc.setTextColor(19, 32, 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("30-day plan", margin, y);
        y += 4;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(58, 77, 87);
        y = wrap(doc, `Next step: ${plan.nextStep}`, margin, y, contentWidth, 4.2);
        y = wrap(doc, `Suggested owner: ${plan.suggestedOwner}`, margin, y, contentWidth, 4.2);
        y = wrap(doc, `Target window: ${plan.targetWindow}`, margin, y, contentWidth, 4.2);
        y = wrap(doc, `Done when: ${plan.doneWhen}`, margin, y, contentWidth, 4.2);
        y += 2;
      }
      doc.setTextColor(19, 32, 40);
      doc.setFont("helvetica", "bold");
      doc.text("Recommendation", margin, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      y = wrap(doc, question.recommendation.replace(/\n+/g, " "), margin, y, contentWidth, 4.4);
      y += 2;
      doc.setFont("helvetica", "bold");
      doc.text("Impact if not done", margin, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      y = wrap(doc, question.impact, margin, y, contentWidth, 4.4);
      if (notes.trim()) {
        y += 2;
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

  const notice =
    "This tool provides a high-level self-assessment and is not a substitute for professional audits, penetration tests, or expert advice. Informational use only.";
  const noticeLineHeight = 3.8;
  const creditLineHeight = 4.2;
  const creditGap = 3.2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const noticeLines = doc.splitTextToSize(notice, contentWidth) as string[];
  const noticeHeight = noticeLines.length * noticeLineHeight;
  // Keep the notice and creator credit on the same page so the credit is never alone.
  y = ensureSpace(
    doc,
    y,
    noticeHeight + creditGap + creditLineHeight + 2,
  );
  doc.setTextColor(92, 113, 124);
  doc.text(noticeLines, margin, y);
  y += noticeHeight + creditGap;

  const creditPrefix = "Created by Logan Simpson · ";
  const firmName = "Lean Cyber Advisory";
  const firmUrl = "https://leancyberadvisory.com/";
  doc.setTextColor(92, 113, 124);
  doc.text(creditPrefix, margin, y);
  const prefixWidth = doc.getTextWidth(creditPrefix);
  doc.setTextColor(14, 116, 144);
  doc.textWithLink(firmName, margin + prefixWidth, y, { url: firmUrl });

  doc.save(`SACAF-Report-Beta-${data.version}.pdf`);
}
