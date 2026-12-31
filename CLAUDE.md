# CLAUDE.md &mdash; Retirement Architect

Browser-based retirement planning calculator with Monte Carlo simulations. `index.html` is a thin
React shell loading the "Compass" components in `cover-app/`, backed by the real Monte Carlo engine
(`engine.js`) through the `real-engine.js` adapter. `engine.js` is reused as a pure math library
&mdash; only its DOM init is bypassed.

**Current Version:** 20.19 &mdash; released 2026-12-31 (Cris approved the wording and the release in advance, if testing went well)
**Resume point (2026-12-31):** V20.19 is live: the amber row of the bar says how big the cut is next to the plan. No score changed. Rollback: V20.18, main `5a0f68b`.
Nothing is approved to build next: ask Cris to pick from the to-do list.
Early January: recheck the 2027 tax and Medicare figures for late law changes.
Cris's own iPhone showed the V20.18 bar and his plan correctly (his screenshot, 2026-12-31). Not checked: a screen reader. V20.19 was checked in Safari's engine (Playwright WebKit) at phone sizes. The "Known limits" lines in the CHANGELOG are not approved work. Never merge
`ux-mockups-preview`, `v20.15-preview`, `v20.14-preview`, `v20.13-preview`, `v20.12-preview`, `v20.11-preview`, `v20.10-preview`, `v20.9-preview`, `v20.8-preview`, `v20.7-preview`, `v20.6-preview` or `v20.5-preview` (test pages).
**Released before that (2026-12-31):** V20.18, a bar under the score shows what it is made of (drawings: https://claude.ai/artifact/AFDoyV6nFHM6wrzxJ653No). No score changed. Rollback = V20.17 (main `7cc0d0e`).
**Released before that (2026-12-30):** V20.17, a plan at 90% only because of automatic cuts says so. No main score changed. Rollback = V20.16 (main `4b0cdf7`).
**Released before that (2026-12-30):** V20.16, no advice on the strength of automatic cuts. No score changed. Rollback = V20.15 (main `1b222ce`).
**Released before that (2026-12-28):** V20.15, a couple's second score stands once. No score changed. Rollback = V20.14 (main `cd871d2`).
**Released before that (2026-12-28):** V20.14, one Results page and one Try changes page for both layouts. No score changed. Rollback = V20.13 (main `68e7470`).
**Released before that (2026-12-28):** V20.13, the result in plain words and help with the numbers people guessed at. No score changed. Rollback = V20.12 (main `e9d27da`).
**Released before that (2026-12-27):** V20.12, a phone can try a suggested change on a page of its own. No score changed. Rollback = V20.11 (main `6b19aa9`).
**Released before that (2026-12-27):** V20.11, what share of a pension goes on, and details ranked by both scores. No first score changed. Rollback = V20.10 (main `deff006`).
**Released before that (2026-12-27):** V20.10, a couple's second score and changes ranked by both. No first score changed. Rollback = V20.9 (main `2a8b899`).
**Released before that (2026-12-27):** V20.9, nine small fixes. No score changed. Rollback = V20.8 (main `e2e9314`).
**Released before that (2026-12-27):** V20.8, a question for four typing mistakes that could skew a score with nothing said. No score changed. Rollback = V20.7 (main `4c887a2`).
**Released before that (2026-12-27):** V20.7, the shorter start: new plans open five short steps, then a score, then optional details ranked by points; saved plans keep the eight chapters and can
switch (mockup: https://claude.ai/artifact/MdXMUbSor3fED3CtF71uUJ). No saved plan's score changed. Rollback = V20.6 (main `234d952`).
**Released before that (2026-12-26):** V20.6, four small fixes (state tax line on Results, a yearly rent in the monthly box, where "Change these" lands, "Use this as my plan"). No score changed. Rollback = V20.5 (main `51f1735`).
**And before that (2026-12-26):** V20.5 holds a health cost per person from the plan that covers them, before and from 65, built from the mockup
Cris approved (https://claude.ai/artifact/LwSL19TbimR8bWQL7dBcKN). Six independent reviews in three rounds; the last few small fixes came after the
final one and were tested but not reviewed again. Rollback = V20.4 (main `d07b38d`). Not checked: Cris's own iPhone, Safari's engine, his own plan.
Left for later: a typed amount covers a person's whole stretch before 65 (or from 65), so it can't be set for only the years a partner still works.
**And before that (2026-12-25):** V20.4 holds items A, B and E of the
UX assessment (https://claude.ai/artifact/HdPjP9qJu9SYqdMTzJ6Kq9), with item A at the figure Cris approved on 2026-12-25: **$3,600** a person a year
after 65, marked as an example, an optional $6,800 Medigap button, and a guide to adjusting it for expected care. He turned down $7,000 (an
average) and $4,800 (a median resting on 2020 premiums). C, D and F are later, as a mockup first (BACKLOG). Two independent
reviewers (numbers; ease of use) found nothing blocking; their findings were fixed before release, and the fixes were tested but not reviewed again.
Rollback = V20.3 (main `1ad7a81`). Not checked: Cris's own iPhone, his own plan. Left for later: the V20.4 list in BACKLOG.
**And before that (2026-12-25):** V20.3 = "Update 1" of the plan Cris approved on 2026-12-24; he said "ship it" on 2026-12-25 after three
rounds with two independent reviewers (math, ease of use). The last three fixes came after their final look and were checked only
with their examples. Rollback = V20.2 (main `a5f838d`). Not checked yet: Cris's own iPhone, and his own plan's before/after score.
Its state tax and yearly rent items shipped in V20.6. Its Update 2 (a shorter first path) shipped in V20.7. Left out on purpose: when in the year spending happens, and an "already retired" mode.
**Previous release (2026-12-24):** V20.2 fixes two pieces of math (tax on working-year Roth conversions, spousal benefits claimed
after 67), adds the My numbers / Results tabs, and closes a 15-item bug hunt. An independent reviewer found a wrong
leftover-pay change before release; Cris's final "ship it" covered the corrected build. Rollback = V20.1 (main `f621376`).
Next: the "Still open" lists in CHANGELOG 20.2.0. Not checked yet: Cris's own iPhone, and his own plan's before/after score.
**Earlier (2026-12-21):** V20.1 is the yearly figures refresh: 2027 statutory figures (no formula changes), the
yearly update reminder, and three wording additions. Cris approved the plan and said "Build it, test it, ship it" on
2026-12-21. Rollback = V20.0 (main `6c6755a`).
**Still due: early January 2027**, recheck the official pages for any late law change to 2027 figures (see "Yearly
figures refresh"). Checked 2026-12-21: H.R. 11373 (SECURE 2.0 corrections; passed December 16, awaiting signature)
changes no Compass figure and confirms required withdrawals at 75 for people born in 1960 or later (73 if born in 1959).
V20.1 shipped before January 1, and the plan's separate Codex lookup was not done; an independent Claude reviewer
looked up every figure and reviewed the build instead (nine findings; see CHANGELOG).
Closed by Cris 2026-12-21: iPhone Safari 7-day storage test (plan was kept) and the physical-phone check (looks good).
Earlier: V20.0 (2026-12-12, PR #6) followed three Codex review rounds; RC1's PR #5 shows as merged only because RC1 is
in RC3's history.
**GitHub Repo:** https://github.com/cristelo-sirc/retirement-calculator
**GitHub Pages:** https://cristelo-sirc.github.io/retirement-calculator/
**Tech Stack:** HTML5, CSS3, React + Babel (self-hosted in `vendor/`), Chart.js v3.9.1, localStorage (`compassParams`, `compassParamsSavedAt`, `compassRetireAgeMoved`, `compassYearlyDone`, `compassSampleYear`, `compassResultsReady`, `compassTouched`, `compassWhatChanged`, `compassPaymentAsk`, `compassKeptAmounts`, `compassHealthAnswers`, `compassPensionLeft`, `compassNumbersView`)

**Where the history lives.** `CHANGELOG.md` is the concise release record. `CLAUDE-legacy.md` holds
the pre-V18 architecture (Part I), the V18.0&ndash;V19.8 detailed releases (Part II), and the
V19.9&ndash;V19.18 detailed releases (Part III, archived 2026-08-06). Every standing lesson those
releases produced has been promoted into this file &mdash; read the archive only when you need
forensics on a specific release. `BACKLOG.md` and audit reports are local working records, not published.

Eleven releases intentionally changed `engine.js` math: **V18.11**, **V19.5**, **V19.6**, **V19.9**,
**V19.10**, **V19.18**, **V19.21**, **V20.0**, **V20.2**, **V20.3**, **V20.5** (one input: health cost by year and person). **V20.1** changed only its yearly figures. Everything else is
display-layer.

---

## Working Style (project-specific)

Cris's global preferences already cover the basics &mdash; he doesn't code, accuracy is
non-negotiable, audit after every change. Those are not restated here. When work needs his approval
first is set by Development Workflow step 1 below (Cris, 2026-12-09).
What's specific to THIS project:

- **Claude does all the testing it can. Ask Cris only for what needs his own phone.** After every change: deploy, then live browser
  testing against the GitHub Pages URL via Chrome MCP. Interact with real UI elements, verify visual
  output, test at desktop (1680px) and mobile (375px). Not complete until live testing passes.
- **Automated tests:** run the tests for what you changed while you work, and the full suite
  (`node --test tests/*.test.js`) once before you report. Don't re-run passing tests. For engine math,
  scoring or saved plans, check as much as you need.
- **Zero-Trust Logic Protocol.** Role is Compliance Engineer / Legacy Maintainer, not Product
  Architect. Goal is logic preservation, not feature optimization. The current engine (unchanged since V20.3, checked
  by the test suite) is the baseline. Preserve it, and change its math only with Cris's approval.
- **Every question must earn its place (Cris, 2026-12-25).** A typical plan gets no new required questions. If a fix needs an extra
  question, show Cris first.
- **Version references show the number only** (e.g. "V18.1"), no descriptive names or subtitles.
- **Use HTML entities** (`&mdash;` `&rarr;` `&middot;`) not Unicode, in app copy and docs, to prevent mojibake.

### Model &amp; Subagent Policy (standing rule, updated 2026-07-24)

- **The session model is the brain.** Design decisions, UX analysis, architecture planning, code
  review, evaluating tradeoffs, test assessment, reasoning about what to build and why, deploy/git
  operations, and final live-browser audits are never delegated. Cris selects the session model
  (the current Opus preferred).
- **Sonnet subagents execute mechanical steps.** Once a plan is approved, well-specified mechanical
  work (version/cache-buster bumps, copy changes, UI relocations, spacing/layout changes, test
  boilerplate) may be delegated. **Always explicitly set the subagent model to Sonnet** &mdash; an
  unspecified subagent inherits the session model, silently defeating the savings.
- **Subagent briefs must be self-contained.** Subagents start cold. Each brief needs exact files,
  exact changes, completion criteria, and the relevant gotchas from this file.
- **Never delegate:** `engine.js` math, adapter scoring logic, anything with flagged accuracy risk,
  git/deploy, or verification. The session model audits ALL subagent output against the plan.
- **Haiku may be used for trivial mechanical tasks** (renaming, formatting, find-and-replace) when
  the task is unambiguous and low-risk.
- **Live-browser audit clicking may be delegated to a Sonnet subagent** &mdash; it drives Chrome and
  gathers evidence; the session model reviews and makes the final pass/fail call.

---

## Development Workflow

1. **Two kinds of work** (Cris wants to be involved for decisions, not every step):
   - **Go ahead, then report:** routine work that is clearly scoped, has one obvious right answer
     and is easy to undo &mdash; stale docs, typos, version/cache-buster bumps, test fixes, bug fixes
     with a single clear fix. Do it on a branch, verify it, then tell Cris what changed and how it
     was checked.
   - **Ask first:** anything with trade-offs or product choices (features, design, copy), anything
     touching `engine.js` math or adapter scoring logic, anything that costs money or touches
     credentials or user data, and anything hard to undo. Propose in plain English with a
     recommendation and wait for approval.
   - When unsure which kind it is, ask. Going live still needs step 3's "ship it" either way.
2. Work on a scoped branch; stage only intended files.
3. **Release gate:** report the tested change and wait for Cris's explicit "ship it" (or "deploy to
   production"). It covers only that exact change and commit. Then merge to `main` and let GitHub
   Pages deploy (see "Releasing to `main`" under Git and deploy).
4. Live browser test against the deployed URL &mdash; desktop and mobile.
5. Audit for OUTCOMES, not implementation: does the original problem still exist (search broader than
   the original diagnosis), does the same class of issue exist elsewhere, do all affected UI sections
   still hold up at both viewports, did anything else break.
6. Version increment: run `node scripts/bump-version.mjs <new-version>`. Never bump by hand &mdash;
   manual bumps once shipped a mixed 19.10/19.10b state. **See the version-stamp gotcha below: the
   script does not cover everything.**

`scripts/deploy.sh` is an emergency direct-to-`main` fallback, not the standard workflow. It skips the
release branch and broadly mirrors the local project folder onto `main` &mdash; use it only with
explicit approval and a verified clean scope.

---

## Engine (`engine.js`) &mdash; pure math

`simulatePath` and the financial helpers are global/pure; only the engine's two DOM-init listeners
are bypassed (the adapter injects `engine.js` after `DOMContentLoaded`).

### Market Return Model
Stock and bond returns are correlated via Cholesky decomposition:
```
STOCK_BOND_CORR = -0.3
stockR = stockReturn + stockVol * z1
bondR  = bondReturn + bondVol * (STOCK_BOND_CORR * z1 + sqrt(1 - STOCK_BOND_CORR^2) * z2)
```
z1, z2 are independent standard normal draws from `gaussianRandom()`. The solver uses a deterministic
seeded PRNG (`mulberry32`) so identical market scenarios are reused across spending-level tests.

### pathLog Fields (per year per simulation)

**Core:** `age` (cash-flow period), `balanceAge` (ending-balance birthday), `startingBalance`,
`totalBal`, `rmd`, `totalWithdrawal`, `ordIncome`, `taxBill`, `effRate`, `spending`, `stockAlloc`,
`inflation`, `isSolvent`, `employeeContribution`, `employerContribution`

**Income sources:** `ssIncome`, `pensionIncome`, `partTimeIncome`

**Withdrawal breakdown:** `wdTaxable`, `wdPreTax`, `wdRoth`, `discretionaryWithdrawal`

### Tax Convergence Loop
1. Available cash (salary + SS + pension + part-time + RMD)
2. gap = totalNeed + iterationTax - availableCash
3. Waterfall: Taxable &rarr; Pre-Tax (by age) &rarr; Roth
4. Ordinary income from all sources
5. Taxable SS, IRMAA, federal/cap gains/NIIT/state tax
6. Converge only when BOTH tax and need are stable within $1 (max 100 passes; normal years break in
   3&ndash;5). The old hard stop at 5 passes left tax-heavy years underfunded &mdash; see the
   household-cash invariant below.

---

## Engine Learnings &amp; Pitfalls

### `totalWithdrawal` is DISCRETIONARY ONLY
It sums the converged `wdTaxable + wdPreTax + wdRoth` and does NOT include RMD. Total portfolio
outflow = `rmd + totalWithdrawal`. The `discretionaryWithdrawal` field (`max(0, totalWithdrawal -
totalRmd)`) is therefore **misleading** &mdash; it subtracts RMD from a figure that never contained
it. Do not use it for new features.

### RMD vs Discretionary Pre-Tax
RMDs are withdrawn first, separately, before discretionary withdrawals in the tax convergence loop:
`userPreTax = userPreTax_startOfYear - userRmd - withdrawals_converged.userPreTax`. `wdPreTax` is only
the discretionary portion beyond RMD.

### RMD Start Age Is 75 (SECURE 2.0, born 1960+)
`getDistributionPeriod()` returns 0 below 75. Distribution periods extend through 119 with an
explicit 2.0 for 120+, verified against 26 CFR 1.401(a)(9)-9 Table 2.

### SSA Early Claiming Is Tiered, Not Flat
First 36 months early: 5/9 of 1% per month (6.67%/yr). Beyond 36 months: 5/12 of 1% per month (5%/yr).
This formula lives in `calculateSSBenefit()`, `calculateSpousalBenefit()`, and
`calculateOwnBenefitAtClaiming()` &mdash; all three must stay consistent.

### SS COLA Must Be External Only
SS uses a single nominal growth mechanism: `* inflation` at the simulation loop call site. Internal
COLA would double-inflate, because the function is called every year with the same `baseFRA` (today's
dollars PIA). Pension and part-time income follow the same pattern.

### Salary Growth Is Per-Person and Independent of Inflation
`userSalaryGrowth` / `spouseSalaryGrowth` (fractions) compound each salary until that person retires.
Statutory amounts deliberately KEEP growing with inflation: contribution caps, compensation limit,
$150k Roth catch-up threshold. Absent params fall back to `lifestyleInflation` via `Number.isFinite`
checks &mdash; **not `||`**, since 0 is a meaningful rate.

### Part-Time Income Is Two Independent Channels
User channel (`enablePartTime` etc.) gates on the user's age window; spouse channel
(`spouseEnablePartTime` etc.) gates on the spouse's. Each partner's SS earnings test receives only
THEIR own earnings. Household cash and the logged `partTimeIncome` use the SUM.

### Pension COLA Is Per-Spouse
Two independent toggles: `enablePensionCOLA` (user) and `enableSpousePensionCOLA`. The simulation uses
`userPensionMult` and `spousePensionMult` independently. Most private pensions have no COLA; some
government/military pensions do.

### All Income Inputs Are Annual
Pension (`params.pension`, `params.spousePension`) AND Social Security (`params.userSS`,
`params.spouseSS`) inputs are annual. The engine applies no `* 12` anywhere; labels read "Annual SS
Benefit," and `calculateSSBenefit` is called with `params.userSS` directly. **Adapter
exception:** `mortgagePayment` and `monthlyRent` are entered MONTHLY and the engine multiplies by 12.
(A 2026-06-10 doc error claiming SS was monthly caused a real mis-entry &mdash; verify against
`collectInputs()` and the input labels, not historical docs.)

### Spending Contract
`spending` EXCLUDES housing and healthcare. `propertyTax` = property tax + homeowners insurance
combined. No spending is drawn during accumulation. Fixed mortgage is not inflated.

### Guardrails (V19.21)
- **The gauge is what the portfolio pays**, not the lifestyle budget: (lifestyle &times; multiplier +
  housing + healthcare + tax estimate &minus; net wages &minus; pensions &minus; part-time &minus; SS) &divide;
  start-of-year balance, floored at 0. Pre-V19.21 it was lifestyle &divide; balance, so 98% of the sample
  plan's cuts fired while the real draw was under the ceiling. Housing/health are computed BEFORE the
  guardrail block for this (pure reorder; they never depend on lifestyle).
- **Tax estimate = last year's `finalTax` &times; (1 + inflation)**, used only when last year's
  `guardrailTaxState` (who is working + whether a Roth conversion ran) equals this year's. Transition
  years (first retired year, partner retires, conversions start/stop) count no tax &mdash; an accepted
  one-year understatement. The first draft used `totalSalary === 0`, which zeroed tax for every year a
  partner worked and carried a conversion year's tax into the year after (found by the Fable review).
- **IRMAA estimate** is exact from the 2-year MAGI lookback once `i >= 2`; before that, last year's
  `irmaa` under the same state rule.
- **Raises are capped at 1.0** (they only win back trims; no-op raises aren't counted). Uncapped, the
  corrected gauge (~0% when income covers the budget) drove multipliers to ~2x, and the down-year reset
  then dropped spending 25%+ in one year in ~46% of futures. The capital-preservation reset is now inert.
- **Known, accepted:** when income covers most of the budget, one 10% step can cross both thresholds,
  so trim and win-back can alternate year to year (BACKLOG).
- **`guardrailMinSpending` (fraction) floors the multiplier on cuts.** At the floor, cuts stop and no
  trigger is counted; a path that still depletes fails honestly. Absent (legacy DOM app) = no floor.
  The floor applies to lifestyle only; housing and healthcare are never trimmed.
- **`guardrailMult` is logged per year**; the adapter's `guardrailSummary` (`cutShare`, `typicalLow`)
  feeds `cvGuardrailLine` on both layouts. `null` when guardrails are off.
- Unchanged by design: cuts persist until won back; a win-back needs rate &lt; the win-back threshold AND
  a grown balance; the block starts when the household's retirement spending starts (either partner;
  V20.0). The floor is relative to the plan AFTER any slow-go reduction.
- **Guardrails-off output must stay byte-identical** across any guardrail change &mdash; that was the
  V19.21 release gate (old vs new `compute()` JSON, 15 variants, 5,000 paths).

### Taxable Account Tax Drag Is Real
A 100% taxable portfolio with 60% gain ratio loses ~10&ndash;15% of every withdrawal to cap gains +
NIIT + state tax. For $1M taxable-only with $70k spending over 30 years, 0% success is correct.

### Param Name Consistency
`collectInputs()` is the single source of truth for engine param names; the adapter maps the
questionnaire onto its shape. Never invent param names.

### Data Consistency
A new simulation field must be propagated to ALL consumers: the `pathLog.push({})` in
`simulatePath()`, the `lastSimulationResults.paths` mapping, and every downstream view/adapter.
Deriving values instead of using actual simulation data causes mismatches.

---

### V20.0 engine contract (audit 2026-12-11)
- **RC1: Failure = unpaid obligation ONLY** (Cris "Success Option A"). `unfundedNeed` per year (spending +
  tax minus wages, income, RMD, withdrawals, net of payroll tax), latched as `everShortfall`/
  `firstShortfallAge`/`Amount`. A $0 balance alone is NOT a failure (`everDepleted` is now display-only).
  A windfall pays that year's unfunded need first (`windfallToBills`). Adapter `failedOf()` is the ONLY
  scoring test. Reserves: engine `retireStartBalance`, `reserveDepleted`; counts `startedAtZero`, `depleted`.
- **RC1 scoring display:** `successOf` = floor(solved*100/n) (integer math); verdicts, the 90% test and
  sensitivity read `successExact`. Never round a rate before comparing it to a threshold.
- **RC1 safe-to-spend:** only CONFIRMED figures reach the screen (`sustainableChecked`); `confirmedLimit`
  = confirm (step down) + climb (verify $1,000 more fails). Sensitivity material = 3+ pts OR verdict change
  OR `safeChangeOf` >= 5% (integer test). `sortSensitivity` sets alert priority.
- **RC1 background results** are tagged to their results object (`cvMergeExtras`); never merge in an effect.
- **RC2 safe-to-spend:** show the EXACT confirmed amount (`cvSafeAmt`), never compact or rounded (Cris
  2026-12-12). `climb` tests `SPEND_CAP` itself before stopping; a result equal to the cap is a lower bound
  (`sustainableCapped`, "at least"). `safeChangeOf(b, a, bCap, aCap)` never computes a % from a lower bound.
- **RC2 one "year below plan" definition:** `isCutYear` = `guardrailMult < 1` AND `lifestylePlanned > 0`, used
  by `guardrailSummaryOf`, `scoreAsync`'s cut flag and the golden pins. Never round the multiplier first.
- **RC2 sensitivity:** the score trigger is `scoreMovedExact` (integer test on counts); sort uses
  `deltaExact`. `rothAtSafe` = Roth check at the recommended budget when the entered one has no early Roth.
- **RC2 extras failure:** `cvExtrasNext` keeps figures confirmed before a failure (same plan only); every
  pending row has a final "Not available" state. Display reads `sustainableChecked` BEFORE `extrasError`.
- **RC1 year rows reconcile:** start + `investmentReturn` + contributions - (rmd + totalWithdrawal) +
  surplusBanked + `windfallBanked` = end; retired-year cash identity includes payrollTax and unfundedNeed.
  Tested over all fixtures (`tests/rc1-cashflow.test.js`).
- **RC1 tests are portable:** fixtures under tests/fixtures (RC2: each fixture's EXACT path is a .gitignore
  exception -- a new fixture needs its own line; wildcards are refused by a test), pinned
  V19.22 under tests/reference/v19.22 (SHA256SUMS), golden outputs need a logged reason to change.
- **SS:** earnings test uses each person's gross salary + `partTimeType: 'work'` income; withheld whole
  months credited back from FRA (ARF, `creditMonths`). Spousal = own (reduced) + PIA-based excess reduced
  at the spousal start age (later of own claim and worker filing). `determineSpousalBenefitRecipient`
  now returns `excessPIA`, `spousalStartAge`.
- **Pension COLA** compounds from max(start age, today), not year 0.
- **RMD** = prior Dec 31 balance (captured before the year's return) / divisor.
- **Tax:** age deductions reduce the ordinary income handed to ordinary + cap-gains routines only
  (not NIIT/IRMAA/taxable-SS/state). Senior deduction ends after 2028.
- **Payroll tax** (`payrollTax` log field) is a cash use, not a tax-bill item; `wages` stays net of
  contributions only. `userSSCovered`/`spouseSSCovered` (UI `jobNoSS`).
- **Early access:** `userElig`/`spouseElig` track Rule-of-55 money inside pre-tax; tiers: penalty-free
  pre-tax (oldest first), then penalized (10% x earlyShare: 1 under 59, 0.5 at 59, 0 at 60+), then Roth.
  Penalty is inside `taxBill` (`earlyPenalty`). `_rothEarlyWorstCase` is internal (sensitivity only).
- **Guardrails** gate on `retirementStarted` and read `startingTotalBalance`; win-back compares start
  balances. Guardrails-off output was byte-identical across S4->S5.
- **Adapter:** `successOf` never returns 0/100 unless exact; `extrasAsync` (background, sliced) confirms
  safe-to-spend at full count vs the unrounded 90%, adds the no-cuts figure, runs sensitivity
  (material = 3+ pts OR verdict change). compute() stays fast and returns `sustainableChecked:false`.
- **Speed:** a 5,000-path run is ~1.7s vs ~1.4s in V19.22 (measured, Node); accepted for accuracy.

### V20.2 engine contract (2026-12-24)
- **Working-year Roth conversions:** while everyone works, pay covers that year's ordinary tax, and only the EXTRA tax from
  the conversion (`iterationTax - conversionBaseTax`) is a gap for savings to fill, in the usual waterfall with the 10%
  penalty. Logged as `conversionTaxPaid`. `conversionBaseTax` is null in every other year, so nothing else moves.
- **`calculateYearIncomeTax`** is the one income-tax function: the loop's real bill and the no-conversion bill both use it.
- **Spousal excess** is reduced by the recipient's own delayed credits, to a floor of 0 (POMS RS 00615.694).
- **Never bank leftover wages.** V20.2 tried it (surplus including take-home pay once `retirementStarted`) and the release
  review killed it: spending starts when EITHER person retires, so banking made quitting early raise the score (27 to 99 when
  a partner left a $30k job at 51). `tests/v20-2.test.js` holds the line. The year table marks those years with a star.
- **Check direction across STAGGERED couples.** The random-plan check missed this. For any math change, also run "one
  partner works four more years" on couples with uneven pay: the score must not fall.
- **A what-if screen stores only what was changed there** (`draft` in CoverAdjust), never a copy of the plan. A copy turns
  into the old plan's figures the moment a file or another tab changes the plan.
- **The 35 fixtures contain none of these cases**, which is why the suite never caught them. They are covered by hand-worked
  figures in `tests/v20-2.test.js`.
- **Advice must be possible:** `MockEngine.ssWaitable` decides who can still wait for Social Security, for the cards, the
  suggested moves and the dials.
- **`PlanRefresh.findConflicts` also flags windows already past.** The boxes start at the sample's ages, so an older person
  who switches one on can get $0 of it. A new dated setting needs the same check.

### Tabs, storage and layout (V20.2)
- `CV_TABS` / `CoverTabs` / `CoverHeader` are the only navigation. The phone uses the first two tabs.
- `compassResultsReady` ('1' after a person's own plan has been on Results, '0' during a new plan) decides whether chapters
  show "See results". Never in the plan or a file.
- **Another tab's save is adopted, never overwritten** (`lastText` / `fromOtherTab` in `index.html`). Adopting writes nothing
  and re-dates nothing. The update flow applies its edits to the CURRENT plan, not the one it opened with.
- `onResize` acts only when the 769px line is crossed, and blurs the box first so a half-typed number is committed.
- `CVI_GRID` gives each box 190px or drops a column. Check 820px and 844px as well as 375px and 1680px.
- File status is recorded inside `CompassIO`, so any Save or Load button counts.

### V20.3 contract (2026-12-24)
- **Plan length has one rule:** `planEndAge(m)`, in `real-engine.js` and again in `plan-refresh.js` (which can't load the adapter);
  a test compares them. Anything that asks "when does the plan end" uses it, never `endAge`, which is only the plan-to age.
- **`coverPartner`** is true in DEFAULTS. A stored plan without the key reads as FALSE, except an untouched sample, which
  `normalizeParams` recognizes on the RAW object, and a plan for one person (so a partner added later is covered). Making it automatic for everyone was tried and rejected: people who had typed a
  later age themselves were extended twice.
- **`enableSpousalBenefit` is retired but still in DEFAULTS** (so a rollback reads it). `mapToReal` ignores it and sends
  true for couples. It has no control; the coverage test lists it as retired.
- **Required withdrawals in a year someone still works** are banked after the tax they cause (`kept`), capped by `cashLeft`, so
  bills come first. Never bank them before tax: a $12,000 job then scored worse than quitting it. Leftover PAY is still never banked.
- **What-ifs are ordinary runs with extra engine inputs** (`survivorWho/Age/Spending/Pension`, `ssCutPercent/Year`). They exist only in
  `survivorReal` / `ssCutReal`, run in `extrasAsync` after safe-to-spend, and are never stored or scored.
- **The survivor row has its own end age** (`survivorCases` returns `endAge`): the year the one left reaches the plan-to age, whatever
  `coverPartner` says. A survivor check starts at 60 at the earliest, waits while pay is over the earnings limit, and its age
  cut is fixed for life when it starts; the 82.5% cap comes after that cut (POMS RS 00615.320). `tests/v20-3.test.js` checks it
  against a separate calculation.
- **`touch()` also starts tracking by itself** when someone edits the sample or adds a partner (or switches rent/own) in a plan that
  isn't tracked. "They're right" stores the list, never null, or a partner added later counts as real.
- **`lifelongIncome`:** pension-type ("other") income typed to an end of the plan (or the year before) is sent to the engine without an end, so
  it lasts through a longer run. Any other age is a real end: income to 95 in a plan that runs to 104 stops at 95. It never changes a plan that ends at `endAge`.
- **Show an age past `endAge` with the partner's** (`cvAgeBoth`).
- **The "wait until 70" move carries `claim`**: the exact ages it scored. Buttons and dials must use it, not assume "both".
- **`userJobDraw` / `spouseJobDraw` are display only.** Blocking that money was tried and gave perverse scores.
- **Example tags** come from `compassTouched` (a list of keys; null = not tracked), never from the plan. A saved file carries the open ones as
  top-level `examples`, beside `params`, and `touchedFromFile` reads them back. A new
  box holding a personal figure needs `ex="key"` on both layouts and an entry in `plan-refresh.js`.
- **`compassWhatChanged`** holds the "New in this version" notes for a plan saved before V20.3. `whatChanged` returns nothing when no
  score rule applies, and a sweep of 1,100 random saved plans found no unannounced change. (Use `mulberry32` for sweeps: a simpler generator
  repeated the same households and made the count look bigger.) A future score change needs its own id here.
- **Refused numbers:** `NumericEntry.noteRejection/takeRejection` stop the next move once. Any new way to leave a screen needs the check.

### V20.4 contract (2026-12-25)
- **`mortgagePayment` is the WHOLE house payment** and `paymentIncludes` ('yes' | 'no' | 'ask') says whether property tax and insurance are
  inside it. Only `loanPart(m)` (adapter) turns that into the engine's fixed `mortgagePrincipal`; `propertyTax` stays yearly and goes on for life.
- **A stored payment without the key reads as 'no'** (the old box asked for principal and interest only), so no saved plan moves. With no
  payment it reads as 'ask'. 'ask' is counted like 'no', and `findConflicts` asks on Results.
- **`compassPaymentAsk`** ('1' while the stored payment isn't answered 'no') lets V20.4 ask again after V20.3 has saved over the answer. Never in
  the plan or a file. Back it up with the other keys before live testing.
- With 'yes', a higher tax bill means raising BOTH the payment and the yearly cost; raising one shrinks the loan. Any copy about it must say so.
- **`examplesLeft` marks `healthcare65` as `typical`.** `plan.left` leaves it out (no "isn't yours yet", no "nearly done"), `plan.isExample` keeps the
  tag on its box. A new example that is a fair figure to leave alone gets the same mark; made-up household numbers never do.
- **`keep: true` on a conflict** means a person can say the amount is right (`compassKeptAmounts`, `{ setting: amount }`, never in the plan or a file).
  Screens use `openConflicts`. Only for questions, never for settings that can't be right.
- A file of changes being tried is remembered under its own session key (`compassLastTriedJSON`), so the untouched plan doesn't read as unsaved.
- `mortgageLastAge` is in `EXAMPLES`, shown only with a payment (kind 'mortgage').
- **`HEALTH65` (typical 3,600, medigap 6,800)** lives in `real-engine.js`, with its sums and sources, and again in `plan-refresh.js` (a test compares
  them). Out-of-pocket costs there are medians, never averages: a few very large bills skew them. Premiums are current averages (CMS, KFF). Build both
  figures the same way; the study's own totals rest on 2020 premiums. `PART_B` is now only for the note about costs below the premium.
- **Changing the sample's health cost needs three things:** the new figure, the outgoing one in `EARLIER_SAMPLE_HEALTH65`, and a new `SAMPLE_MARK`. The
  mark used to be the Part B year, so a second change in one year would never have reached browsers that had done the first.
- **Load asks through `CompassIO.replacesPlan`**, which needs `_own` and `_current` from the app shell on every render. Every Load goes through
  `pickPlanFile`.
- **A save message is tied to the plan AND to whether it was a draft.** Without that, "your plan here is still the old one" stayed up after Publish.
- **`NumericStepper` measures its amount** (`cvAmountFit`). Check 195px and 260px (a phone at 200% and 150%) after any change to a box or a header.
- **A mixed set of files:** the old `compass-cover.jsx` with new files needs one reload on a phone; the plan is kept.

### V20.5 contract (2026-12-26)
- **`healthEach` false = the two old amounts for both people.** Every plan saved before V20.5 and the sample read as false, so none moves. True = costs come from
  `healthCosts(m)`: one amount a year per person, sent to the engine as `healthByYear` / `spouseHealthByYear`. `null` there = the flat path, unchanged.
- **`healthcare` / `healthcare65` mirror the averages when `healthEach` is true** (rebuilt in `normalizeParams` every time), only so that V20.4 opens the plan close to
  where it was. Never read them for the math of an answered plan.
- **`healthKind(people, who, year)` decides what covers someone in one year;** `healthPremium` prices it. The teacher's own age sets both teacher prices, also for the spouse.
  A job plan ends when its worker stops. The screens group those yearly amounts into ages; they never work out a price of their own.
- **`healthForNew(prev, next)` runs at the `setParams` boundary for a new plan only,** and must not move the score of an edit that isn't about health. Try Changes
  uses `healthNewBase`, so a tried score equals the published one.
- **Unanswered (`ask`) counts the full price** and Results says so (`CoverHealthOpenNote`). It never blocks finishing a plan.
- **Premium help is opt-in** (`healthIncome` null = none). Never count it by default and never promise it: one dollar over the limit ends it. `results.helpPlan` is the income the
  plan itself makes in those years (middle outcome, gains included); `cvHelpNote` speaks up on Results when it doesn't fit the typed one.
- A typed amount (`healthBefore`, `healthFrom65`, and the spouse's) wins over the estimate for that whole stretch. `null` = the estimate; 0 is a real amount.
- **`compassHealthAnswers`** holds the answers beside the plan (`PlanRefresh.healthAnswers`), because V20.4 drops settings it doesn't know. `readStoredPlan` puts them back only when
  the plan has no `healthEach` and still holds the same two amounts and ages. Never in the plan or a file. Back it up with the other keys before live testing.
- **A plan taken from another tab is never written back** (index.html, `fromOtherTab` holds the very object taken). Two versions open at once would otherwise correct each other for ever.
- Someone the plan ends for before they stop work isn't `early`, and their `before` is null. Guard for null.
- Anything in `computeMoves` that changes an age must also take that age's `healthByYear` lists.
- `CompassIO._healthBefore` ("Put them back") lives in memory only and is cleared when a different plan arrives.

### V20.6 contract (2026-12-26)
- **`cvStateTaxFact`** is the state tax line on Results (a row in `cvGlanceFacts`, both layouts). 0% is information, never a conflict or a question. It says "if your state taxes retirement income": the engine
  taxes withdrawals and pensions at this rate, and some states with an income tax leave those alone.
- **`yearlyRentNote`** ($5,000 and up) is the one rule for a yearly rent in the monthly box: `cvAskYearlyRent` under the box, `monthlyRentYearly` on Results. A "No" covers rents within a
  quarter of it (`isKept`); every other kept amount is asked about again when it changes. `ask.period` sets the words of the "No" button. `aboveMax` is what a box adds when a number is refused for being too big.
- **`useAimedBox` lands a box taller than the screen on its top** and puts the focus on its first answer (`data-hrecap`, `data-hcard`), never on a number far below: a phone scrolls to whatever has the cursor.
- The button on Try changes is "Keep" (V20.14; it was "Use this as my plan"). Nothing on screen says "publish" (tested).

### V20.7 contract (2026-12-27)

- **One plan, two views.** `short-start.js` (data and rules, plain JS, tested in node) and `short-start.jsx` (screens, one set for both layouts) write the settings the
  eight chapters write, with the same limits (a test compares them). A new setting needs a place in STEPS, ITEMS or ELSEWHERE, or the coverage test fails.
- **Which view opens:** `compassNumbersView` ('short' or 'all') if set; otherwise the chapters for a plan from before V20.7 and the short path for a new one. Never in the plan or a file.
- **Marks** in `compassTouched` for a plan begun on the short path: `short`, `q:pension` / `q:spousePension` / `q:tax` (answered), `u:...` ("Not sure"). A question is open until its mark
  is there; its answer is the amount (0 = no). "Yes" fills in our example and says so through `CompassIO._filled`, because the same amount typed in the chapters is theirs. A file carries the open ones, `short` and `u:` in `examples`. `touchedFromFile` marks only what was on screen.
- **Next waits** for a box with `need`, and in a new plan for an amount that looks monthly in a yearly box. Every wait has to be answerable in the panel above Next.
- **Points** come from `ScorePool`: `scoreAsync` in up to three workers (`score-worker.js`, same `?v=` as the page), or on the page when workers fail. Each asker passes itself as `who` and
  drops only its own requests; a shared "clear" froze the list for good. A score that can't be worked out has to end as "couldn't", never as waiting.
- **A detail is a patch**, laid over the plan as it is when it's stored (another tab can change it meanwhile). `opening` / `change` / `trying` / `patchOf` in that order.
- **Undo** restores the plan exactly and its marks as they were, plus any added since the change landed (`CompassIO._restore`), past `healthForNew` and `syncPriorWages`. `CompassIO._seen`, `_did`, `_was` are in memory only and end with the plan.
- Results never says points for a sum of details. Details under 3 points are "you can skip".

### V20.18 contract (2026-12-31)

- **`results.outcomes` / `MockEngine.outcomesAsync`** count how simulations end: `plan`, `cuts`, `goal`, `out`. They read the score's own test and never feed a score. `outcomes` is null when the plan had an automatic cut: whether a cut made the difference takes a second run on the same seeds (ScorePool kind `split`).
- **`plan` (green) means it would last WITHOUT cuts, not that there were none.** In the runs themselves most of green can have been cut (72% green, 31% never cut in one plan). So its words say "would &hellip; without automatic cuts", and `often`, the sentence with how often cuts came, stays on the page and never only behind the (i). `cvGuardrailLine` steps aside when it does.
- **`PlanChanges.bar` returns null when its counts aren't the ones behind the score.** Then, or when the pool fails, `NoBar` shows V20.17's sentence. Green + amber = the score, all parts = 100, by rounding down like `successOf`.
- **The amount in the amber row** is the typical cut among the simulations that needed it (`cuts.less`), not `medianCutDollars` over all that had one. Heights are each group's typical leanest year.
- **The share beside it (V20.19) is `cuts.part`,** each year's cut against that year's own planned amount. Never work it out from the dollars: a plan whose spending drops later has two planned amounts.
- **The guard line at the top of `results-page.jsx`** is matched word for word by `tests/v20-14.test.js`: add new checks at its end.

### V20.17 contract (2026-12-30)

- **`leans(p, x, peek, ask, never)`** is the one answer to "is this plan at 90% only because of automatic cuts" (together, unrounded). null = still to come, `failed`, `on`. `never` = no simulation had a cut, so there is nothing to check. `leansAlone` asks the same for the one left alone.
- **`status(L)`** is what stands in place of On Track. Any new place that prints a plan's verdict word goes through it, or `cvUseLean` away from Results. Until it's known, or when it failed, nothing says On Track or "even in rough markets".
- **`plain(...)` true = every score on Try changes is without cuts** (the plan, each row, what's on now, the picture), and the page says so. One basis for the whole page, never a mix, and no second score beside a row. The `cuts` change is hidden there, because it can't move those scores. The line `bareLine` isn't needed there. The plan's own scores can land after the tried plan's, so nothing may read `was` before it's there. A check without cuts that fails never blocks Keep.
- Elsewhere on Try changes the word under a score is `wordFor`; on the page about the second score, `deathWords`.
- **`cutsLine`** uses the TYPICAL cut (`medianCutDollars`), not the deepest (`typicalLow`), and says "most simulations" or "most of retirement" only when it's over half.
- **Names (Cris, 2026-12-30):** "when savings are stretched", never "after bad years": with steady markets a plan can still cut in every simulation (tested). "Without automatic cuts", never "without cutting back". "Depends on cutting back" stays. ("What if we don't cut back?" gave way to the bar in V20.18, Cris 2026-12-31.)

### V20.16 contract (2026-12-29)

- **No advice on the strength of automatic cuts** (Cris, 2026-12-29). For a plan that uses automatic cuts, anything Compass suggests on Results that spends more or stops work sooner must stay at 90% or more with cutting back turned off, for both of a couple. On Try changes, the list asks for more (`easy`) only when the plan itself `holds`, and a row that `asksMore` and wouldn't hold says so, once: not when what's on now says it already. Under 90% too (Cris, 2026-12-30): `far` is the amount without cuts, and `help(...).bare` is the one sentence under the suggested set when it reaches 90% only by cutting back. No second score beside each row: that was considered and turned down as too much to read. The sentence is always about the score above it: the couple's, or the one left alone's where the list is about them (`bareAlone`); where the page has just spoken of the one left alone, it names the couple (`speaksOfOne`). `PlanChanges.bare(p)` is that plan, `holds(plan, ...)` the test (null = still to come, and nothing is offered until then; failed = not offered). `room` uses `sustainableSpendingNoCuts` and never falls back to the other amount.
- **`cuts: true` from `room`** = the plan is at 90% only because it cuts back. Its own sentence, no amount.
- **`bareLine`** on Try changes is said only at 90% or more, and only when the plan already cuts back (`counts`); a change that turns cutting back on has its own note. Keep waits for it (`canKeep`), but a check that fails doesn't block Keep: the score is real, the page says what it couldn't check, and there is Undo. Cris agreed, 2026-12-30.
- **"Recommended" and the leading "Safe to spend"** are the amount without cuts. The with-cuts amount may stand beside it, named.
- **A plan with cuts off takes none of these paths** (tested): same words, nothing extra worked out.

### V20.15 contract (2026-12-28)

- **The second score stands once** (Cris, 2026-12-28: "we're focusing on it way too much"): `SecondBlock` on Results. No other row, column or list may print it. The exceptions are a detail's own page (`PairScores`), the note after an edit when it fell or is all that moved, and the lines below. This replaces "ranked by both" in the V20.10, V20.11 and V20.14 contracts.
- **`PlanChanges.main(x, was)`** is the one score a list speaks of: the score together, or the one left alone's when `weak(was)` (the two of them at 90%, the one left not). Ranking, bars, "Even together" and `overlap` all read it.
- **`hurts` / `hurtLine` / `leftLine`** are the only words about the one left alone beside a change. They name who died (`T.when`) and compare a person with their own case, never with the other one's.
- **Results never suggests a change that `hurts`**, because it doesn't show that there. `help().held` says one was left out.
- **`overlap`** is said only when the joint gain is smaller than the sum as shown AND in truth, and never for a list told in ages.

### V20.14 contract (2026-12-28)

- **Two pages, both layouts:** `ResultsBody` and `TryChanges` in `cover-app/results-page.jsx`. `CoverDesktop` puts them side by side from 1000px (`cvUseWide`), one tab each below that; `CoverMobile` gives each a tab. A change to either page is a change to both layouts. If a file is missing or old, nothing is defined and both layouts show `cvOldFiles` ("Reload the page").
- **Rules and words** are in `cover-app/plan-changes.js` (plain JS, tested in node: tests/v20-14.test.js). It scores nothing: `judge(plan, peek, ask, pair)` reads ScorePool and asks for what's missing. (Ranked by the lower score until V20.15.) Nothing shows until both scores are in.
- **What's being tried** is `tried` in index.html: `{ on, from, set }`, change ids and amounts, never a copy of the plan and never stored. A change goes when the plan's own number for it changes (`prune`), all of them when the plan is about someone else. `TryHost` (inside `CvPlan.Provider`) holds the note about it across screens. `planOf` must equal what the setParams boundary stores (tested). Only Keep writes the plan, and only onto the plan it was tried on.
- **One number, one meaning.** The picture ends at the score. Under a score of 20 (`LOW`) the whole list speaks in ages, all for the same share of the simulations (`help().share`), never a mix.
- **Cutting back when savings are stretched** and **spending less later** are never among the suggested three. They ask people to live on less, so they stand under "Other ways" with what they mean.
- **Not used by the screens any more:** `MockEngine.computeMoves`, and the lists in two-scores.js (`changes`, `movesTitle`). They stay for now because tests and `short-start` rules lean on them.

### V20.13 contract (2026-12-28)

- **Words (Cris, 2026-12-28):** "the money runs out", simulations, percentages. Never futures, "of 100", "expenses go unpaid" or "paycheck" on a page (tested). Differences stay "points".
- **Every number near the score is the score or comes from the same runs.** `results.lasts` (share by age) ends at `outcomeCounts.funded`; `PlanChanges.scoreLine` and `cvDangerLine` may not work out a share of their own.
- **"Savings are gone"** holds because a bill only goes unpaid once savings are at $0. `savingsLeft` marks the one exception, a partner still at work and saving. Starting with $0 has its own words.
- **`cvInToday(pc)`** turns the whole paycheck object into today's dollars by one factor. Give it to a screen; never mix its parts with the raw object's.
- **`need` with `first: 1`** (pay, savings, Social Security) holds Next only until the plan has been on Results. A saved plan is never held.
- **`ssEstimate`** is never used unless someone asks, and stays marked (`u:ssBenefit`, `u:spouseSS`) until another amount goes in. `SS_EST` is part of the yearly refresh.

### V20.12 contract (V20.14 replaced the phone's own try page: read its contract first)

- **One record.** What a phone tries is index.html&rsquo;s `tried` (V20.9), written by `cvTriedKeep` and read only through `cvTriedNow`: dials, never a copy of the plan. No second store: the two layouts would then disagree when a phone is turned sideways.
- (V20.14 replaced both files, see its contract.) **Rules and words** were in `cover-app/phone-try.js`, screens in `phone-try.jsx`. Neither scores anything. Every use in `cover-mobile.jsx` is behind `trying`, which is null for the sample and when a file is missing.
- **`PhoneTry.planOf` must equal what the `setParams` boundary stores**, `healthForNew` included, or the page promises a score Keep doesn&rsquo;t give. A new step at that boundary that these dials can set off needs the same line there.
- **`words` reads the dials, not the suggestion,** because a dial moved on a laptop can hold any value. Titles must stay the ones the other lists use (tested). Only the detail line differs from `computeMoves` / `changes`: it never says &ldquo;and your partner at 54&rdquo;.
- **Cream is saved, dark is being tried.** Don&rsquo;t show a tried score on cream, or a saved one on dark.
- **Each person against their own score** (`T.sides`), so a third row shows when the harder case changes hands.
- **Anything on Results that writes straight to the plan** and could be mixed up with a try goes through `trying.block`, as `ShortResults`&rsquo; `onHold` does, or is hidden meanwhile, as `CoverChangedNote` is.
- **`CompassIO._arrived`** counts plans that came from a file, a new start or another tab. What belongs to one plan (the &ldquo;no longer being tried&rdquo; note, &ldquo;another 10%&rdquo;) ends when it moves. Comparing ages isn&rsquo;t enough: an older file of the same people matches. Every `setTried(null)` in index.html goes with it.
- **The phone&rsquo;s Results `<main>` is `position: relative`** on purpose: hidden words for screen readers are `position: absolute`, and without it they make the whole screen slide, tabs and all. jsdom can&rsquo;t show this, only a real browser.
- **An earlier Undo&rsquo;s receipt survives a try.** Its button is the only way back, so its words change instead.
- **Keep checks inside the updater** that the plan is the one on screen, because another tab&rsquo;s can arrive in between.

### V20.11 contract (2026-12-27)

- **`pensionLeft` / `spousePensionLeft`** (0-100, or null) = the share of that person's pension and "other" income that goes on when THEY die. null = "Not sure" = `SURVIVOR.pension`, said to be a guess. Only `survivorReal`
  reads them, one per death, so `engine.js` needed no change and the first score can't move. It takes one share for a person's pension and other income together: splitting them needs an engine change.
- **`MockEngine.goesOn(m, who)`** is the one answer to "is there anything to ask, what is it, and is the share theirs". The question, the sentences and the guess note all read it. null when that death isn't tested or the income never pays in that check.
- **The share is of what's PAID with that choice**, the amount the pension box asks for. Military 55% and federal 50% / 55% are of the amount before the cost, so `LEFT_HELP` says 59%, 56% and 61%. TRS and company shares are of what's paid. Keep the two in step.
- **`leftAfter(prev, next)`** at the setParams boundary drops an answer when the KIND of income changes, rent that starts or stops reaching the death included. The preview of a detail goes through it too (`stored` in short-start.js), so the points shown are the points saved. Edits only: never a file, a new plan or Undo.
- **`compassPensionLeft`** keeps the answers beside the plan, because an open V20.10 tab drops the two settings when it saves. `readStoredPlan` puts each back only for the same people and that person's same income.
- **`PensionLeft`** (short-start.jsx) is the one question for the short path and both chapter layouts. Next never waits for it. "Another share" stores null until a number is typed (NumericStepper takes the value '').
- **`TwoScores.details`** ranks by size of change to the LOWER score (up or down), then by both. Nothing is filtered out: a detail is a fact about someone's life, not advice, so `rank` doesn't apply. `sides` compares a person only with their own case;
  was or is null = that death isn't tested in that version of the plan.
- **The guess note speaks for either person** (`halved` of any case), and `since` names whoever's score moved, not whoever is in the box.
- **`score-worker.js` says `shares: true`.** The pool drops a worker that doesn't, because an older copy would score every pension at half without anyone knowing.

### V20.10 contract (2026-12-27)

- **Rules and words** are in `cover-app/two-scores.js` (plain JS, tested in node); the screens in `two-scores.jsx`, one set for both layouts. The math is `scoreAsync` and `survivorAsync`: neither file scores anything.
- **The second score is `survivorCases`' harder case** by the unrounded rate, first on a tie: the figure `extrasAsync` has in `whatIf.survivor`. `noSurvivor` skips it there when the page has it already.
- **`TwoScores.read(plan, first, peek, opts)`** is the one answer to "what does this couple see". It asks for nothing itself: what isn't known goes on `want`. `moves` stays null until every change has both scores, so the order never jumps.
- **`changes()` must match `computeMoves`:** same changes, words and patches (tested). A couple's screens never call `computeMoves`; one person's still do. Change one, change both.
- **`rank`:** a point on either score earns a place; anything that leaves the lower score lower than today is out, of "all together" too; the highest lower score comes first.
- **The harder case can change hands** after a change. Compare a person only with their own case today (`now`, `change`, `turned`), never the new harder case with the old one.
- **Never reassure past the lower score.** `blurb` and `headline` speak for both, and say "still working out" while the second isn't known. A line about the first score alone says "together" (`cvPair(params)` tells you when).
- **A card on Results stages its own `patch`** (`stageLever` is an object for couples, an id for one person).
- **`ScorePool` has kinds:** `'left'` = the list of cases, anything else = one score. Keys are apart, and a non-list answer to `'left'` is a failure (an older worker file).
- **Nothing is defined when a neighbor file is missing or old** (the guard at the top of `two-scores.jsx`). Everything else checks `window.useTwoScores`, then falls back to the page as it was in V20.9.

### V20.9 contract (2026-12-27)

- **What's being tried lives in `index.html`** (`tried`), in memory only. `cvTriedKeep` stores the dials moved, what the plan said for each, and whose plan it was (`cvTriedOn`), never a copy of
  the plan. `cvTriedNow` is the only reader. Cleared by a file, a new plan and any plan adopted from another tab (`sync`); `cvTriedPrune` runs on every plan change, so a dropped dial can't come
  back. An old plan's figure must never look like a draft: a new way for a plan to arrive must clear `tried`.
- **`held` and `card`** in that record are the dials already moved when a Results card added its own, and the card's. Together they drive the "already trying" line, which must be true whenever it shows.
- **`MockEngine.retirePatch(m, age)`** is the one answer to "what changes when you retire at this age": both dates when the partner has no pay, you do, and the dates match. The card, the lever, the
  dial, `combinedPatch` and "Use this as my plan" all go through it, so the points promised are the points given (except `combinedPatch`, which leaves out your own Rule of 55, as in V20.8). The short path's `settle` is the same rule. The chapters move one date.
- **Percentages of futures:** `coveredText` rounds down like `successOf`; `unpaidText` is the rest of 100, and "Used up savings" uses it too. `shareText` is for shares that stand alone.
- **`sageInk`** is the green for small text; `sage` only from 24px up. The test reads every file for this.
- **`engine.js`** has one changed line since V20.8: the old page's dark-mode read is in a `try`. No math.

### V20.8 contract (2026-12-27)
- **Four questions, never math.** `zeroHomeCostNote`, `yearlyPaymentNote`, `monthlyYearNote` (pay, from `PAY_MONTHLY_MIN`) and `monthlyPensionNote(value, p, key)` in `plan-refresh.js` are the only rules; the boxes, the panel above Next, Results
  and Update my numbers all read them. A box shows a question through `ask` (`cvAsk...`), so `conflictNote` skips anything with `keep`.
- **`homeCostNone` lives in `openConflicts(p, kept, plan)`, not `findConflicts`.** The sample and every new plan start at $0, so only the marks beside the plan (`isSample`, `isExample`) tell our $0 from theirs. Pass `plan`, or it is never raised.
- **An ask with `type: true` has no amount to offer:** its button puts the cursor in the box. `right` is the wording of its other button. `plan.keep` on a box that still holds our example also makes it theirs.
- **A pension above $5,500 needs a sign** (`careerPension`), because about 3 in 10 real pensions are $5,500 to $16,666 a year (SSA table 6.A1). Don't raise the plain limit. A caller that passes only the amount gets the old $200 to $5,500 range.
- **No question about a number that is still our example** (`isExample`), in the box, at Next or on Results. "Yes" to a pension puts in $12,000, which looks monthly by the new range. The $0 home cost is the one exception, at Next only.
- **Update my numbers keeps its answers in `said` until `commit()`.**
- **Every "Yes" goes through `cvUseAmount`,** which also keeps the new amount. Without it $1,200 a month became $14,400, was questioned again, and a second Yes stored $172,800. A new ask needs `fixed` as well as `apply`.
- **`later(f)` in `short-start.jsx`:** once a plan has been on Results, the new questions don't hold Next. `BOX_CHAPTER` names the page in Results notes; `relabel` turns it into the short path's.
- `KEPT_NEARBY`: a "that's right" on rent, house payment, pay or a pension over $5,500 covers a quarter either way. The other boxes ask again when the amount changes.

### Yearly figures refresh (V20.1; repeat every fall)

**When.** SSA publishes in October, the IRS and CMS (Medicare) in November. Ship before January 1 so the reminder and
the figures arrive together, then recheck for a late law change in early January.

**What to change, all to the same new year:**
1. `engine.js` top block: `MODEL_BASE_YEAR`, deductions, brackets, capital-gains lines, plan limits, SS wage base and
   earnings limit; and the two threshold and surcharge tables in `calculateIRMAA` (surcharge = Part B + Part D adder).
2. `real-engine.js`: `PART_B` (year, monthly, annual) and `HEALTH65` (rework its sums; copy it to `plan-refresh.js`). **Add the outgoing typical cost
   to `EARLIER_SAMPLE_HEALTH65` and change `SAMPLE_MARK`**, or every stored sample plan turns into a "personal" plan.
   `PlanRefresh.readStoredPlan` then moves an untouched sample once per browser (`compassSampleYear` holds the mark already applied).
   The guide under the box (`HealthNeeds`) and the cards (`HealthCard`) also type a drug-cost cap and its year.
   **`HEALTH` and `AGE_CURVE` (V20.5)**, each line from the source named beside it: `bills` (Wharton median, brought forward; the other levels
   are our estimates), `military` (TRICARE costs sheet), `teacher*` (TRS-Care premiums; trs.texas.gov), `job` (MEPS), `school` (TRS-ActiveCare Primary, San Antonio region, spouse less employee only; new rates each summer), `buyAt40` (KFF average
   benchmark premium), `advantage`/`medigap` (as in `HEALTH65`), `poverty` (HHS, the year BEFORE coverage), `helpBands` (IRS Rev. Proc.). The age
   curve is federal and rarely moves. Recheck that premium help still ends at four poverty lines. `tests/v20-5.test.js` types these again.
3. Typed years: three help entries in `retire-ui.jsx` (static text, checked by a test), and two issue labels (desktop page
   foot, phone Results header).
   The after-65 note, the opening-screen reminder and the falls-behind notice read the year themselves.
4. Leave alone unless the law changes: NIIT, Additional Medicare Tax, taxable-SS lines, senior deduction (ends after
   2028), RMD table. The top IRMAA line is fixed by law until 2028, then starts rising.
5. `OLD_LAW_GROWTH` in `engine.js` (V20.3): its numerator is the new 35% joint line. That moves every `*_PRE_TCJA` table; a
   test fails if it is missed.
6. `SS_CUT` in `real-engine.js`: the cut and first year come from the Trustees Report (each spring). The 2026 report says 78%
   payable from late 2032. The row's sentence reads the values itself.

**How to prove it.**
- **Swap-back gate:** put the old figures back into the finished build (engine, `PART_B`). The PREVIOUS release's own
  test files must all pass, and the full `compute()` output must match it exactly on all 35 fixtures. Then only
  figures moved.
- Type expected values from the official documents, never from `engine.js`. `audit-statutory.test.js` also rebuilds
  the IRS base-tax column and the CMS surcharges, which catches a mistyped cap or rate.
- Pinned results change only with a logged reason in `tests/golden/audit-v19.22.golden.js`. The log is a chain: each
  entry starts where the last one ended.
- A test plan sitting on a threshold can flip for a good reason (V20.1: G3 went from 6.007% to 5.999% of a 6% trigger).
  Work it out by hand before touching the test.

**Reading the effect:** a plan's gain from new figures is mostly timing. New tax lines meet costs typed in last year's
dollars, so 1-point gains tend to vanish once every amount is brought up to date (measured on fixtures 06, 12, 23, 27).
Don't present them as the plan getting better.

### Yearly update reminder (V20.1)

- Rules live in `plan-refresh.js` (`yearlyReminder`, `yearlyNoteFor`, `readYearlyNote`, `figuresBehind`), wording in
  `CoverWelcome`. Always the device's LOCAL year: December 31 evening in Texas is already January 1 in UTC.
- "Done" is a year in its own key, `compassYearlyDone`, never in the plan or a file. The edit stamp can't be used: any
  single edit moves it. The note is written once, at first launch or file load, from the plan's last-edit year (in
  December, the current year), so later edits can't mark the year as done.
- A stored year or an edit date later than this year is ignored: someone previewing the reminder with the clock moved
  ahead would otherwise switch it off for the real January. If the note can't be saved (full storage), the year just
  worked out still counts for that visit.
- Done means: finishing "Update my numbers" with either last answer, "Already done this year", or a new plan. Opening the
  plan does not count (people tap it just to get in), and neither does leaving the update early.
- `engine.js` sets `window.COMPASS_FIGURES_YEAR` because a top-level `const` is not on `window`.

## Adapter &amp; App Architecture Gotchas

- **`normalizeParams` runs at the single `setParams` boundary**, so displayed == persisted ==
  saved-file == `results.params`, always. It must stay idempotent (tested).
- **Migration triggers must check the RAW object, not the merged one.** Plans merged over `DEFAULTS`
  arrive with new keys already present (as `false`, `0`, etc.), so `=== undefined` on the merged
  object never fires. Check `raw.<key>` instead. This bit V19.10 and was designed around in V19.18.
- **A migration that can't tell "old" from "typed" does not belong in `normalizeParams`** (V20.1). It runs on every edit
  and again inside every calculation, so the sample-plan move first shipped to review there overwrote a typed $2,435 and
  gave a different answer the second time. Run it once, where the stored plan is first read, behind a marker. Test what
  the app does: normalize twice.
- **A failed read must never become a write** (V20.1). The first render falls back to the sample when the stored plan can't
  be read, and the mount write then saved that sample over the plan. A release can hand a browser one old file among new
  ones, and that was enough. `readStored` falls back to the plain read, and an unreadable plan skips the first write.
  Before a release that touches reading or saving, open a stored plan with each file swapped for the previous version.
- **The app re-saves a migrated plan on first load**, so a stored plan grows after a migration
  release. Expected, not a bug.
- **Scoring reads `everShortfall`, only through the adapter's `failedOf()`.** A year with an unpaid
  bill is a failure even if the balance later recovers. A $0 balance alone is not (V20.0). The engine's
  own `everDepleted` only records that savings hit $0 and is for display. In the adapter's
  `medianDepletion` and year-table results, the field named `everDepleted` is already set from
  `failedOf()`, so banners read that one, never the end-state `depletionAge`.
- **Shared builders exist so desktop and mobile cannot drift**: `cvGlanceFacts` (glance rows),
  `CV_CHAPTERS` + `CV_PRIVACY_NOTE` (wizard copy), `cvQualifyingMoves` (which moves are shown),
  `computeMoves` (move deltas). Add to the shared builder, never to one layout.
- **Percentages: the UI-level `params` object holds whole numbers** (inflation 2.5); the `/100`
  conversion is the adapter's job in `mapToReal`. Reading `results.params` for display shows 0.025%.
- **Responsive breakpoint is 769px**, app-wide, one switch point.
- **Anything that opens from an icon must be checked at 375px** (V20.1). `InfoTip` always opened rightward, and phones clip
  what runs past the edge with no way to scroll to it; `infoTipShift` now slides it left. The page itself never got wider,
  so a "no sideways scroll" check can't catch this. Open the thing and measure it.

---

### Linked settings (V19.22)
- **`PlanRefresh.findConflicts(params)` is disclosure only.** Six contradictory pairs (part-time end &lt;
  start, you and partner; Roth end &lt; start; windfall age &lt; current age; slow-down age &lt; retire age;
  guardrail win-back &ge; ceiling) are flagged; nothing is auto-fixed and `normalizeParams` is untouched,
  so stored plans keep their results. Reads UI-level params (whole-number percents).
- Each conflict carries `field` (the param key of the box to fix). Inline notes go through the `note`
  prop on `CField` / `MStep` (keyed by param, NOT by the FIELD_INFO `field`, which partners share);
  Results uses the shared `cvConflictNote` / `CoverConflictNote` on both layouts.
- **A rising glide path is allowed on purpose** (Cris, 2026-11-10): "Stocks by end" max is 100, not
  "Stocks now". Copy that describes the glide path must branch on direction.
- Fixing a broken pair: the stepper's +/&minus; clamps to the box's min, so one tap repairs it.

## Shipped Accuracy Disclosures

These are known, deliberate limits currently live in the app. Don't "fix" them silently.

- **Safe-to-spend shows only CONFIRMED figures (V20.0).** The fast sample estimate is never displayed:
  the screen says "Confirming&hellip;" until `extrasAsync` confirms the exact amount at the full path count,
  and "None" when no level passes the 90% test. A figure at the $2,000,000 search cap reads "at least".
  (Pre-V20 it was a "~" estimate; that bullet is retired.)
- **The user's age does not advance on its own.** `currentAge` is a stored number, not a birth date,
  so a plan reopened two years later still plans from the age last entered. Deliberate: deriving age
  from a birth date would move the floor under six dependent fields (retirement age, windfall age,
  part-time start, mortgage payoff, Roth conversion start, and the spouse equivalents) and silently
  clamp values the user had set. V19.19's update flow asks for age directly instead, so correctness
  depends on the user acting on the prompt rather than being guaranteed by the app.
- **No "already retired" state (V19.20).** When a person's age reaches their retirement age, the
  retirement age is moved forward and the plan models more working years, so the score reads
  optimistic. Disclosed in the update summary and by a persistent Cover note; not fixed, and Cris decided (2026-12-12) not to build an "already retired" mode.
- **The FRA-year SS earnings test is not modeled.** The engine always applies the under-FRA limit; the
  special rule for the year a person reaches FRA needs a birth month the annual model lacks. Disclosed
  in the SS claim-age tooltip, an `engine.js` comment, and the README.
- **Ending balances are future (nominal) dollars**, labeled as such, with the today's-dollars toggle
  on Charts.
- **Guardrail adjustment displays "Off"** when `enableGuardrails` is false, since the percentage is
  inert in that state.
- **The privacy blurb claims privacy of INPUTS only.** The app makes zero network calls in app code
  and has no backend, but `index.html` still loads two Google Fonts, which receive standard request
  metadata. Do not strengthen the copy to "no outside connections" unless the fonts are vendored first.

---

## Standing Environment &amp; Process Lessons

### Git and deploy

- **If deleting files in the project folder fails with "Operation not permitted", the folder is mounted
  in a way that blocks `unlink`/`rename`.** A failed `git commit` there
  can leave a permanent `.git/index.lock`. Do all git WRITES (`add`/`commit`/`merge`/`push`) in a
  disposable clone under `/tmp`, syncing edited files over with `cp`. Read/Write/Edit and read-only
  git in the folder are fine. An app may offer to allow deletion for the session, but the /tmp-clone
  pattern remains standard there.
- **`/tmp` persists across sessions with a different owner** &mdash; use a fresh clone directory name
  each session.
- **Push auth:** fresh /tmp clones have no credentials; the token lives in the gitignored
  `data/deploy-token.txt` in the project folder. Hand it to git with a one-off credential helper,
  never inside the URL or the command line, so it can't land in shell history, logs, or the clone's
  `.git/config`. Cris never types or pastes it:
  `git -c credential.helper= -c 'credential.helper=!f() { echo username=x-access-token; echo "password=$(tr -d "[:space:]" < <project folder>/data/deploy-token.txt)"; }; f' push https://github.com/cristelo-sirc/retirement-calculator.git <branch>`
  (the empty `credential.helper=` stops any other helper from saving it). `scripts/deploy.sh`, the
  emergency fallback, still puts the token in its clone URL.
- **Author commits as `cristelo-sirc <cristelo-sirc@users.noreply.github.com>`.** Authoring as
  a personal email address trips GitHub's email privacy protection and the push is rejected with
  `GH007` (V19.15).
- **The deploy token lacks `workflow` scope, by design.** Any change under `.github/workflows/` needs
  Cris's web-UI commit (Add file &rarr; Create new file) &mdash; a normal content push will be
  refused. Do not broaden the token's scope to work around this.
- **Releasing to `main`:** only after Cris's "ship it" for the exact tested change (Development
  Workflow step 3). Where GitHub access allows, open a pull request and merge it. Where
  GitHub's API is blocked, merge the release branch into `main` locally with
  `git merge --no-ff` in the /tmp clone and push. The approval is the same either way.
- **If a Pages deploy fails, check WHICH pipeline produced it first.** `"pages build and deployment"`
  = the legacy branch-build pipeline, which should no longer exist. `"Deploy to GitHub Pages"` = ours
  (`.github/workflows/deploy.yml`, with a required `test` job and 3 deploy attempts at 20s/30s
  backoff). If ours failed, the retry already ran and still lost &mdash; show Cris directly rather
  than silently re-pushing.
- **If `api.github.com` or `*.github.io` is blocked by the environment's proxy,** deployed-site checks
  must run in the browser (Chrome MCP); Actions/Pages status is readable via a browser-context
  `fetch('https://api.github.com/...')` (public repo, CORS-allowed).

### Versioning

- **Cache-buster discipline applies to EVERY content change,** not just version boundaries. Any edit
  shipped after the including HTML was already fetched needs its own `?v=` bump.
- **`bump-version.mjs` does NOT cover everything.** It rewrites `<title>` tags and `?v=`
  cache-busters (including the `engine.js?v=` in `real-engine.js` &mdash; without that one, browsers
  serve a stale engine against new HTML). It does NOT touch: the **five on-screen version stamps**
  (Welcome footer, Desktop-cover footer, results-page.jsx, and the wizard
  chapter-rail stamp) or the **saved-plan `version` field** in `CompassIO.buildPlanJSON`. Those are a
  manual step every release. V19.11 shipped a mismatched footer by forgetting; the saved-plan stamp
  silently drifted from V19.10 through V19.16. **Grep the OLD version string** after running the
  script, don't trust its report.

### Performance &mdash; measured, not estimated (V19.19)

Measured in Chrome on the deployed app, 5,000 paths, three identical runs:

| | Time |
| --- | --- |
| Full `compute()` | **~5&ndash;7.5s** |
| Full `compute()` at 10,000 paths | **~14s** |
| The scoring run alone | **~2.4s** |
| The safe-to-spend bisection | **~4.4s &mdash; 65% of the total** |

- **`compute()` is synchronous and cannot go anywhere a user is waiting to click.** It blocks the main
  thread for those seconds: buttons paint, then do nothing. Entering the Cover has always paid this
  cost; a launch screen must not.
- **`MockEngine.scoreAsync(params, cb)` is the non-blocking alternative** &mdash; score/verdict only,
  run in ~40ms slices, returns a cancel function. Determinism holds by construction (every path is
  seeded from `SEED_BASE` plus its own index, so a path cannot depend on when it ran), and is asserted
  equal to `compute()` at the real 5,000-path count in `tests/score-async.test.js`. Use it anywhere a
  score is wanted without a freeze; use `compute()` when the full result object is needed.
- **Dropping safe-to-spend from a screen removes two thirds of its wait.** That is why the Welcome
  screen shows retirement age, spending and horizon rather than the safe-to-spend figure.
- **Machine-dependent (V19.21):** the desktop app's built-in browser ran two 5,000-path `compute()` calls in
  ~0.7s total on Cris's Mac &mdash; far under the Chrome figures above. Re-measure before relying on either.
- **Don't batch several `compute()` calls into one Chrome MCP `javascript_tool` evaluation** &mdash;
  the CDP call times out at 45s and the tab looks frozen. Drive one screen at a time.

### The staleness stamp (V19.19)

- `compassParamsSavedAt` is a **second localStorage key**, deliberately not a field inside
  `compassParams` &mdash; that key holds the params object directly, and wrapping it would change the
  shape every existing browser has stored.
- **It is not written on the mount persist.** The app re-saves a migrated plan on first load, so
  stamping there would mark a years-old plan as edited today. `PlanRefresh.decideStamp` owns that
  decision and is tested.
- **A loaded file carries its own `savedAt`** (set by `CompassIO.parsePlan`, consumed once), so opening
  a 2025 plan does not reset the clock to today.
- **V19.20: a file's `savedAt` is the EDIT date; `exportedAt` is the save time.** V19.19 files wrote the
  save time into `savedAt`, so only a file that also has `exportedAt` is trusted
  (`PlanRefresh.fileEditStamp`). Anything else loads as `UNKNOWN_STAMP`, which CLEARS the stamp.
  `decideStamp` returns `{ write }` / `{ clear: true }` / `null` &mdash; not a bare string.
- **It cannot be backfilled.** Plans stored before V19.19 have no stamp; the Welcome screen says it
  doesn't know rather than guessing.

### The update flow's field contract (V19.19)

- Fields are **pre-filled and grey, dark once edited**. There is never an empty box, so there is never
  a moment where the code must decide what an empty box means. Only touched fields reach the writer.
- `PlanRefresh.parseEntry` is the whole risk surface: `''` must never become 0, while `'0'` must.
  Garbage keeps the stored value rather than guessing.
- `PlanRefresh.stepsFor` and `cvStaleRows` share the same conditions on purpose &mdash; the list you
  are shown and the steps you are then walked through must not disagree.
- **Prior-year wages follow salary** only when they were already in step; a deliberately different
  figure is preserved (`syncPriorWages`).
- **V19.20: every box is judged by `PlanRefresh.checkEntry`** (the questionnaire's own
  `NumericEntry.validateDraft`; whole numbers; ages 18&ndash;100; money &ge; 0). Only `'changed'` values
  reach the writer, as numbers. `'invalid'` blocks Next. A cleared box refills on blur.

### Normalizer side effects are disclosed, not silent (V19.20)

- `normalizeParams` forces `retireAge > currentAge`, so **the app has no "already retired" state**:
  `stepsFor`'s retired branch is unreachable from stored plans (pinned in `tests/state-fix.test.js`).
  A plan whose age passed its retirement age is modeled as still working. Accepted as a disclosed
  accuracy risk (Cris, 2026-11-10); Cris decided (2026-12-12) not to build an "already retired" mode; the disclosure stays.
- `PlanRefresh.trackRetireMove` runs at the `setParams` boundary and keeps a record in
  `localStorage['compassRetireAgeMoved']`; the Cover shows `CoverRetireNote` (shared desktop/mobile
  builder `cvRetireMoveNote`) while the stored retirement age still equals the moved one. The user
  setting a retirement age clears it; so do Start over and any file load.
- **`CompassIO._justLoaded`** is set on every successful `parsePlan` and consumed at the `setParams`
  boundary: a loaded file is a DIFFERENT plan, so it drops the retirement-age record and the wizard
  position (`compassChapter` / `compassChaptersVisited` in sessionStorage).
- Live testing must back up and restore `compassRetireAgeMoved`, `compassYearlyDone` and `compassSampleYear` alongside the
  other two keys.

### Error states (V19.20)

- `_engineReady` resolves true only if `window.simulatePath` is a function &mdash; a broken engine.js
  still fires `load`.
- `<App />` is wrapped in `AppErrorBoundary`: recovery screen + `console.error`. A boundary can hide
  bugs, so **every live audit must read the console**. To test it, replace a shared builder (e.g.
  `window.cvOutcomes`) with a thrower and open the Cover; Reload restores it.
- **The phone shell keeps its own `tab` state.** A child that calls `_coverNav` while `CoverMobile` is
  mounted must also change that tab (`WizardView`'s `onFinish`), or nothing visible happens.

### Testing and verification

- **Grade flows against executable invariants, not documentation.** When explaining a computed value,
  compare against the computed value itself, not the raw inputs feeding it.
- **The untouched-DEFAULTS regression gate is 38/100** (V20.4, health after 65 at $3,600; 44 in V20.3; 50 in V20.0&ndash;V20.2, 64 before).
  Every change is documented at `tests/audit-adapter.test.js` above the check.
- **DEFAULTS are pinned** in `tests/state-fix.test.js` (V19.20). "Sample plan" is detected by exact
  equality with DEFAULTS in five places, so changing a default relabels every stored sample plan &mdash;
  decide a migration before updating the pin. Suite: 688 checks (V20.19). It takes 10 to 18 minutes on a two-core cloud machine, 3 on four cores.
- **The built-in browser can't beat the Welcome score** to the "Update my numbers" click, even at
  10,000 paths (tool round trips are slower), so the unknown-before-score path is covered by
  `updateHeadline` tests, not a live repro.
- **Permanent invariants worth knowing:** the household-cash identity (guaranteed income + portfolio
  withdrawals == spending + taxes + surplus banked, within $2, for every fully-retired solvent year),
  the balance identity, `normalizeParams` idempotence, and per-owner earnings-test attribution.
- **Back up `localStorage['compassParams']` before live testing and restore after**, verifying by
  exact string match rather than visually.
- **Open every screen at 10,000 paths** when testing (a spread-args `RangeError` once blanked the app
  at high path counts).
- **Chrome MCP `resize_window` is intermittently ignored.** Verify the rendered layout in the
  screenshot. Chrome's ~500px floor is still below the 769 breakpoint, so the mobile shell does
  render. If resize fails entirely, force-mount the mobile shell in-page with
  `Object.defineProperty(window,'innerWidth',{get:()=>500})` plus a synthetic `resize` event &mdash;
  the shell reads `innerWidth` on resize. True 375px layout still needs Cris to phone-check.
- **`@babel/standalone` under `require()` attaches to `module.exports`, not `global.window`** &mdash;
  relevant when running headless transform checks on the JSX files.
