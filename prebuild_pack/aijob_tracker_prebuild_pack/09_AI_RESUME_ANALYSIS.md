# 09 — AI Resume Analysis Design

## 1. Objective

Compare a specific resume with a specific job description and provide structured, evidence-based feedback. The goal is decision support—not a guarantee of ATS behavior, interview selection, or hiring outcome.

## 2. Workflow

1. Upload PDF/DOCX only if supported by the configured parser; check actual MIME/signature, extension, size, and malware-scanning policy.
2. Store the file in private storage with an opaque key; reject malformed or encrypted files the parser cannot process safely.
3. Extract text in a worker using a parser such as `pdf-parse` for PDF. Record page/character counts and extraction warnings; do not silently treat empty extraction as an empty resume.
4. Normalize whitespace, sections, bullets, and encoding. Preserve the source file; do not use model-generated text as a replacement for extracted evidence.
5. Run deterministic checks (contact section exists, likely sections, duplicate text, target role/title fields where applicable).
6. Pass only necessary resume text and job description to the configured model provider.
7. Require structured output; validate against a schema and reject/repair malformed outputs with a bounded retry.
8. Persist result metadata and render evidence and suggested edits.

## 3. Recommended output schema

```json
{
  "overallScore": 78,
  "scoreExplanation": "Good backend fundamentals; limited evidence of production deployment.",
  "matchedSkills": [
    {"skill":"React","resumeEvidence":"Built a React dashboard in Project X","relevance":"high"}
  ],
  "missingOrWeakSkills": [
    {"skill":"CI/CD","reason":"No explicit project or work evidence found","priority":"medium"}
  ],
  "experienceAlignment": {"level":"reasonable_fit","evidence":[]},
  "projectSuggestions": [
    {"suggestion":"Describe the scale and outcome of the deployed service","resumeSection":"Project X","reason":"The job emphasizes reliability"}
  ],
  "keywordCoverage": {"matched": 12, "relevantTotal": 17},
  "caveats": ["Score is an estimate, not an ATS result"]
}
```

Use an application-owned JSON schema; do not let the model invent its own shape. Scores should have a documented rubric. Avoid presenting a model's numerical score as a real employer ATS score.

## 4. Score rubric

Starter rubric (tune with user feedback):
- Required skill evidence: 35%
- Relevant projects/experience: 25%
- Role/domain alignment: 15%
- Tools/technology evidence: 15%
- Clarity/structure/readability: 10%

The model should extract the job's must-have vs. nice-to-have requirements first, then score against explicitly present resume evidence. A deterministic weighted rubric over validated criterion ratings can make scores more consistent than asking the model for an unconstrained number.

## 5. Prevent hallucinated resume advice

- Every matched skill must have a quote or section reference from extracted resume text.
- “Missing” means not found in the available text, not necessarily that the user lacks the skill.
- Do not advise adding a skill unless the user actually has it; recommend adding truthful evidence if available.
- Keep existing resume content and proposed edits separate.
- Mark uncertain extraction, OCR gaps, tables, or multi-column layout issues.
- Use a prompt version and model version for reproducibility; model upgrades require regression tests.

## 6. Provider adapter and fallback

A provider interface isolates Gemini and OpenRouter. Choose one primary model and a bounded fallback. Use a timeout, maximum response size, explicit request budget, and retry policy. Retry only transient provider/network/format errors; do not endlessly rerun a semantically bad answer. Never include provider API keys in code or the browser.

## 7. Input size and cost control

- Enforce upload size/page limits.
- Strip unnecessary boilerplate and keep the job description/resume within configured context limits.
- Cache only if the normalized resume hash, job content hash, prompt version, and model version all match—and ensure user-specific/private data does not leak across users.
- Show queued/running/succeeded/failed states and allow cancellation where practical.

## 8. Evaluation plan

Build a small, permissioned evaluation set with varied resume layouts and job types. Human-label required skills, evidence support, missing skill accuracy, and recommendation helpfulness. Track evidence precision, unsupported claims per result, malformed JSON rate, provider failure rate, latency, and cost. Release model changes only when key metrics remain within agreed thresholds.

## 9. Privacy controls

- Keep resume files private and use expiring signed URLs only when required.
- Send only the text necessary for the analysis to the selected AI provider; verify provider data-use/retention settings before launch.
- Redact resume content from logs and telemetry.
- Provide resume deletion and derived-analysis deletion behavior.
- Do not use resumes to train a custom model without separate, explicit consent.
