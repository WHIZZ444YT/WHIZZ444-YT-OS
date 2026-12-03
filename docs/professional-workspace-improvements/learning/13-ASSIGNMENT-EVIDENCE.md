# Practical assignments and self-review

Base `b3260c6be2443f026b825cd3137d05d2d704364a` includes phases 08 and 12. Choose **Open practical assignment** from a canonical lesson's practice section to open `/academy/assignments/`.

| Requirement | Expected behavior |
|---|---|
| Concept, module, playbook and tutorial assignments | The catalog uses the existing lesson practice instructions, tutorial steps and deliverables, and playbook rules. Each brief has numbered steps, an objective, a chart or scenario, related sources, and a rubric. |
| Answer, evidence and chart annotation | Enter a narrative, optional evidence reference, and up to eight price marks with UTC timestamps and labels. Submission requires a nonempty answer and at least one complete mark. |
| Private draft and recovery | Owner-scoped drafts save to IndexedDB after 500 ms, with tab recovery and save on blur. A newer revision requires a choice. Failed writes keep the current editing state visible. |
| Submission and revision history | An acknowledged submission freezes the body, anchors, evidence, criterion IDs, rubric version, and UTC instant. Revisions reference the chosen previous submission and leave its snapshot intact. |
| Self-review and grading evidence | Self-review saves criterion ratings in a separate owner-scoped record. The UI distinguishes draft, submitted, revised and self-reviewed work. This phase provides no independent assessor or objective grade for narrative tasks. |
| Pre-outcome worked material | The C17 synthetic IFVG example is separate from the initial page and is fetched only from the visible UI after an acknowledged submission. Failed loads leave the decision saved and offer retry. The public instructional source remains accessible. |

Cloud synchronization is assigned to Phase 23. Advanced chart drawing and replay are assigned to Phase 18. Hosted sign-in, cold offline load and field performance require separate evidence. Roll back by reverting the PR or restoring the prior static artifact while retaining learning records and legacy progress.
