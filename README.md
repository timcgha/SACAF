# SACAF

**Simple AI Cybersecurity Assessment Framework** — a free checklist to gauge AI security maturity in about 20–30 minutes.

## Web app

Browser version of the assessment. **New assessments use Beta 0.7.** Saved Beta 0.6 / 0.6.1 drafts reopen under their own versioned storage and export with that label.

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

- Answer all 30 questions on a **0–3** scale (Q10 may be **N/A** in 0.7 when no org-specific training/fine-tuning applies)
- Optional org notes per question (local only)
- Progress is saved in your browser (`localStorage`), keyed by assessment version
- Generate a report with overall / tier / category scores and recommendations for anything scored below 3
- Download a PDF labeled with the assessment version

```bash
npm run build    # production build → dist/
npm run preview  # preview the production build
npm test         # scoring / version regression checks
```

## Scoring

| Score | Meaning |
|------:|---------|
| 0 | Not implemented or unknown |
| 1 | Planned or in early discussion |
| 2 | Partially implemented, not consistent or org-wide |
| 3 | Fully implemented and verified org-wide |
| N/A | Not applicable (Beta 0.7 Q10 only) |

N/A counts toward completion and report coverage, and is excluded from numeric averages and recommendations.

Maturity bands (overall and per tier), assigned from the raw score before rounding:

- **Initial** — under 1.5
- **Developing** — 1.5 to under 2.5
- **Optimized** — 2.5 to 3.0

Overall score is the average of the three tier averages (Foundational Q1–11, Operational Q12–23, Advanced Q24–30).

## Spreadsheets

| File | Notes |
|------|--------|
| `SACAF_Assessment_Beta_0.6.xlsx` | Original published workbook (preserved) |
| `SACAF_Assessment_Beta_0.6.1.xlsx` | Editorial corrections only |
| `SACAF_Assessment_Beta_0.7.xlsx` | Matches the Beta 0.7 app questions and guidance |

Peer benchmarks shown in the app for 0.6 / 0.6.1 remain labeled **Beta 0.6**. A 0.7 peer comparison is omitted until affected questions are re-estimated from supporting evidence.

## Disclaimers

This tool is a high-level self-assessment, not a substitute for professional audits, penetration tests, or expert advice. Results depend on honest answers. Informational use only.

## Feedback

- bulrush.harp.2t@icloud.com
- https://www.linkedin.com/in/logansimpson-cybersecurity

Created by Logan Simpson, July 2025. Free to use under the MIT License / Creative Commons intent described in the original materials.
