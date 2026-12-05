import { jsPDF } from "jspdf";
import {
  AccountDataset,
  AuditInterpretation,
  CalculatedAuditResult,
} from "../types/instaplanner";

export function exportAuditActionPlanPdf(
  dataset: AccountDataset,
  audit: CalculatedAuditResult,
  interpretation: AuditInterpretation
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`InstaPlanner — 30-Day Account Audit & Action Plan`, margin, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const dateLabel = new Date(interpretation.generatedAtIso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  doc.text(
    `Account: @${dataset.profile.username} (${dataset.profile.accountType})  |  Timezone: ${dataset.timezone}  |  Generated: ${dateLabel}`,
    margin,
    y
  );
  y += 18;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Score Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(`Overall Audit Score: ${audit.totalScore} / 100`, margin, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const subScoreLine = `Profile: ${audit.subScores.Profile.score}/20   •   Content: ${audit.subScores.Content.score}/30   •   Engagement: ${audit.subScores.Engagement.score}/25   •   Consistency: ${audit.subScores.Consistency.score}/15   •   Growth: ${audit.subScores.Growth.score}/10`;
  doc.text(subScoreLine, margin, y);
  y += 18;

  if (audit.dataQuality.isLowConfidence) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(180, 83, 9);
    const warnLines = doc.splitTextToSize(
      `Low Confidence Note: ${audit.dataQuality.reasons.join("; ")}`,
      maxWidth
    );
    doc.text(warnLines, margin, y);
    y += warnLines.length * 13 + 8;
  }

  // Executive Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Executive Interpretation", margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(interpretation.executiveSummary, maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 16;

  // Key Performance Snapshot
  ensureSpace(70);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text("30-Day & 90-Day Calculated Snapshot", margin, y);
  y += 15;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const perfLines = [
    `30d (${audit.period30d.postCount} posts): Reach ${audit.period30d.totalReach.formattedValue} | ER ${audit.period30d.engagementRate.formattedValue} | Saves ${audit.period30d.totalSaves.formattedValue} (${audit.period30d.saveRate.formattedValue}) | Freq ${audit.period30d.postingFrequencyPerWeek.formattedValue}`,
    `90d (${audit.period90d.postCount} posts): Reach ${audit.period90d.totalReach.formattedValue} | ER ${audit.period90d.engagementRate.formattedValue} | Saves ${audit.period90d.totalSaves.formattedValue} (${audit.period90d.saveRate.formattedValue}) | Freq ${audit.period90d.postingFrequencyPerWeek.formattedValue}`,
  ];
  perfLines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 13 + 4;
  });
  y += 10;

  // Audit Findings
  ensureSpace(60);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Prioritized Audit Findings", margin, y);
  y += 16;

  interpretation.findings.forEach((f, idx) => {
    const titleLines = doc.splitTextToSize(`${idx + 1}. [${f.category}] ${f.title}`, maxWidth);
    const metaLine = `Priority: ${f.priority}  |  Effort: ${f.effort}`;
    const evLines = doc.splitTextToSize(`Evidence: ${f.evidence}`, maxWidth - 10);
    const whyLines = doc.splitTextToSize(`Why it matters: ${f.whyItMatters}`, maxWidth - 10);
    const fixLines = doc.splitTextToSize(`Recommended fix: ${f.fix}`, maxWidth - 10);

    const blockHeight =
      (titleLines.length + evLines.length + whyLines.length + fixLines.length) * 13 + 30;
    ensureSpace(blockHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 13 + 2;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(metaLine, margin + 8, y);
    y += 13;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(evLines, margin + 8, y);
    y += evLines.length * 13 + 2;
    doc.text(whyLines, margin + 8, y);
    y += whyLines.length * 13 + 2;
    doc.text(fixLines, margin + 8, y);
    y += fixLines.length * 13 + 12;
  });

  // 30-Day Action Plan
  ensureSpace(60);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("30-Day Action Plan", margin, y);
  y += 16;

  interpretation.actionPlan30Days.forEach((wk) => {
    ensureSpace(55);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text(`Week ${wk.week}: ${wk.theme}`, margin, y);
    y += 15;

    wk.tasks.forEach((t) => {
      const taskLines = doc.splitTextToSize(
        `• [${t.linkedCategory}] ${t.title} (${t.priority} · ${t.effort}) — Outcome: ${t.expectedOutcome}`,
        maxWidth - 10
      );
      ensureSpace(taskLines.length * 13 + 8);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(taskLines, margin + 8, y);
      y += taskLines.length * 13 + 5;
    });
    y += 8;
  });

  doc.save(`InstaPlanner-${dataset.profile.username}-30Day-Action-Plan.pdf`);
}
