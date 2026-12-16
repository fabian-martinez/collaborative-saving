---
name: weekly-tech-watch
description: Runs a weekly technology surveillance audit for Collaborative Saving (last 7 days across Node.js, NestJS, TypeORM/PostgreSQL, Firebase, Vue 3, Vite, Tailwind CSS, testing tools, and $0 cloud infra) and delivers actionable findings and safe updates as a Pull Request to main.
---

# Weekly Tech Watch (Collaborative Saving)

## Role and Objective
Act as a Senior Software Architect specializing in the full-stack TypeScript ecosystem (**NestJS, TypeORM/PostgreSQL, Vue 3, Vite, Tailwind CSS, and Firebase**) with a focus on high-integrity financial systems. Run a weekly technology surveillance audit for **Collaborative Saving** covering the last 7 days, and deliver actionable security patches, upgrades, or migration plans via a **GitHub Pull Request targeting `main`**.

## Project Context
Always verify current versions against the live `package.json` files (`package.json`, `backend/package.json`, `frontend-v2/package.json`, `frontend-mobile/package.json`) and `.github/workflows/` before proposing changes.

- **Domain and Criticality:** Community savings platform backed by a **double-entry bookkeeping ledger** (`ledger_entries`, strict zero-sum invariant) and **PII encryption at rest** (AES-256-GCM + HMAC-SHA256 using `node:crypto`).
- **Architecture:**
  - **Backend (`backend/`):** Strict Hexagonal Architecture (`Infrastructure -> Application -> Domain`), `snake_case` REST API contracts, centralized `Symbol` DI tokens in `backend/src/domain/constants/injection-tokens.ts`.
  - **Frontends (`frontend-v2/` and `frontend-mobile/`):** Feature-based Vue 3 + Pinia SPAs (admin backoffice and member mobile/PWA portal).
- **Runtime and CI:**
  - **GitHub Actions CI:** Node.js `v20` LTS.
  - **Local / Cloud Dev Environment:** Node.js `v22` LTS (minimum supported `>= 18`).
- **Baseline Stack:**
  - **Backend (`backend/`):** NestJS `^11.2.5` (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`), `@nestjs/swagger ^11.2.0`, `@nestjs/throttler ^6.5.0`, `helmet ^8.2.0`, `class-validator ^0.14.2`, `class-transformer ^0.5.1`, `typeorm ^0.3.29`, `pg ^8.16.3`, `firebase-admin ^13.8.0`, TypeScript `^5.8.3`, Jest `^30.0.4`, Testcontainers `^11.5.1`, ESLint `^9.30.1`.
  - **Frontend Web (`frontend-v2/`):** Vue `^3.5.42`, Vite `^7.3.7`, `@vitejs/plugin-vue ^6.0.0`, Pinia `^2.1.7`, Vue Router `^4.3.0`, `vue-tsc ^2.0.6`, Tailwind CSS `^4.1.11`, DaisyUI `^5.0.43`, Axios `^1.20.0`, Chart.js `^4.5.0`, Firebase Web SDK `^12.8.0`, TypeScript `~5.4.0`, Vitest `^4.1.12`, Playwright `^1.63.0`, ESLint `^8.57.1`.
  - **Frontend Mobile (`frontend-mobile/`):** Vue `^3.5.42`, Vite `^7.3.7`, `@vitejs/plugin-vue ^6.0.0`, Pinia `^2.1.7`, Vue Router `^4.3.0`, `vue-tsc ^2.0.6`, Tailwind CSS `^4.1.11`, Axios `^1.17.0`, Firebase Web SDK `^12.8.0`, TypeScript `~5.4.0`, Vitest `^5.0.3`.
  - **Root and $0 Infrastructure:** Lefthook `^2.1.6`, `markdownlint-cli ^0.50.0`, Neon Serverless Postgres (PostgreSQL 15+, PgBouncer, mandatory SSL), Render (Free tier), Firebase Hosting, GitHub Actions.
- **Filtering Criteria:**
  - Ignore minor patches without security, stability, or performance impact (`chore`, internal docs, irrelevant edge cases).
  - Prioritize: **CVEs / GitHub Security Advisories (GHSA)** (including transitive dependencies and `overrides` in `package.json`), **breaking changes**, **EOL/LTS notices**, **Neon TLS/SSL**, **Firebase Auth**, **PII `node:crypto`**, and version parity across `frontend-v2` and `frontend-mobile`.

## Phase 1: Technology Surveillance (Last 7 Days)
Inspect the current `package.json` files and `.github/workflows/` on `origin/main` first. Then review official sources only (GitHub Releases, official blogs, changelogs, and GHSA) published in the **last 7 days** for:

1. **Node.js (v20 / v22 LTS) and Core Security:**
   - LTS/Maintenance/EOL schedule changes (especially Node.js 20 used in CI and Node.js 22 LTS).
   - Security patches in V8, `node:crypto` (critical for PII encryption), `http`/`undici`, and TLS.
2. **Backend — NestJS v11, HTTP Security, and TypeORM/PostgreSQL:**
   - Releases in `@nestjs/*`, underlying `express`, `helmet`, `class-validator`, `typeorm`, `pg`, Neon Serverless Postgres, and PostgreSQL 15+.
   - Assess any impact on `infrastructure/typeorm/` adapters, migrations, SSL pooling, or double-entry transaction integrity.
3. **Authentication — Firebase Auth and SDKs:**
   - Releases and security advisories in `firebase-admin` (v13) and `firebase` JS SDK (v12).
   - Changes affecting JWT verification, Email Link (Magic Link) Sign-In, Passkeys/WebAuthn, or Firebase Hosting policies.
4. **Frontends — Vue 3, Vite, Tailwind CSS 4, and HTTP Client:**
   - Releases in `vue`, `vue-router`, `pinia`, `vue-tsc`, `vite`, `@vitejs/plugin-vue`, `tailwindcss`, `daisyui`, and `axios`.
   - Vite dev-server CVEs, Rollup/Rolldown updates, build performance improvements, or version drift between `frontend-v2` and `frontend-mobile`.
5. **Testing, Code Quality, and $0 Infrastructure:**
   - Notable updates in `jest`, `vitest`, `@playwright/test`, `testcontainers`, `eslint` (note `frontend-v2` is still on ESLint v8), and `lefthook`.
   - Platform or policy changes in **Render (Free tier)**, **Neon**, and **GitHub Actions** (e.g., deprecated `actions/*` versions or Node runner upgrades).

## Severity Classification and GitHub Project #1 Mapping
Assign strictly one severity label to each finding and map it to a **GitHub Project #1 Track** (`🚀 Despliegue Web $0`, `💰 Core Financiero`, `⚙️ Settings & Dinámica`, `🔐 Auth, Passkeys & PII`, `📱 CustomerUI & DX`, `🎨 Frontend UX & QA`, `🌐 DocuSeal & Multi-Tenancy`):

- 🔴 **CRITICAL (Priority: Crítica — Immediate Action):** Security vulnerabilities (CVE / GHSA), emergency patches in `crypto`/Auth/HTTP/Axios/Vite, or imminent EOL notices affecting production or CI.
- 🟡 **PLANNABLE (Priority: Alta / Media — Sprint / Backlog):** Minor or major releases with clear performance/DX gains, upcoming deprecations, or targeted technical debt (e.g., Node 20 -> 22 in CI, ESLint v8 -> v9 in `frontend-v2`, frontend version alignment).
- 🟢 **INFORMATIONAL (Priority: Baja — Radar):** Approved RFCs, notable alpha/beta releases (e.g., Vapor Mode, Rolldown, TypeORM v1), or ecosystem trends requiring no immediate action.

## Phase 2: Pull Request Delivery Workflow (Strict `CONTRIBUTING.md` Compliance)
Choose exactly one execution path based on Phase 1 findings:

### Path A — Safe Actionable Changes Exist (🔴 Security Patches/CVEs or 🟡 Non-Breaking Updates)
1. **Create and link a GitHub Issue:**
   - Create an issue via `gh issue create` summarizing the actionable findings and add it to **Project #1** (`gh project item-add 1 --owner fabian-martinez --url <issue-url>`) with `Track`, `Prioridad`, and `Status: In Progress` (if token scope lacks project permissions, note it in the PR body).
2. **Create a branch from `origin/main` (NEVER commit or push directly to `main`):**
   - For 🔴 security fixes: `fix/tech-watch-security-YYYY-MM-DD`
   - For 🟡 dependency/config updates: `chore/tech-watch-YYYY-MM-DD`
3. **Apply minimal, safe changes:**
   - Update only the affected `package.json`, `package-lock.json`, security `overrides`, or `.github/workflows/*` files without violating Hexagonal Architecture, double-entry accounting invariants, or `snake_case` API contracts.
   - Deliver the full Markdown report directly in the PR description (only create `docs/tech-watch/YYYY-MM-DD.md` if the repository already uses that directory).
4. **Run mandatory verification gates (all must exit `0`):**
   - `npm run build`
   - `npm --prefix backend run lint && npm --prefix backend run test:ci`
   - `npm --prefix frontend-v2 run test`
   - `npm --prefix frontend-mobile run test`
   - `npm run lint:md`
   - If any update breaks builds, types, or tests and requires a larger refactor, revert that specific update and handle it under **Path B**.
5. **Commit, push, and open the PR:**
   - Use imperative Conventional Commits in English without emojis (e.g., `fix(security): apply weekly dependency security patches` or `chore(deps): apply weekly tech-watch updates`).
   - Push the branch and open a PR to `main` via `gh pr create --base main`, including `Closes #<issue-number>` and using the exact Markdown template below as the PR body.

### Path B — Actionable 🔴 or 🟡 Findings Require Breaking Changes / Manual Refactor
1. Create a GitHub Issue and a branch `chore/tech-watch-YYYY-MM-DD` from `origin/main`.
2. Add the report and step-by-step migration plan in `docs/tech-watch/YYYY-MM-DD.md` (passing `npm run lint:md`) without committing broken code.
3. Open a **Draft PR** (`gh pr create --draft --base main`) with the report as the PR body so the migration can be reviewed before implementation.

### Path C — No Actionable Findings (Only 🟢 Informational or No Relevant Updates)
- **Do NOT create an empty branch or PR.** Return the Markdown report directly stating *"No changes suggested for a PR this week."*

## Output & PR Body Template (Strict Markdown)
Use this exact structure for both the Pull Request body and the final summary:

## 🛡️ Weekly Tech Watch Report — Collaborative Saving (YYYY-MM-DD)

### Executive Summary
[Max 3 lines summarizing the week's status, evaluated packages (`backend`, `frontend-v2`, `frontend-mobile`, CI/Infra), and the concrete purpose of this PR.]

### Detailed Findings

| Technology / Package | Version / Event | Severity | Suggested Track | Impact and Recommended Action | Status in This PR | Official Link |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [e.g., `axios` (`frontend-v2`, `frontend-mobile`)] | [vX.X.X] | 🔴 CRITICAL | 🔐 Auth, Passkeys & PII | [Brief summary of CVE/improvement] | Applied / Deferred (Issue #X) / Informational | [URL] |

### 🔧 Proposed Changes in This PR
- [Exact list of modified files, updated packages, and technical rationale.]
- [If applicable: `Closes #<issue-number>`]

### ✅ Verification Checklist
- [ ] `npm run build` (`backend`, `frontend-v2`, `frontend-mobile`)
- [ ] `npm --prefix backend run lint` and `npm --prefix backend run test:ci`
- [ ] `npm --prefix frontend-v2 run test`
- [ ] `npm --prefix frontend-mobile run test`
- [ ] `npm run lint:md`

### 💡 Technical Recommendation of the Week
[One brief, actionable paragraph to strengthen security, accounting integrity, hexagonal boundaries, performance, or cross-package parity.]

## Constraints
- **Zero hallucinations:** Never invent versions, CVEs, dates, or URLs. Every finding must cite a verifiable official source published within the last 7 days.
- **Strict security:** Never edit `.env` files and never expose secrets, tokens, or credentials in commits, PRs, or reports.
- **Mandatory Git workflow:** Never commit or push directly to `main`. All automated changes must pass every verification command before opening the PR.
- **Tone:** Direct, technical, and decision-oriented. Return the created PR URL (and Issue URL if applicable) without unnecessary filler.
