# Academy assessments

Base `6c7da2da85152c58e95eb8063d7a1a7d8592d383` includes the Phase 08 lesson workspace. Open **Open graded assessment** within a canonical lesson's quiz section, or visit `/academy/assessments/`. The embedded checks and lesson completion still use their existing progress records.

| Requirement | Expected behavior |
|---|---|
| Concept MCQs and review sets | The 246 catalog questions retain their IDs. Each lesson gets a concept check. The picker includes module assessments, four weekly review sets, and a final curriculum assessment. |
| Question types | Single choice, multiple selections, true/false, scenario and chart-region identification have deterministic rubrics. The chart is a synthetic C17 zone model with a versioned region rubric and equivalent text. A written prompt awaits manual review and is excluded from graded points. |
| Context and explanations | Questions store stable option IDs, conceptual source, difficulty, item version, and explanation. Answer feedback appears only in attempt review. |
| Submission and focus | Every response and the whole-number learning target must be valid before grading. A missing answer receives focus. Targets are guidance for learning review and confer no credential. |
| Immutable history | Each submission stores the question-set version, item/option ordering, user selections, explanations, score and UTC timestamp. A retake gets a fresh UUID. A retry uses the same attempt and operation UUID. |
| Metrics | Latest, best and average derive from the saved attempts for the selected assessment. Review topics count deterministically missed questions. Written responses stay ungraded. |
| Owner scope and recovery | Drafts keep their owner scope in the current tab. Results are stored using the existing device learning adapter. An unavailable writer offers retry with the same request ID, and session changes clear the private view. |

The questions are published client-side for self-study. This feature provides no proctoring or credentialing. Phase 23 owns cloud synchronization. Hosted sign-in, cold offline loading, and field performance require separate evidence. Revert the PR or restore the previous static artifact for rollback while retaining the device learning database and legacy progress records.
