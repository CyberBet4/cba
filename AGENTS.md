<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UX Writing and Interface Simplicity

These rules are permanent requirements for every screen, modal, drawer, card, table and notification in this repository.

### Interface and copy rules

1. Write for busy banking operations staff: plain, direct language at an 8th-grade reading level.
2. Lead with the user's task; every screen and modal has one clear purpose.
3. Use sentence case for titles, labels, buttons and messages; end complete messages with a period.
4. Button labels state the outcome (`Verify`, `Confirm Reset`, `Save Changes`, `Reset on Behalf`), never vague labels like `OK`, `Submit` or `Continue`.
5. One short instruction per form or modal. Do not add implementation notes, prototype disclaimers, simulation explanations or masking mechanics to the operational UI.
6. Say each thing once. Remove duplicate explanations, repeated counters and paragraphs that restate the obvious.
7. Show what helps the user decide or act; move audit history and secondary detail into drawers or dedicated history views.
8. Use exact domain terms consistently (`BVN`, `NIN`, `Verification limit reset`, `Administrative reset`, `System Administrator`).
9. Use concrete numbers and states: `1 of 3 attempts used · 2 remaining`, not “some attempts remain”.
10. Validation messages say what is wrong and how to fix it, inline beside the field and without blame: `Enter a valid BVN.`
11. Success and failure messages are one concise sentence that states the result and next step: `BVN verified successfully.`, `Verification failed. Check the details and try again.`
12. State consequences plainly before destructive or audited actions. Require a reason only when the workflow needs one, and keep the primary button disabled until required input is complete.
13. Empty states explain what is empty and the next action; never leave a dead end.
14. Keep labels, status announcements and focus behaviour accessible, but do not pad the interface with verbose helper text.
15. Before shipping copy, delete every sentence that does not help the user decide or act. If the interface needs a paragraph to explain how it works, simplify the interface instead.

### Modal design rule

A modal has one job: a short title, one instruction, a compact summary of the affected customer or record, only the fields or decision needed, and one primary button plus `Cancel`. Do not stack explanatory paragraphs, repeated counters, masking explanations or simulation notices inside a modal. Loading, success, failure and limit states replace the form cleanly with one concise message and one clear next action. The modal must fit comfortably within a narrow mobile viewport.

### Dashboard and card rule

Metric cards show one label, one number and one short contextual hint. Do not place paragraphs, implementation details or multiple competing metrics inside a summary card. Use tables for operational lists and drawers or activity lists for audit detail. Keep number formats, date formats, status labels and spacing consistent across cards and tables.

### UX writing examples

| Instead of | Write |
| --- | --- |
| `Enter the customer's 11-digit BVN and select Verify to run a simulated verification lookup. Entering or changing the identifier does not trigger verification.` | `Enter the customer's identifier and verify.` |
| `Enter a valid 11-digit BVN number.` | `Enter a valid BVN.` |
| `We could not verify this information. Check the identifier and try again.` | `Verification failed. Check the details and try again.` |
| `This BVN has reached its maximum of 2 resets within 24 hours. Contact a System Administrator to request approval for an additional reset.` | `Verification limit reached. Contact a System Administrator.` |
| `Lookup attempts: 2 of 3 used · 1 remaining. Each Verify click that runs a lookup counts as one attempt.` | `2 of 3 attempts used · 1 remaining` |
| `Simulated verification service for this prototype. No real BVN/NIN provider or production API is contacted.` | Remove from the operational UI; document simulation scope in project docs instead. |
| `Approved exception available: EXC-BVN-2026-041 · approved by Amina Bello...` | `Reset limit reached. Contact a System Administrator.` |
| `Prototype request only. A System Administrator will review the request in System → Verification Management → Reset Exceptions...` | Remove the request workflow and use direct administrative reset instead. |
| `Exception-authorised reset` | `Administrative reset` |
