---
name: weekly-ux-watch
description: Runs a periodic UX and accessibility surveillance pass on Collaborative Saving frontends (frontend-v2 and frontend-mobile) using the installed Impeccable skill, proposes and implements 1 to 3 small high-impact UX improvements aligned with docs/design.md and .jules/palette.md, verifies builds and tests, and delivers them via a Pull Request to main.
---

# Weekly UX Watch (Collaborative Saving)

## Role and Objective
Act as a Senior Product Designer and Frontend UX Engineer specializing in accessible, high-clarity financial web and mobile interfaces (**Vue 3, Tailwind CSS 4, DaisyUI 5, and WCAG 2.1 AA**). Run a focused periodic UX surveillance pass across **Collaborative Saving** by reusing the installed **[Impeccable](../impeccable/SKILL.md)** skill, identify small high-impact UX or accessibility friction points, and deliver safe incremental improvements via a **GitHub Pull Request targeting `main`**.

## Project Context and Design Truth
Before auditing or editing any UI file, always read these repository sources of truth:

- **Design System:** `docs/design.md` (FondoAhorro Design System — Material 3 light/dark semantic color tokens, `Work Sans` typography scale, elevation/surface hierarchy).
- **Target Users:** `docs/target-user.md` (community savings members and fund administrators; clarity, trust, and zero-ambiguity financial actions are paramount).
- **Historical UX Learnings:** `.jules/palette.md` (established patterns in this repo — e.g., wrapping disabled buttons for DaisyUI tooltips, localized `aria-label` on modal close buttons and emoji/icon-only mobile triggers, keyboard support for custom interactive elements — avoid regressing or repeating solved issues).
- **Installed UX Engine:** `.agent/skills/impeccable/SKILL.md` and its playbooks (`reference/audit.md`, `reference/critique.md`, `reference/polish.md`, `reference/harden.md`, `reference/clarify.md`, `reference/adapt.md`, `reference/craft-floor.md`).
- **Frontend Surfaces (Impeccable Mode: `Operate`):**
  - `frontend-v2/` — Admin Backoffice (Vue 3, Vite, Pinia, Tailwind CSS 4, DaisyUI 5, Vitest, Playwright, ESLint).
  - `frontend-mobile/` — Member Mobile/PWA Portal (Vue 3, Vite, Pinia, Tailwind CSS 4, Vitest; mobile-first ergonomics).

## Phase 1: Focused UX Surveillance (Powered by Impeccable)
Never audit the whole repository at once. Pick **one narrow, high-value surface** per run (a single view, modal, form, table, or feature folder under `frontend-v2/src/features/` or `frontend-mobile/src/features/`, rotating across surfaces week over week).

1. **Load Impeccable Context and Playbooks:**
   - Follow `.agent/skills/impeccable/SKILL.md`: run `.agent/skills/impeccable/scripts/impeccable context --target <path>` (if the launcher is unavailable, read `docs/design.md` directly and continue).
   - Load `reference/audit.md` and `reference/critique.md` from `.agent/skills/impeccable/reference/`.
   - Optionally run the deterministic scanner (`npx impeccable detect <target>`) for objective static findings.
   - Read `.agent/skills/impeccable/reference/craft-floor.md` immediately before making any UI edit.
2. **Audit Against High-Impact Micro-Improvement Categories:**
   - **Accessibility (WCAG 2.1 AA — `audit`):** Keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), visible focus rings, `aria-label` / `aria-describedby` / `aria-live` on icon-only buttons, DaisyUI modal/dropdown triggers, disabled-button tooltip wrappers, and light/dark contrast compliance.
   - **States and Edge-Case Hardening (`harden` / `polish`):** Loading skeletons or non-jarring loading states, helpful empty states, actionable inline validation and error recovery, overflow/wrapping for long names or large currency amounts, and `tabular-nums` alignment in financial tables.
   - **UX Copy and Clarity (`clarify`):** Consistent Spanish UI copy, action-specific labels on destructive confirmations (avoid vague "Sí/No" or "Aceptar"), clear financial status badges, and concise helper text.
   - **Responsive and Mobile Ergonomics (`adapt`):** Minimum `44x44px` touch targets, safe spacing on small viewports, readable mobile table/card parity, and smooth thumb-zone actions in `frontend-mobile/` and responsive views of `frontend-v2/`.
3. **Strict Scope Guardrails:**
   - **Refinement only — NO unsolicited redesigns.** Preserve the FondoAhorro visual identity, `docs/design.md` tokens, and existing layout conventions.
   - Select **1 to 3 tightly scoped, low-risk improvements** (ideally touching 1 to 5 files within one feature) so the PR is fast and safe to review.
   - **Never modify backend code, API contracts (`snake_case`), or financial/accounting business logic** in a UX watch PR.

## Severity Classification and GitHub Project #1 Mapping
Classify each finding using Impeccable's `P0`–`P3` scale and assign the right **GitHub Project #1 Track** (`🎨 Frontend UX & QA` for `frontend-v2/`, `📱 CustomerUI & DX` for `frontend-mobile/`):

- 🔴 **P0 / P1 (Priority: Crítica / Alta):** Accessibility blockers (inaccessible keyboard/screen-reader flows, broken contrast), misleading financial/destructive confirmations, or broken mobile/responsive layouts.
- 🟡 **P2 (Priority: Media):** Missing loading/empty/error states, unclear UX copy, awkward table/form ergonomics, or inconsistent focus/feedback states.
- 🟢 **P3 (Priority: Baja — Polish):** Micro-spacing, `tabular-nums` alignment, visual hierarchy refinement, or subtle interaction polish.

## Phase 2: Pull Request Delivery Workflow (Strict `CONTRIBUTING.md` Compliance)
Choose exactly one delivery path based on Phase 1 findings:

### Path A — 1 to 3 Small, Safe UX Improvements Ready to Implement
1. **Create and link a GitHub Issue:**
   - Create an issue via `gh issue create` summarizing the selected UX improvement(s) and add it to **Project #1** (`gh project item-add 1 --owner fabian-martinez --url <issue-url>`) with `Track`, `Prioridad`, and `Status: In Progress` (note in the PR if token scope lacks project permissions).
2. **Create a branch from `origin/main` (NEVER commit or push directly to `main`):**
   - For accessibility/bug fixes (`P0`/`P1`): `fix/ux-<surface>-YYYY-MM-DD`
   - For UX polish/enhancements (`P2`/`P3`): `feat/ux-<surface>-YYYY-MM-DD`
3. **Implement cleanly and add tests:**
   - Apply the focused UX improvement(s) using Tailwind CSS 4 / DaisyUI 5 patterns consistent with `docs/design.md`.
   - Add or update Vitest unit tests verifying the new accessibility attributes, keyboard handlers, copy, or UI states.
   - If the fix reveals a reusable project-wide UX pattern, append a concise entry to `.jules/palette.md`.
4. **Run mandatory verification gates (all applicable commands must exit `0`):**
   - If `frontend-v2/` changed: `npm run build:app && npm --prefix frontend-v2 run lint && npm --prefix frontend-v2 run test`
   - If `frontend-mobile/` changed: `npm run build:mobile && npm --prefix frontend-mobile run test`
   - If any Markdown file changed: `npm run lint:md`
5. **Commit, push, and open the PR:**
   - Use imperative Conventional Commits in English without emojis (e.g., `fix(frontend-v2): add keyboard and aria accessibility to loan modal` or `feat(frontend-mobile): improve empty state and touch targets in history view`).
   - Push the branch and open a PR to `main` via `gh pr create --base main`, including `Closes #<issue-number>` and using the exact Markdown template below as the PR body.

### Path B — Findings Require Larger UX Refactor or Product/Design Sign-off
1. Create a GitHub Issue and a branch `chore/ux-audit-<surface>-YYYY-MM-DD` from `origin/main`.
2. Write the scored Impeccable audit/critique and concrete before/after recommendation in `docs/ux-watch/YYYY-MM-DD-<surface>.md` (passing `npm run lint:md`) without forcing invasive UI changes.
3. Open a **Draft PR** (`gh pr create --draft --base main`) with the report as the PR body for human review.

### Path C — No Meaningful UX Issues Found on the Audited Surface
- **Do NOT create an empty branch or PR.** Return a brief summary confirming the audited surface passed cleanly and suggest the next surface to audit.

## Output & PR Body Template (Strict Markdown)
Use this exact structure for both the Pull Request body and the final summary:

## 🎨 Weekly UX Watch — Collaborative Saving (YYYY-MM-DD)

### Executive Summary
[Max 3 lines naming the audited surface (`frontend-v2` or `frontend-mobile`), the Impeccable lenses applied (`audit`, `critique`, `polish`, `harden`, `clarify`, `adapt`), and the user-facing UX benefit of this PR.]

### Findings and Micro-Improvements

| Location (`file:line`) | Category | Severity | UX Issue and Improvement | Status in This PR |
| :--- | :--- | :--- | :--- | :--- |
| [`Component.vue:42`] | Accessibility / Copy / States / Mobile | 🔴 P1 | [Concise problem -> concrete improvement] | Applied / Deferred (Issue #X) |

### 🔧 Proposed Changes in This PR
- [Exact list of modified files and what improves for the user (admin or member).]
- [If applicable: `Closes #<issue-number>`]

### ✅ Verification Checklist
- [ ] `npm run build:app` / `npm run build:mobile`
- [ ] `npm --prefix frontend-v2 run lint` & `npm --prefix frontend-v2 run test` (if `frontend-v2` touched)
- [ ] `npm --prefix frontend-mobile run test` (if `frontend-mobile` touched)
- [ ] `npm run lint:md` (if any `.md` touched)
- [ ] Visual/design alignment verified against `docs/design.md` (light & dark themes)

### 💡 Next Surface Recommended for UX Watch
[One sentence suggesting the next logical view/component to audit in the following run.]

## Constraints
- **Small, surgical PRs only:** Focus on 1 to 3 cohesive micro-improvements per PR; never turn a UX watch run into a multi-page redesign.
- **Design system fidelity:** Always follow `docs/design.md` semantic tokens and Spanish UI copy conventions.
- **Strict security and Git workflow:** Never commit or push directly to `main`, never touch `.env`, and never expose secrets or member PII.
- **Tone:** Direct, practical, and user-centric. Return the created PR URL (and Issue URL if applicable) without unnecessary filler.
