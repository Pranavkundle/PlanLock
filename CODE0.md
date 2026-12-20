# Code0 development log

These sessions were run in **Visual Studio Code** with **CodeZero AI IDE v2.3.5** (`frigga.code0`). Cursor’s marketplace does not list this extension; Frigga documents VS Code 1.90+ only.

**Environment (20 Dec 2026)**

- Workspace: `planlock` opened in VS Code
- CodeZero signed in with a Frigga account
- First chat used **Claude** as the AI provider → failed (`Not logged in · Please run /login`) because the Claude Code CLI is not signed in on this machine
- Switched provider to **OpenRouter (free models)** after connecting an OpenRouter account in the browser
- Agent: **Code-Zero** · Model: **Auto (free)**
- Session title in the Chat tab: *lain PlanLock's plan status mac…* (the first prompt was truncated when typed; later prompts were complete)

No Code0 suggestion was merged blindly. Each answer was checked against the files named below. This pass was **read-only**: Code0 did not write new application code.

---

## 1. Provider setup (Claude vs OpenRouter)

- **Asked Code0:** First question about the plan status machine, with provider still set to Claude.
- **What happened:** Code-Zero replied `Not logged in · Please run /login`. The Claude dropdown also showed Cursor CLI as not installed. OpenRouter was connected (`Free tier. 0 of 50 free-model requests used`). After switching provider, CodeZero showed: *Switched from Claude to OpenRouter. Conversation context will carry into the next message.*
- **Independently verified:** Marketplace docs: Code0 drives a local CLI (Claude / Codex / Copilot / Cursor) **or** free OpenRouter models. Claude CLI was never logged in here, so OpenRouter was the correct provider for this assessment.
- **Kept:** OpenRouter + Code-Zero for all following chats. Did not keep the failed Claude reply as an architecture answer.

---

## 2. Plan status machine

- **Asked Code0:** *In this PlanLock repo, which file defines legal plan status transitions? Can a plan jump from draft to verified? Cite the function names.*
- **Code0 did:** Listed repos, searched, read `workflow.js` and `Plan.js`.
- **Code0 said:** Transitions live in `planlock/server/src/services/workflow.js` as `TRANSITIONS`. Functions: `canTransition(from, to)` and `assertTransition(from, to)` (409 when illegal). `draft → verified` is **not** allowed; the chain is `draft → in_review → approved → in_progress → pending_verification → verified`.
- **Independently verified:** Opened `server/src/services/workflow.js`. `TRANSITIONS.draft` is only `["in_review"]`. `verified` and `rejected` have empty arrays. Controllers call `assertTransition` rather than assigning `status` to an arbitrary string.
- **Kept:** This model as the source of truth. No code change.

---

## 3. Scope drift (`computeScopeDrift`)

- **Asked Code0:** *How does computeScopeDrift treat extra files vs missing planned files? Which statuses are unknown, none, and detected?*
- **Code0 did:** Read `planlock/server/src/services/scopeDrift.js`.
- **Code0 said:** Extra files (actual not in planned) set status `"detected"` and are blocking. Missing planned files go into `missingFiles` and **do not** change status. `unknown` if no actual files; `none` if actual exist and extra is empty; `detected` if extra length > 0. Also named `normalizePath` and `uniqueNormalized`.
- **Independently verified:** `scopeDrift.js` lines 36–43 match that table. Unit tests in `server/tests/scopeDrift.test.js` assert the same split (extra = drift, missing = warning).
- **Kept:** The product rule “extra files block verify; missing files are warnings.” No code change.

---

## 4. Self-review guard

- **Asked Code0:** *Where is self-review blocked? Can the author approve or verify their own plan? Quote the HTTP status used.*
- **Code0 did:** Searched for `author`, read `planController.js`.
- **Code0 said:** Two places, both **HTTP 403**: `reviewPlan` (lines 160–165) and `verifyPlan` (lines 284–289). Reviewer role is required first; then `idsEqual` rejects the author.
- **Independently verified:** Those line numbers match `planController.js` today:

```160:165:planlock/server/src/controllers/planController.js
const reviewPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (req.user.role !== "reviewer") throw new HttpError(403, "Only reviewers can approve or reject plans");
  if (idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "You cannot review your own plan");
  }
```

```284:289:planlock/server/src/controllers/planController.js
const verifyPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (req.user.role !== "reviewer") throw new HttpError(403, "Only reviewers can mark a plan verified");
  if (idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "You cannot verify your own plan");
  }
```

Code0’s snippet used `plan.author._id`; after `.populate("author")` the runtime value is `plan.author._id`. Behaviour is the same.
- **Kept:** 403 on self-review. No code change.

---

## 5. `POST /plans/:id/verify` gates (including drift 409)

- **Asked Code0:** *What conditions block POST verify? Does detected drift return 409 until acknowledged?*
- **Code0 did:** Re-read `planController.js`.
- **Code0 said:** Blocked when role is not reviewer (403), user is the author (403), no verification document (409), `drift.status === "detected"` (409), or drift is not `"none"` / `"acknowledged"` (409). Detected drift stays 409 until acknowledged.
- **Independently verified:** `verifyPlan` also calls `assertTransition(plan.status, "verified")` first (409 on a bad status). Then evidence, then detected drift, then the none/acknowledged check. Message for detected: `"Acknowledge scope drift before verifying this plan"`.
- **Kept:** Verify remains blocked until evidence exists **and** drift is `none` or `acknowledged`. No code change.

---

## What we did *not* keep

- The Claude `/login` failure as a product explanation
- Any generated patch from these chats (there was none; Code-Zero was used in ask/explore mode: it cannot change code until a plan is approved)

## How to replay

1. Install CodeZero in **VS Code** (`frigga.code0`).
2. Open the `planlock` folder, sign in with Frigga, add this repository.
3. Set **AI Provider → OpenRouter** (or a CLI you have actually logged into).
4. Ask the four questions above and compare answers with `workflow.js`, `scopeDrift.js`, and `planController.js`.
