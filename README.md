# Compass Retirement Calculator

Compass is a browser-based retirement planning calculator. It turns household savings, income,
spending, housing, Social Security, pensions, taxes, and investment assumptions into a Monte Carlo
projection with a plain-English verdict.

[Open the live calculator](https://cristelo-sirc.github.io/retirement-calculator/)

## Current release

**V20.12** (2026-12-27) lets you try a suggested change on a phone: see your saved plan beside it, then keep it or undo it. No plan's score changes. See `CHANGELOG.md`.

**V20.11** (2026-12-27) asks couples what share of a pension goes on to the one left, and shows what each optional detail does to both of a couple's scores. No plan's first score changes. See `CHANGELOG.md`.

**V20.10** (2026-12-27) gives a couple two scores: one together, and one for whoever would be left alone. Suggested changes show both and are ranked by the lower one. No plan's first score changes, and one person's page is as before.

**V20.9** (2026-12-27) is nine small fixes: Try Changes keeps what you were trying, a partner with no pay stops when you do, the score and its sentences agree, state tax takes two decimals, and the "i" buttons are easier to tap. No score changes.

**V20.8** (2026-12-27) questions four typing mistakes that could skew a score with nothing said: $0 of tax and insurance on a paid-off home, a year's house payment in the monthly box, and a month's pay or a large monthly pension in the yearly box. No score changes.

**V20.7** (2026-12-27) gives new plans a five-step start, then offers the details it skipped with the points each would move the score, and lists what Compass filled in. No saved plan changes score.

**V20.6** (2026-12-26) says on Results when no state income tax is counted, questions a yearly rent typed in the monthly box, and tidies one link and one button. No score changed. See `CHANGELOG.md`.

**V20.5** (2026-12-26) works out a health cost for each partner from the plan that will cover them, before and after 65. See `CHANGELOG.md`.

**V20.4** (2026-12-25) starts health costs after 65 at what a typical person pays, with a guide to adjusting it, asks for the whole house payment and splits it, questions a pension typed by the month, asks before Load replaces a
plan, and keeps amounts readable on an enlarged page. See `CHANGELOG.md`.

**V20.3** (2026-12-25) marks the numbers that are still examples, stops when it refuses one, covers a younger partner in new
plans, counts the Social Security spousal benefit automatically, and shows two "what if" results: one of a couple
dying at 80, and a Social Security cut. See `CHANGELOG.md`.

**V20.2** (2026-12-24) corrects two pieces of math (tax on Roth conversions before retirement and spousal benefits claimed after 67),
stops advice nobody could follow, warns about settings that were
silently ignored, and replaces the "Step 1 / Step 2" labels with real tabs. See `CHANGELOG.md`.

**V20.1** (2026-12-21) is the yearly figures refresh. Every tax, 401(k), Social Security and Medicare
figure is now the official 2027 one; no formula changed. The opening screen also asks for a yearly
update of your own numbers from January 1 until it's done, and says so if Compass's own figures ever
fall behind the calendar.

**V20.0** (2026-12-12) is an accuracy release from an independent audit of V19.22: a simulation fails
only when a year's bills go unpaid (a $0 balance alone is not a failure), and the score rounds down.
Social Security earnings test on job pay with credit back at 67, spousal top-ups added correctly,
pension raises from the first payment; RMDs from last year's balance; over-65 deductions; payroll
tax; the 10% penalty before 59&frac12; with a Rule of 55 question; household-level guardrails; an
honest Results screen (one alert at most, details collapsed, safe-to-spend confirmed across all
simulations); and safer plan-file loading. See `CHANGELOG.md` for the full list and disclosed
simplifications.

The notes below describe **V19.9** and earlier. The app is organized into four screens:
**My numbers** (the questionnaire), **Results** (score, verdict, plan-at-a-glance, paycheck,
outcomes), **Try Changes** (test moves before committing), and **Charts** (projection + year-by-year
table). Highlights of this release:

- The tax loop now runs to full convergence, so every fully-retired year is funded exactly (income
  plus withdrawals equals spending plus taxes plus any saved surplus).
- "Safe to spend" no longer reports a false floor: it shows **None** when no spending level reaches
  about 90% success, expands above the old cap for well-funded plans, and is labeled an estimate.
- What you see always matches what the engine uses and what a saved file contains — dependent values
  (like ages) are reconciled the moment you edit, with a note when something is adjusted.
- Recovery-after-broke plans no longer claim "the money lasts the full plan"; they state both that it
  ran out and that it later recovered.
- Part-time income now carries an earner (you or your partner), so the Social Security earnings test
  affects only that person's benefit.
- The 2026 Medicare IRMAA tier-4 surcharge is corrected to the official $529.60, and accessibility
  and responsive-layout fixes improve nav, contrast, and small-screen behavior.

Earlier, **V19.0** established the explicit elapsed-year timeline (the balance shown at today's age is
exactly what you entered; each later balance belongs to the following birthday). See
[CHANGELOG.md](CHANGELOG.md) for the complete release history.

## How the model works

- The default calculation runs 5,000 deterministic market scenarios so identical inputs produce
  stable comparisons.
- Salary, contributions, retirement spending, Social Security, Medicare, pensions, RMDs, housing,
  and conversions are applied during the age when they occur.
- The resulting portfolio balance is assigned to the next birthday.
- A path succeeds when every year's bills and taxes are paid and, when entered, it also meets the
  legacy goal. Savings reaching $0 is reported separately; on its own it is not a failure.
- Tax, contribution, Social Security and Medicare rules start from the official 2027 figures and are
  projected forward from there. They are refreshed once a year.
- Projection charts show today’s entered balance followed by annual ending balances through the
  planning age.

## Important limitations

Compass is an educational planning tool, not financial, tax, legal, or investment advice. It uses
simplified assumptions rather than a complete financial-planning model. In particular, it does not
model individual mortality, survivor transitions, long-term-care events, investment fees, or every
state-specific tax rule. RMD age 75 and Social Security full retirement age 67 are intentional
audience assumptions for people born in 1960 or later.

Additional disclosed limitations:

- **Ending balances and the legacy goal are future (nominal) dollars** — not adjusted for inflation,
  so they buy less than the same number today. The Charts year-by-year table has a today's-dollars
  toggle.
- **"Safe to spend" takes a few seconds.** It reads "Confirming" until the exact amount has passed the
  90% test across all simulations. A figure at the $2,000,000 search limit reads "at least".
- **The full-retirement-age-year Social Security earnings test is not modeled.** Compass always
  applies the standard under-67 earnings limit and does not apply the more generous special rule for
  the single year a person reaches full retirement age (that rule needs a birth month the annual
  model does not track). Only affects people who claim before 67 while still earning.
- **Medicare's income-based surcharges stay at their 2027 dollar amounts** in later years; the income
  lines that trigger them do rise. A household that pays them for many years reads slightly better than
  it should. Growing the amounts too changed no test plan's score, but few futures in those plans pay
  one (6% at most).
- **"Assume higher future tax rates" is an estimate.** No official table exists for the pre-2017 law today, so Compass
  raises the 2018 one by the growth of the 35% joint bracket line. It is off by default.
- **The score assumes both partners live to the plan's end.** The "If you died at 80" row tests one age, not the odds.
- **Compass can't tell a 401(k) at a current job from an IRA**, so it warns, and doesn't block, when a plan spends pre-tax
  savings while their owner is still working before 60.
- The flat state-tax rate does not honor state-specific Social Security or pension exemptions.

## Verification

The automated checks (425 tests) cover timeline boundaries, contribution growth and limits, tax and
Medicare baselines, Social Security, housing, healthcare, saved-plan compatibility, exact numerical
entry, and complete input/help coverage. V19.9 adds permanent invariants for the household-cash
identity (every retired year is funded), the sustainable-spending solver, shared parameter
normalization, gross-source paycheck reconciliation, and per-earner Social Security attribution.

```sh
node --test tests/*.test.js
```

Every release is also tested in the running app at desktop and phone sizes, then checked again on
the public GitHub Pages site.

## Safe release workflow

1. Agree on scope, risks, alternatives, and validation before changing files.
2. Work on a dedicated branch and stage only the intended files.
3. Run the automated checks and audit affected screens on desktop and phone.
4. Publish through a pull request into `main`.
5. Verify the exact public release after GitHub Pages finishes rebuilding.

`scripts/deploy.sh` is retained only as an emergency direct-to-production fallback. It bypasses the
pull-request review gate and should be used only with explicit approval.

## Project map

- `index.html` — the browser entry page.
- `engine.js` — retirement simulation and financial calculations.
- `cover-app/real-engine.js` — adapter between the interface and calculation engine.
- `cover-app/` — the Input Data, Results, Try Changes, and Charts screen components.
- `tests/` — executable financial, adapter, entry, and input-coverage checks.
- `CLAUDE.md` — detailed architecture, decisions, lessons, and version history.
- `CLAUDE-legacy.md` — pre-V18 architecture and history.
- `CHANGELOG.md` — concise release notes.

Personal financial files, working backlogs, and audit notes remain local and are intentionally not
published.
