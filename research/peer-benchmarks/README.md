# SACAF Beta 0.7 peer benchmarks

The 30 November 2026 edition estimates the average SACAF score of a private-sector company already using AI, including purchased software. The Saudi and global cohorts include all industries and sizes. No completed SACAF assessments were supplied for either cohort. Company and sector weights are judgmental.

| Measure | Modeled Saudi peer benchmark | Plausible range | Direct items | Modeled global peer benchmark | Plausible range | Direct items |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Overall | 0.88 | 0.55–1.34 | 1/30 | 0.76 | 0.40–1.24 | 8/30 |
| Foundational | 1.08 | 0.69–1.59 | 0/11 | 0.90 | 0.47–1.44 | 2/11 |
| Operational | 1.00 | 0.60–1.54 | 1/12 | 0.90 | 0.49–1.42 | 5/12 |
| Advanced | 0.57 | 0.37–0.90 | 0/7 | 0.50 | 0.25–0.87 | 1/7 |

All eight base estimates fall in the Initial band. Confidence is low for Overall, Foundational and Operational and very low for Advanced. The ranges vary model assumptions together and describe uncertainty in each peer mean. They overlap substantially. Survey panels, vendor customers and advanced-AI developers tend to have more formal controls than the smaller companies in these cohorts. Global studies cover selected countries with uneven sector representation. The reported difference does not establish a population ranking.

## How the estimates are built

The November 27 Beta 0.6 model supplies the original operating, planning and verification assumptions for 22 controls. Seven rewritten items (Q2, Q5, Q10, Q12, Q15, Q23 and Q26) received new estimates. Q21 was recalibrated because its evidence guidance now distinguishes tool permissions from approval of consequential actions. Each row records its evidence basis, source IDs, rationale and editable probabilities. The source register records links, fieldwork, sample, geography and limits. Direct evidence measures the named practice in the relevant geography. A score of 3 still requires an assumption about verified organization-wide coverage. Public silence leaves the question unobserved.

1. Within each profile (packaged AI users or builders/integrators), estimate the share with a control operating. Of the rest, some have plans (score 1), while the remainder score 0. Among operators, some have verified coverage (score 3), while the remainder score 2. The expected score is `(1 − operating) × planned + operating × (2 + verified)`.
2. For Q10, estimate the score only among companies that train or commission a model for themselves. Assume this applies to 5% of packaged-tool buyers and 50% of builders/integrators. These are model inputs. General AI adoption and building an AI-enabled product do not establish that the firm trains a model. The base builder/integrator shares are 30% in Saudi Arabia and 25% globally, as in the prior edition.
3. Within each profile, average 10 Foundational answers for a firm with Q10 marked N/A and 11 for a firm to which Q10 applies. Weight the two company averages by the estimated share that trains. The model assumes the other ten controls have the same average within a profile regardless of Q10 eligibility. Average 12 Operational and seven Advanced questions, then give each tier one-third of Overall. Assign maturity before rounding.

## Sensitivity

Varying control prevalence alone moves the Saudi Overall estimate from 0.62 to 1.15 and the global estimate from 0.54 to 0.98. The model varies each control's operating probability by its stated relative radius, with probabilities capped at one. Varying only the mix of builders/integrators from 10% to 55% in Saudi Arabia and 8% to 55% globally moves Overall from 0.80 to 0.99 and from 0.69 to 0.89, respectively. These are the two largest one-at-a-time spans. The joint low/high cases retain the prior edition's planning and verification scenarios and also vary Q10 applicability.

The web report and PDF use the same fixed data snapshot. The displayed differences use the two-decimal values shown in each row. From the repository root, run `node scripts/verify-benchmarks.mjs --write` to regenerate the snapshot after editing [the model inputs](beta-0.7.json). Run `npm test` to check the snapshot against the inputs and the official questionnaire.
