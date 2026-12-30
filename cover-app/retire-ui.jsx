// retire-ui.jsx — Shared, themeable UI helpers for the Compass + Cover concepts.
//   • FIELD_INFO  — plain-English glossary: one-line helper + deeper detail per input
//   • InfoTip     — small "i" that reveals the deeper detail on hover/focus/tap
//   • DiffChip    — "65 → 67  ⟲" chip with a per-field reset, for what-if screens
// All are theme-driven (pass {ink, ink70, ink50, paper, paperWarm, rule, accent, body}).

// V19.15 (design_handoff_input_chapters): every `help` line below was reconciled to the
// prototype's final copy — shorter, more concrete one-liners. The deeper `detail`
// tooltips are UNCHANGED. Two new owner-specific entries (spousePreTax / spouseRoth)
// replace the old shared-alias treatment so a partner's account fields read as theirs.
const FIELD_INFO = {
  hasPartner: {
    help: 'Plan for one person or two.',
    detail: 'A couple is modeled jointly — two salaries, two pots of savings, and two Social Security benefits that may start at different ages.',
  },
  currentAge: { help: 'How old you are today.', detail: 'Today’s age is the starting snapshot: the chart shows exactly the balances you enter, with no growth added yet. The first projected year runs from this age to your next birthday.' },
  retireAge: { help: 'The age you stop working for pay.', detail: 'Salary and saving continue through the year before this age. Retirement spending and withdrawals begin in the year that starts at this age.' },
  spouseRetireAge: { help: 'When your partner stops working. No job? Use their age the year you retire.', detail: 'Retirement spending for the household starts when either of you retires. Your partner’s salary and contributions continue through the year before this age, then stop in the yearly period that starts at this age.' },
  endAge: { help: 'The birthday your plan must reach.', detail: 'The ending balance is measured when you reach this age. For example, a plan from age 50 to 90 contains 40 yearly periods and funds spending through the year that begins at 89. If your partner is younger, the plan can keep going until they reach it too. Both of you are assumed to live to the plan’s end.' },
  coverPartner: { help: 'Keeps the plan going until the younger of you gets there.', detail: 'Your partner is younger, so they reach your plan-to age after you do. When this is on, the plan runs until they get there, and both of you are assumed to live that long. When it’s off, the plan stops when you reach that age, and your partner’s later years aren’t covered.' },
  spouseAge: { help: 'How old your partner is today.', detail: 'Used to time your partner’s retirement and Social Security separately from yours.' },

  preTax: { help: 'Traditional 401(k)s and IRAs, combined.', detail: 'Traditional 401(k), 403(b), and IRA balances. You got a tax break going in, so withdrawals are taxed as ordinary income — and required minimum distributions start at 73–75.' },
  roth: { help: 'Roth IRA and Roth 401(k) balances.', detail: 'Roth IRA / Roth 401(k). Withdrawals in retirement are tax-free, which makes these valuable for managing your tax bill later.' },
  spousePreTax: { help: 'Partner’s traditional 401(k)s and IRAs.', detail: 'Traditional 401(k), 403(b), and IRA balances. Your partner got a tax break going in, so withdrawals are taxed as ordinary income — and required minimum distributions start at 73–75.' },
  spouseRoth: { help: 'Partner’s Roth balances.', detail: 'Roth IRA / Roth 401(k). Withdrawals in retirement are tax-free, which makes these valuable for managing the household tax bill later.' },
  taxable: {
    help: 'Brokerage and savings outside retirement accounts.',
    detail: 'A regular brokerage or bank account — not a retirement account. There’s no withdrawal penalty, but you owe tax on dividends and on gains when you sell. Think of it as your flexible, get-at-it-anytime money.',
  },

  salary: { help: 'Gross pay before taxes and deductions.', detail: 'Drives how much you add to savings each year between now and retirement.' },
  salaryGrowth: { help: 'Average yearly raise until you retire. 0% means unchanged dollar pay.', detail: 'Your salary compounds at this rate every year until your retirement age — it is separate from inflation, so changing one does not change the other. Raises grow your contributions, wages, and taxes; they do not change the Social Security benefit you entered, which is its own input.' },
  spouseSalaryGrowth: { help: 'Average yearly raise until your partner retires. 0% means unchanged dollar pay.', detail: 'Your partner’s salary compounds at this rate every year until their retirement age, independent of both inflation and your own raise. It grows their contributions, wages, and taxes; it does not change the Social Security benefit you entered for them.' },
  savingsRate: { help: 'The share of salary you save each year.', detail: 'This comes out of your pay. Pre-tax contributions lower current taxable income; Roth contributions do not.' },
  priorYearWages: { help: 'Used for catch-up contribution rules at 50+.', detail: 'If you are 50 or older, enter Social Security wages from W-2 Box 3 for the employer sponsoring this plan. The 2027 Roth catch-up rule uses this figure—not your current salary—to decide whether catch-up contributions must be Roth.' },
  employerContributionRate: { help: 'Match plus profit sharing, as a % of salary.', detail: 'Enter the actual match or other employer contribution as a percent of salary. It grows your retirement account without reducing take-home pay and is subject to the separate employee-plus-employer limit.' },
  employerContributionDest: { help: 'Where the match lands.', detail: 'Most employer contributions are traditional pre-tax money. Choose Roth only if your plan specifically lets you designate employer matching or nonelective contributions as Roth; Roth employer money is taxable in the contribution year.' },
  spouseSalary: { help: 'Gross pay before taxes and deductions.', detail: 'Combined with their employee and employer contribution rates to model yearly additions before retirement.' },
  spousePriorYearWages: { help: 'Used for catch-up rules at 50+.', detail: 'For a partner age 50 or older, enter W-2 Box 3 Social Security wages from the employer sponsoring the plan. This controls whether 2027 catch-up contributions must be Roth.' },
  spouseSavingsRate: { help: 'Share of salary saved each year.', detail: 'This is the employee contribution taken from your partner’s pay; employer money is entered separately.' },
  spouseSavingsDest: { help: 'Where new savings land.', detail: 'Pre-tax contributions lower current taxes but are taxed on withdrawal; Roth contributions are taxed now but generally tax-free later. Split puts half in each.' },
  spouseEmployerContributionRate: { help: 'Match plus profit sharing.', detail: 'Enter the actual match or other employer contribution as a percent of salary. It does not reduce take-home pay and is subject to workplace-plan limits.' },
  spouseEmployerContributionDest: { help: 'Where the match lands.', detail: 'Choose traditional pre-tax unless the plan specifically permits Roth employer matching or nonelective contributions. Roth employer money is taxable in the contribution year.' },

  spending: { help: 'Everything except housing and healthcare.', detail: 'Your annual budget in today’s dollars for food, utilities, travel, and other everyday spending. Enter mortgage or rent, property tax and insurance, and healthcare separately so the plan can time them correctly.' },
  healthcare: {
    help: 'Per person: premiums plus out-of-pocket, before Medicare.',
    detail: 'Enter the cost for ONE person, not the household; Compass counts it for each of you from the year you retire until 65. Premiums and out-of-pocket costs to bridge from retirement to Medicare eligibility at 65. Added on top of your spending only for those early years, where coverage is often most expensive.',
  },
  inflation: { help: 'How fast everyday prices rise. 2.5% is typical.', detail: 'Erodes the buying power of your money over time. We project in today’s dollars, so a higher figure means your portfolio has to work harder.' },
  legacyGoal: { help: 'What you want left over at the end, if anything.', detail: 'An amount you’d like to leave to heirs or charity. Set it above zero and the plan treats it as a balance that must survive to your planning age.' },

  ssBenefit: {
    help: 'The yearly amount, before Medicare premiums come out.',
    detail: 'Your estimated yearly benefit at full retirement age (67), in today’s dollars — take the monthly figure on your Social Security statement at ssa.gov and multiply by 12. Claiming earlier reduces it; waiting until 70 increases it about 8% per year. Your statement assumes you keep working at your current pay until 67. If you plan to stop earlier, your real benefit will usually be lower, so use an estimate based on the age you plan to stop.',
  },
  ssClaimAge: { help: 'Between 62 and 70.', detail: 'Benefits begin in the yearly period that starts at this age. You can claim from 62 to 70; waiting past 67 increases the annual benefit. Note: if you claim before full retirement age (67) AND have part-time earnings, the plan applies the standard under-67 earnings test ($1 withheld per $2 over the annual limit). It does NOT model the more generous special rule for the single year you REACH 67, so benefits in that one transition year may be modeled slightly low.' },
  spouseSS: { help: 'The yearly amount, before Medicare premiums come out. $0 if they have no benefit of their own.', detail: 'Your partner’s own estimated yearly Social Security at 67: the monthly amount on their statement, times 12. Don’t add a spousal benefit here. If they’d get more as your spouse, Compass adds it by itself, and it assumes you’re married. Their statement assumes they keep working at their current pay until 67. If they plan to stop earlier, their real benefit will usually be lower, so use an estimate based on the age they plan to stop.' },
  spouseClaimAge: { help: 'Between 62 and 70.', detail: 'Benefits begin in the yearly period that starts at this age. Set it separately from yours. A partner whose check is mostly a spousal benefit gains nothing by waiting past 67. The score assumes you both live to the plan’s end; Results shows what changes if one of you dies earlier.' },

  // V19.19: which figure to take off the statement. Without a COLA the engine treats this as
  // a FIXED amount for the whole plan and never grows it, so the number it wants is the
  // projected benefit AT RETIREMENT — not the amount accrued to date, which would model
  // someone who stops earning pension credit today.
  pension: { help: 'Annual pension at retirement. $0 if you don’t have one.', detail: 'Guaranteed yearly income from an employer or government pension (monthly amount × 12). If you’re still working, use your statement’s estimated benefit at retirement — not the amount earned to date, which assumes you stop accruing today. Counts alongside Social Security as income you don’t have to draw from savings. While everyone in the plan still works, Compass assumes any pension or Social Security you already receive is spent, like your pay, so it isn’t added to savings.' },
  spousePension: { help: 'Annual pension at retirement. $0 if none.', detail: 'Guaranteed yearly pension income for your partner (monthly amount × 12). If they’re still working, use the estimated benefit at retirement rather than the amount earned so far.' },
  pensionCOLA: { help: 'Rises with inflation each year.', detail: 'A cost-of-living adjustment keeps the pension’s buying power steady over time. Most private pensions are fixed (leave off); many government and military pensions have a COLA (turn on).' },
  rule55: { help: 'Leaving your job at 55 or later? That employer\u2019s plan may be penalty-free.', detail: 'Before age 59\u00bd, most pre-tax withdrawals cost an extra 10% tax. The Rule of 55 is an exception: money in the 401(k) or 403(b) of the employer you leave in or after the calendar year you turn 55 can come out penalty-free once you leave. It does not cover IRAs or plans from earlier jobs, and rolling the money into an IRA ends it. Some plans limit how often you can take money out; check your plan\u2019s rules. Compass uses that plan first before 59\u00bd, then other pre-tax money (with the 10%), then Roth. Not sure? Compass assumes the 10% applies and shows how much your answer would change the result.' },
  rule55Amount: { help: 'How much of your pre-tax savings is in that employer\u2019s plan.', detail: 'Only the plan of the job you leave at 55 or later counts. IRAs and earlier employers\u2019 plans stay subject to the 10% before 59\u00bd. Your future contributions to that plan count too.' },
  jobNoSS: { help: 'Leave off unless your paycheck has no Social Security tax.', detail: 'Most jobs pay 6.2% Social Security tax plus 1.45% Medicare tax, and Compass takes both out of your pay automatically. Some public jobs, including many Texas school districts, don\u2019t pay into Social Security; turn this on if yours is one of them and Compass will take out Medicare only. Check a recent pay stub if you\u2019re not sure.' },
  partTimeType: { help: 'Work pay, or a pension, annuity or rental.', detail: 'Work pay (a job or consulting) can temporarily reduce Social Security if you claim before full retirement age, and payroll taxes come out of it. Pension, annuity and rental income do neither. Both are taxed as income.' },
  partTime: { help: 'Consulting, rentals, a bridge job.', detail: 'Part-time work, an annuity, or rental income — anything dependable over a set age range. It reduces what you draw from the portfolio while it lasts. Couples get one channel each: if the earner claims Social Security before full retirement age, this income can temporarily reduce THEIR OWN benefit (never their partner’s).' },
  partTimeIncome: { help: 'In today’s dollars.', detail: 'The annual amount, in today’s dollars. The plan grows it with inflation over the years you specify.' },
  partTimeStartAge: { help: 'When it starts.', detail: 'The first age at which the extra income is received — measured against the earner’s own age.' },
  partTimeEndAge: { help: 'When it ends.', detail: 'The last age at which the extra income is received. For lifelong income like an annuity, use the highest age this box allows. Measured against the earner’s own age.' },

  savingsDest: { help: 'Where new savings land.', detail: 'Pre-tax (traditional 401k/IRA) lowers today’s taxes but is taxed on withdrawal; Roth is taxed now but tax-free later. Split puts half in each. This shapes your future tax bill, not how much you save.' },

  healthcare65: { help: 'Per person. Include premiums taken out of your Social Security check.', detail: 'Everything one person pays for health care in a year from 65, in today’s dollars. Compass counts it for each of you, on top of your spending, for the rest of the plan. The example is about what a typical person on Medicare Advantage pays: $2,513, the 2027 standard Medicare Part B premium, plus roughly $1,100 for the plan, copays, drugs and dental. Leaving this at $0 understates a real, lifelong cost.' },
  healthcareInflation: { help: 'Medical costs rise faster than everyday prices.', detail: 'Medical costs have historically grown faster than general inflation, so this is set higher than the everyday inflation figure by default.' },
  spendingReduction: { help: 'Many people naturally slow down in their 80s.', detail: 'Research shows spending often tapers in the “slow-go” years. Turn this on to model a permanent step-down in the budget from a chosen age onward.' },
  spendingReductionAge: { help: 'When the slowdown starts.', detail: 'From this age, your annual spending drops by the percentage below and stays there for the rest of the plan.' },
  spendingReductionPercent: { help: 'The reduction from then on.', detail: 'The permanent reduction applied from the slow-down age — e.g. 20% turns an $80k budget into $64k.' },

  housingType: { help: 'For the household in retirement. Choosing Rent swaps these fields for Rent / mo.', detail: 'Owning models fixed mortgage principal and interest until payoff, plus property tax and homeowners insurance for as long as you own. Renting models monthly rent that grows with inflation.' },
  mortgagePayment: { help: 'The whole amount you pay each month. $0 if your home is paid off.', detail: 'Enter the full payment on your mortgage statement. Next, Compass asks whether it includes property tax and insurance. The loan part stays the same until the mortgage is paid off, then ends.' },
  paymentIncludes: { help: 'Often yes, if your lender pays them for you (escrow). Only one of the two? Choose No and leave it out of the payment above.', detail: 'Your mortgage statement shows this. An “escrow” line means your lender collects property tax and insurance with the loan and pays them for you. It matters because the loan ends one day, but tax and insurance don’t. If your payment covers only one of the two, choose No and leave that part out of the payment above.' },
  mortgageLastAge: { help: 'Your age when the last payment lands.', detail: 'After this age the loan drops out of your budget. Property tax and insurance go on. Your mortgage statement shows the payoff date.' },
  propertyTax: { help: 'A full year’s cost. These continue after the mortgage ends.', detail: 'If you know the monthly amount, such as the escrow line on your mortgage statement, multiply it by 12. Enter their combined annual cost in today’s dollars. Both continue after the mortgage is paid off and grow with general inflation. If they’re part of your house payment, Compass takes them out of it, so nothing is counted twice.' },
  monthlyRent: { help: 'Your monthly rent.', detail: 'Rent per month in today’s dollars; the plan grows it with inflation across retirement.' },

  windfall: { help: 'An inheritance or home sale you expect.', detail: 'An inheritance, home sale, or other one-off amount. It lands in your taxable account in the single year you choose.' },
  windfallAmount: { help: 'The actual amount you expect to receive that year.', detail: 'Enter the dollars you expect to arrive, not today’s value. Compass adds exactly this amount at the age you choose and does not grow it with inflation.' },
  windfallAge: { help: 'Your age when it arrives.', detail: 'The age at which the windfall is added to your savings.' },
  rothConversion: { help: 'Move pre-tax money to Roth in low-tax years.', detail: 'The extra tax is paid from your savings: taxable first, then pre-tax (plus the 10% penalty if that person is under 59½), then Roth. Converting traditional balances to Roth during lower-income years raises taxes now but shrinks future required withdrawals and the taxes on them. A common strategy in the gap between retiring and starting Social Security.' },
  rothConversionAmount: { help: 'Converted each year.', detail: 'The yearly amount moved from pre-tax to Roth over the age range below, in today’s dollars; it grows with inflation. It’s taxed as ordinary income in the year converted.' },
  rothConversionStartAge: { help: 'First conversion year.', detail: 'Conversions usually start at retirement, when income — and your tax rate — drop.' },
  rothConversionEndAge: { help: 'Last conversion year.', detail: 'Often set just before Social Security or required withdrawals begin, to keep the conversion years in lower tax brackets.' },

  stockAllocation: { help: 'Share of your portfolio in stocks today.', detail: 'The rest sits in bonds. More stock means higher expected growth but bigger swings — the balance between reward and the risk of a bad sequence early in retirement.' },
  glidePath: { help: 'Gradually change your stock share over the plan.', detail: 'Moves your stock share step by step from today’s allocation to the ending one. Most people dial stocks down, reducing the chance a market crash hits while they’re drawing heavily, which trades some growth for stability. You can also set the ending share higher if you want more growth later.' },
  glidePathEndStock: { help: 'Stock share at the end of the plan.', detail: 'The glide path moves gradually from today’s stock allocation to this percentage at your ending age. The rest is held in bonds.' },

  // ── Fine-tuning (chapter 8; formerly the collapsed "Advanced assumptions" block) ──
  stateTaxRate: { help: 'One flat rate on income and gains.', detail: 'A single flat rate applied to income and capital gains in retirement. It does not apply state-specific exemptions (some states don’t tax Social Security or pensions) — enter an effective rate that reflects your situation, or 0 for no-income-tax states.' },
  taxableGainRatio: { help: 'Share of your taxable balance that is unrealized gains.', detail: 'In a regular brokerage account, only the gain portion is taxed when you sell. A higher figure means more of each withdrawal is taxable. 60% is a reasonable default for a long-held account.' },
  bracketGrowth: { help: 'How fast tax brackets rise over time.', detail: 'Tax brackets are indexed to inflation each year. The default tracks long-run inflation; it’s separate from your price-inflation figure so you can stress-test bracket creep.' },
  tcjaSunset: { help: 'Tests what happens if Congress raises income taxes.', detail: 'Today’s federal tax rates have no end date, so leave this off unless you want a stress test. When it’s on, the plan uses the tax rules from before the 2017 tax cuts, brought up to today’s dollars: higher rates and smaller deductions. That adds roughly a quarter to a middle-income tax bill. It’s an estimate, because no official figures exist for that law today.' },
  numPaths: { help: 'More simulations, steadier score.', detail: 'Each simulation is one way the markets could go. More of them give a more precise, steadier estimate of your odds but take longer to calculate. 5,000 is plenty for most plans; raise it toward 10,000 for a touch more precision, lower it for speed. This is the single setting that drives the odds on every screen.' },
  pensionStartAge: { help: 'Your age at the first check.', detail: 'Payments begin in the yearly period that starts at this age. Many pensions start at a different age from retirement.' },
  spousePensionStartAge: { help: 'Your partner’s age at the first check.', detail: 'Use your partner’s own age, not yours. Payments begin in the yearly period that starts at this age.' },
  stockReturn: { help: 'The simple average of yearly returns, before inflation.', detail: 'Enter a plain average of the yearly returns you expect. Good and bad years don’t cancel out, so savings grow more slowly than that average: 7% a year with 17% swings grows money like a steady 5.6%. Many published forecasts are already the steady kind. To use one, add about 1.5 points. Lowering this makes for a more cautious plan.' },
  bondReturn: { help: 'The simple average of yearly returns, before inflation.', detail: 'A plain average of the yearly returns you expect from bonds. Bonds swing less than stocks, so the steady growth rate is only slightly lower than this average.' },
  stockVol: { help: 'How bumpy the ride is, year to year.', detail: 'Volatility — the size of the year-to-year ups and downs. Higher volatility widens the range of outcomes and raises the risk of a damaging loss early in retirement.' },
  bondVol: { help: 'Year-to-year swings in bonds.', detail: 'The year-to-year variability of the bond portion. Bonds are far steadier than stocks, so this is much lower than stock volatility.' },
  guardrails: { help: 'Trim spending when savings are stretched, win it back when they recover.', detail: 'Guardrails trim everyday spending when a year’s bills, after Social Security and other income, would take too big a share of your savings (the ceiling), and win those trims back once savings recover. Compass calls these automatic cuts. Spending never rises above what you planned. A flexible budget is one of the most powerful ways to avoid running out.' },
  guardrailCeiling: { help: 'Withdrawal rate that triggers a trim.', detail: 'Your withdrawal rate is what your portfolio has to pay this year (your spending, housing, healthcare and taxes, minus Social Security, pensions and other income) as a share of the portfolio. If it rises above this level, spending is trimmed by the adjustment amount to protect the portfolio.' },
  guardrailFloor: { help: 'Withdrawal rate that wins back a trim.', detail: 'If good markets pull your withdrawal rate below this level, an earlier trim is won back by the adjustment amount. Raises only undo trims: spending never rises above what you planned.' },
  guardrailAdjustment: { help: 'How big each trim or raise is.', detail: 'The percentage spending moves when a guardrail is hit — larger values make the plan react more sharply to market swings.' },
  guardrailMinSpending: { help: 'The least you could live on, as a share of your other spending.', detail: 'Guardrails never trim your other spending below this share of what you planned (after any planned spending slow-down). If the money would still run out at this level, Compass counts that future as running out, so the score only relies on cuts you would actually accept. Housing and healthcare are never trimmed.' },
};

// Small "i" affordance that reveals a field's deeper explanation on hover,
// focus, or tap. Theme-aware; popover floats below-right and never blocks input.
// V20.1: how far to slide the popover left so all of it stays on the screen (0 or negative). It used
// to open rightward from the icon no matter what, so on a 375px phone 61 of 83 were cut off where
// nobody could scroll to them.
const INFO_TIP_WIDTH = 232;
function infoTipShift(iconLeft, screenWidth) {
  const room = screenWidth - 10 - INFO_TIP_WIDTH - iconLeft;   // 10px clear of the right edge
  return room >= 0 ? 0 : Math.max(room, 10 - iconLeft);        // and never past the left edge
}
// V20.3: what the app shell shares with every screen: which boxes still hold the sample's numbers, whether the
// last save worked, and what this release changed for an older plan (index.html fills it in).
const CvPlan = React.createContext(null);
window.CvPlan = CvPlan;
// The small tag beside a box that still holds an example. `k` is the plan setting's own name.
function ExampleTag({ k }) {
  const plan = React.useContext(CvPlan);
  if (!plan || !k || !plan.isExample(k)) return null;
  return <span style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 11, fontWeight: 600, color: '#9c4b3e',
    border: '1px solid #9c4b3e', padding: '1px 6px', whiteSpace: 'nowrap' }}>Example</span>;
}
window.ExampleTag = ExampleTag;
// Plain information under a box (not a warning), and a question with a one-tap answer. Both layouts.
function BoxHint({ text }) {
  if (!text) return null;
  return <div style={{ marginTop: 8, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, lineHeight: 1.45, color: 'rgba(26,24,21,0.7)', textWrap: 'pretty' }}>{text}</div>;
}
// After a tap that removes its own button, keyboard and screen-reader users land here instead of at the top of the page.
function cvFocus(el) {
  if (!el) return;
  el.tabIndex = -1; el.style.outline = 'none'; el.focus({ preventScroll: true });
}
window.cvFocus = cvFocus;
// Yes to a question: the new amount is theirs, so it isn't questioned in turn. V20.8: $1,200 a month became $14,400, which looked like a monthly amount again.
function cvUseAmount(plan, ask) { ask.apply(); if (plan && plan.keep) plan.keep(ask.key, ask.fixed); }
function BoxAsk({ ask }) {
  const plan = React.useContext(CvPlan);
  if (!ask || (plan && window.PlanRefresh.isKept(plan.kept, ask.key, ask.value))) return null;
  if (plan && plan.isExample && (plan.isExample(ask.key) || (ask.type && plan.isSample))) return null;      // V20.8: never about our own example. $12,000 of pension, put in by "Yes", is one
  return (
    <div role="note" style={{ marginTop: 8, borderLeft: '2px solid #9c4b3e', paddingLeft: 9, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, lineHeight: 1.45, color: '#1a1815' }}>
      {ask.text}
      <button type="button" onClick={(e) => { const box = e.currentTarget.closest('[data-box]'); if (ask.type) { box.querySelector('input').focus(); return; } cvFocus(box); cvUseAmount(plan, ask); }} style={{ display: 'block', marginTop: 6, minHeight: 44, padding: '0 14px', cursor: 'pointer',
        border: '1px solid #1a1815', background: 'transparent', color: '#1a1815', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 }}>{ask.button}</button>
      {plan && plan.keep && <button type="button" onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); plan.keep(ask.key, ask.value); }} style={{ display: 'block', marginTop: 6, minHeight: 44, padding: 0, cursor: 'pointer',
        border: 'none', background: 'transparent', color: '#1a1815', fontFamily: 'inherit', fontSize: 13, textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3 }}>{ask.right || 'No, that\u2019s the ' + (ask.period || 'yearly') + ' amount'}</button>}
    </div>
  );
}
window.BoxHint = BoxHint; window.BoxAsk = BoxAsk; window.cvUseAmount = cvUseAmount;
// "Enter mine" on Results and "Keep going" on the opening screen: open the questions at the first box that
// still holds an example, with the cursor in it. The chapter page picks the box up when it appears.
const CV_FOCUS_KEY = 'compassFocusBox';
function cvAimAtExample(left) {
  try { sessionStorage.setItem('compassChapter', String(left[0].chapter)); sessionStorage.setItem(CV_FOCUS_KEY, left[0].key); } catch (e) {}   // V20.7: the short path finds its own step from the box
}
function useAimedBox(ref, again) {        // again changes = look once more (V20.7: "Next example")
  React.useEffect(() => {
    let key = null;
    try { key = sessionStorage.getItem(CV_FOCUS_KEY); sessionStorage.removeItem(CV_FOCUS_KEY); } catch (e) {}
    const find = (k) => ref.current && ref.current.querySelector(`[data-ex="${k}"]`), box = key && (find(key) || (key.slice(0, 2) === 'q:' && find(key === 'q:tax' ? 'stateTaxRate' : key.slice(2))));   // V20.7: a yes-or-no question of the short path, in the chapters
    if (!box) return;
    const input = box.querySelector('input'), ask = box.querySelector('[data-hq]');
    // V20.6: a box taller than the screen lands on its top. Centered, "Change these" on Results opened partway down the health costs.
    const tall = !ask && box.getBoundingClientRect().height > ref.current.clientHeight;
    (ask || box).scrollIntoView({ block: ask || tall ? 'start' : 'center' });          // V20.5: a long question starts at its heading
    // The first answer in a tall box, not its first number: that can be far below, and a phone scrolls to whatever has the cursor.
    const first = ask || (tall && box.querySelector('[data-hrecap],[data-hcard]'));
    if (first) cvFocus(first); else if (input) input.focus({ preventScroll: true });
  }, [again]);
}
// One line at the top of the questions, only while something is marked.
function ExampleLegend({ style }) {
  const plan = React.useContext(CvPlan);
  if (!plan || !plan.left.length) return null;
  return <p style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, lineHeight: 1.5, margin: '0 0 20px', color: '#1a1815', ...style }}>
    Boxes marked <span style={{ color: '#9c4b3e', fontWeight: 600 }}>Example</span> hold our numbers, not yours. Type yours over them.</p>;
}
// How many examples a chapter still holds, for the chapter list: a tick on a chapter nobody filled in was wrong.
function cvChapterLeft(plan, i) { return plan ? plan.left.filter(e => e.chapter === i).length : 0; }
Object.assign(window, { cvAimAtExample, useAimedBox, ExampleLegend, cvChapterLeft });
// The question for one Social Security box, or null. `set` writes that box.
function cvAskMonthlySS(params, key, set) {
  const n = window.PlanRefresh.monthlySSNote(params[key]);
  return n ? { key, value: params[key], text: n.text, button: 'Yes, use $' + n.yearly.toLocaleString('en-US') + ' a year', fixed: n.yearly, apply: () => set(n.yearly) } : null;
}
// V20.4: the same question for a pension box.
function cvAskMonthlyPension(params, key, set) {
  const n = window.PlanRefresh.monthlyPensionNote(params[key], params, key);
  return n ? { key, value: params[key], text: n.text, button: 'Yes, use $' + n.yearly.toLocaleString('en-US') + ' a year', fixed: n.yearly, apply: () => set(n.yearly) } : null;
}
// V20.6: the same question the other way round, for the monthly rent box.
function cvAskYearlyRent(params, set) {
  const n = window.PlanRefresh.yearlyRentNote(params.monthlyRent);
  return n ? { key: 'monthlyRent', value: params.monthlyRent, text: n.text, period: 'monthly', button: 'Yes, use $' + n.monthly.toLocaleString('en-US') + ' a month', fixed: n.monthly, apply: () => set(n.monthly) } : null;
}
// V20.8: for the monthly house payment box.
function cvAskYearlyPayment(params, set) {
  const n = window.PlanRefresh.yearlyPaymentNote(params);
  return n ? { key: 'mortgagePayment', value: params.mortgagePayment, text: n.text, period: 'monthly', button: 'Yes, use $' + n.monthly.toLocaleString('en-US') + ' a month', fixed: n.monthly, apply: () => set(n.monthly) } : null;
}
// V20.8: $0 of tax and insurance on a home with no house payment. There is no amount to offer, so `type` puts the cursor in the box instead.
function cvAskZeroHome(params) {
  const n = window.PlanRefresh.zeroHomeCostNote(params);
  return n ? { key: 'propertyTax', value: params.propertyTax, text: n.text, type: true, button: 'Enter my yearly cost', right: 'Yes, it\u2019s $0' } : null;
}
// V20.4: under the tax and insurance box, how the house payment was split, or that this comes on top of it.
function cvHousingHint(p) {
  if (p.housingType !== 'own' || !(p.mortgagePayment > 0) || !(p.propertyTax > 0) || p.paymentIncludes === 'ask') return null;
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US'), monthly = p.propertyTax / 12;
  if (p.paymentIncludes === 'no') return 'Counted on top of your ' + usd(p.mortgagePayment) + ' payment: about ' + usd(monthly) + ' a month.';
  if (monthly > p.mortgagePayment) return null;                          // PlanRefresh asks about that one
  const loan = Math.round(window.MockEngine.loanPart(p));                // the two add up to the payment on screen
  return 'Of your ' + usd(p.mortgagePayment) + ' payment, about ' + usd(loan) + ' is the loan, which ends at ' + p.mortgageLastAge + '. The other ' + usd(p.mortgagePayment - loan) + ' goes on.';
}
// V20.7: and for a year's everyday spending or pay (from = the smallest amount worth asking about).
function cvAskMonthlyPay(params, key, set) { return cvAskMonthlyYear(params, key, window.PlanRefresh.PAY_MONTHLY_MIN, set); }      // V20.8
function cvAskMonthlyYear(params, key, from, set) {
  const n = window.PlanRefresh.monthlyYearNote(params[key], from);
  return n ? { key, value: params[key], text: n.text, button: 'Yes, use $' + n.yearly.toLocaleString('en-US') + ' a year', fixed: n.yearly, apply: () => set(n.yearly) } : null;
}
Object.assign(window, { cvAskMonthlyPension, cvAskYearlyRent, cvAskYearlyPayment, cvAskZeroHome, cvAskMonthlyYear, cvAskMonthlyPay, cvHousingHint });
// V20.4 (Cris, 2026-12-25): under the after-65 health box: what the example stands for, one tap for a Medigap supplement, and how to
// adjust it for the care someone expects. Reading it is optional; it adds no question. Both layouts.
function HealthNeeds({ value, onUse }) {
  const H = window.MockEngine.HEALTH65, usd = (n) => '$' + n.toLocaleString('en-US');
  const plan = React.useContext(CvPlan);
  const old = window.MockEngine.EARLIER_SAMPLE_HEALTH65.includes(value), kept = plan && plan.kept && plan.kept.healthcare65 === value;
  const font = { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, lineHeight: 1.5, color: '#1a1815' };
  const offer = (amount, label) => (
    <button type="button" onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); onUse(amount); }} style={{ ...font, display: 'block', marginTop: 8, minHeight: 44,
      padding: '6px 14px', cursor: 'pointer', border: '1px solid #1a1815', background: 'transparent', fontWeight: 600, textAlign: 'left' }}>{label}</button>
  );
  const head = { fontWeight: 600, marginTop: 10 }, list = { margin: '2px 0 0', paddingLeft: 18 };
  return (
    <div style={{ marginTop: 8 }}>
      {value === H.typical && <BoxHint text={'About what a typical person on Medicare Advantage pays. ' + usd(window.MockEngine.PART_B.annual) + ' of it is the basic Medicare premium, which usually comes out of the Social Security check.'} />}
      {value === H.medigap && <BoxHint text="About what a typical person with a Medigap supplement pays, Medicare premiums included." />}
      {(old || value === H.medigap) && offer(H.typical, (old ? 'Use the typical ' : 'No Medigap: use ') + usd(H.typical))}
      {(old || value === H.typical) && offer(H.medigap, 'I have or want Medigap: use ' + usd(H.medigap))}
      {old && !kept && plan && plan.keep && <button type="button" onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); plan.keep('healthcare65', value); }} style={{ ...font, display: 'block', marginTop: 6, minHeight: 44, padding: 0,
        cursor: 'pointer', border: 'none', background: 'transparent', textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3 }}>{usd(value)} is right for me</button>}
      <details style={{ ...font, marginTop: 6 }}>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><span className="cv-chev" aria-hidden="true" /><span>Adjust it for the care you expect</span></summary>
        <div style={{ ...head, marginTop: 0 }}>Go higher for</div>
        <ul style={list}>
          <li>A Medigap supplement: insurance you buy to cover what Original Medicare doesn&rsquo;t. A typical person with one pays about {usd(H.medigap)} in all.</li>
          <li>An ongoing condition. In a typical year, diabetes adds roughly $250 and heart disease roughly $500.</li>
          <li>Costly medicines. With a Medicare drug plan, the most you&rsquo;d pay for covered drugs in 2027 is $2,400.</li>
          <li>Dental work, hearing aids or glasses. Original Medicare mostly doesn&rsquo;t pay for these. Many Advantage plans pay part.</li>
        </ul>
        <div style={head}>Go lower if</div>
        <ul style={list}><li>A former employer, the military or your state pays some of your premiums or bills.</li></ul>
        <div style={head}>Leave out</div>
        <ul style={list}>
          <li>The extra Medicare premium for higher incomes. Compass adds that for you.</li>
          <li>A nursing home or long-term help at home. This figure doesn&rsquo;t cover either, and they can cost far more.</li>
        </ul>
        <p style={{ margin: '10px 0 0' }}>About 1 in 10 people pay $9,000 or more in a year, so try a higher number too and see if your plan still holds up.</p>
        <p style={{ margin: '8px 0 0', color: 'rgba(26,24,21,0.7)' }}>Both amounts are rounded estimates for 2027: Medicare&rsquo;s premium, average plan premiums (Medicare and KFF), and about $900 for copays, drugs and dental, based on what a Wharton study found people typically pay.</p>
      </details>
    </div>
  );
}
window.HealthNeeds = HealthNeeds;
// ---- V20.5 (Cris, 2026-12-26): health costs, one person at a time ----------------------------------------------------
// Whose plan covers each of you until 65, asked only of someone who stops work before then. The answer sets both amounts (see
// real-engine.js healthCosts); everything else here is optional. One component for both layouts, so they can't drift apart.
const HC_FONT = { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13, lineHeight: 1.5, color: '#1a1815' }, HC_SOFT = 'rgba(26,24,21,0.7)', HC_RULE = 'rgba(26,24,21,0.12)';
const HC_DISPLAY = '"DM Serif Display", Georgia, serif';
const hcUsd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const HC_KIND = { military: 'Military (TRICARE)', retiree: 'Teacher or government plan', job: 'A job\u2019s plan', own: 'Buying a plan', unsure: 'Not sure yet' };
const HC_WHO = { me: 'Yes, mine', partner: 'Yes, my partner\u2019s', buy: 'Yes, one we\u2019ll buy', sep: 'No, we\u2019ll each have our own', unsure: 'Not sure yet' };
const HC_WHO_YOU = { me: 'Mine', partner: 'My partner\u2019s', buy: 'One I\u2019ll buy', unsure: 'Not sure yet' };
const HC_WHO_THEM = { partner: 'Theirs', me: 'Mine', buy: 'One they\u2019ll buy', unsure: 'Not sure yet' };
const HC_FULL = 'Compass counts the full price, so your score isn\u2019t too rosy';
const HC_TRS = 'To get it, Texas asks for 30 years of service, or at least 10 years with an age and service that add up to 80.';
// One plain sentence on what an amount is. f is a stretch of years from MockEngine.healthCosts, you = it's the reader's own.
function cvHealthLine(f, you, ctx) {
  const bills = ' plus ' + (ctx.level === 'less' ? 'lower' : ctx.level === 'more' ? 'higher' : 'typical') + ' bills', theirs = you ? 'Your partner\u2019s' : 'Your', own = you ? 'your' : 'their';
  const buy = (ctx.help ? 'the price after the help you count below,' : 'the national average for a mid-priced plan at ' + own + ' age,') + bills + '.' +
    (f.last > f.first && !ctx.help ? ' It goes up with age, from ' + hcUsd(f.first) + ' to ' + hcUsd(f.last) + '.' : f.first !== f.last ? ' It changes from year to year, between ' + hcUsd(Math.min(f.first, f.last)) + ' and ' + hcUsd(Math.max(f.first, f.last)) + '.' : '');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  switch (f.kind) {
    case 'typed': return 'Your own number.';
    case 'plan': return 'The amount already in your plan.';
    case 'military': return 'TRICARE Prime\u2019s yearly fee,' + bills + '.';
    case 'retiree': return 'What a retired Texas teacher pays,' + bills + '. ' + HC_TRS + ' Other plans vary a lot, so use the real price if you know it.';
    case 'spouse': return 'What a Texas teacher pays to add a spouse,' + bills + '. Other plans vary a lot, so use the real price if you know it.';
    case 'spouseLate': return 'Adding a spouse costs a Texas teacher less once the teacher is 65. This is that price,' + bills + '.';
    case 'job': return 'On ' + (you ? 'your partner\u2019s' : 'your') + ' job plan while ' + (you ? 'they still work' : 'you still work') + ': the usual cost of adding someone,' + bills + '.';
    case 'school': return 'On ' + (you ? 'your partner\u2019s' : 'your') + ' school plan while ' + (you ? 'they still work' : 'you still work') + '. The state plan most Texas districts use charges about ' + hcUsd(Math.round(window.MockEngine.HEALTH.school / 100) * 100) + ' or more to add a spouse. This is that,' + bills + '. Big districts and other employers can charge a lot less, so use your real rate.';
    case 'own': return cap(buy);
    case 'ended': return (ctx.plan === 'partner' ? theirs : you ? 'Your' : 'Their') + ' job plan will have ended by then, so this is the cost of buying a plan: ' + buy;
    case 'guess': return 'The full price of buying a plan: ' + buy;
    case 'medigap65': return 'What a typical person with a Medigap supplement pays, Medicare\u2019s own premium included.';
    case 'military65': return 'TRICARE For Life has no fee, but it needs Medicare\u2019s basic plan.';
    case 'retiree65': return 'A Texas teacher\u2019s Medicare plan, with Medicare\u2019s own premium. ' + (ctx.first ? '' : HC_TRS + ' ') + 'Other plans vary a lot.';
    case 'spouse65': return 'What a Texas teacher pays to add a spouse, with Medicare\u2019s own premium. Other plans vary a lot.';
    case 'spouse65early': return 'Texas\u2019s teacher plan sets this price by the teacher\u2019s age, not the spouse\u2019s. Until ' + (you ? 'your partner turns' : 'you turn') + ' 65 it stays at the higher one, with Medicare\u2019s premium on top.';
    default: return 'What a typical person with Medicare Advantage pays, Medicare\u2019s own premium included.';
  }
}
window.cvHealthLine = cvHealthLine;
// Is help with the premium really in the costs? Only at an income between the two lines.
const hcHelped = (p) => { const ME = window.MockEngine; return p.healthIncome !== null && p.healthIncome >= ME.HEALTH.poverty[p.hasPartner ? 1 : 0] && p.healthIncome <= ME.healthHelpLimit(p); };
window.hcHelped = hcHelped;
// Under a number of their own: what belongs in it, and the same amount by the month, because premiums are quoted that way.
function hcOwnHint(value, from65, start) {
  const low = from65 ? window.cvHealth65Note && window.cvHealth65Note(value) : value === 0 ? '$0 means no health costs at all before 65, not even copays.' : undefined;
  return low || (from65 ? 'Used for every year from ' + start + '. Count Medicare\u2019s premium, any other premium and what you pay for care: ' : 'Premiums plus what you pay for care, for a whole year: ') + hcUsd(value) + ' is about ' + hcUsd(value / 12) + ' a month.';
}
const hcSpan = (f, from65, last) => (from65 && last ? 'From ' + f.from : f.to - f.from === 1 ? 'At ' + f.from : f.from + ' to ' + f.to);
function HcLink({ onClick, children, ...rest }) {
  return <button type="button" onClick={onClick} {...rest} style={{ ...HC_FONT, display: 'inline-block', minHeight: 44, padding: 0, cursor: 'pointer', border: 'none', background: 'transparent', textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3 }}>{children}</button>;
}
function HcOption({ on, title, sub, onClick }) {
  return (
    <button type="button" aria-pressed={!!on} onClick={onClick} style={{ ...HC_FONT, display: 'block', width: '100%', minHeight: 56, padding: '9px 14px', marginTop: 8, cursor: 'pointer', textAlign: 'left',
      border: '1px solid ' + (on ? '#1a1815' : 'rgba(26,24,21,0.45)'), background: on ? '#efe9dc' : 'transparent' }}>
      <span style={{ display: 'block', fontWeight: 600, fontSize: 14.5 }}>{title}</span>
      {sub && <span style={{ display: 'block', color: HC_SOFT }}>{sub}</span>}
    </button>
  );
}
// The questions. `ask` is the answer so far, { who, kinds }: nothing is priced from it until it's complete.
function HealthAsk({ params, ask, was, onAnswer, onStep, onKeep }) {
  const ME = window.MockEngine, early = ME.healthCosts(params).early, two = !!params.hasPartner, both = early.length === 2, retire = [params.retireAge, params.spouseRetireAge];
  const span = (i) => (retire[i] === 64 ? 'at 64' : 'from ' + retire[i] + ' to 65'), box = { ...HC_FONT, borderTop: '1px solid ' + HC_RULE, paddingTop: 12, marginTop: 12, scrollMarginTop: 12 };
  const head = { fontFamily: HC_DISPLAY, fontSize: 20, lineHeight: 1.25, margin: '0 0 4px', fontWeight: 400 };
  const keep = onKeep && <div style={{ marginTop: 4 }}><HcLink onClick={onKeep}>Keep my answer</HcLink></div>;
  if (two && !ask.who) {
    const names = both ? HC_WHO : early[0] ? HC_WHO_THEM : HC_WHO_YOU, buy = 'HealthCare.gov or an insurer';
    const sub = both ? { me: 'I\u2019ll add my partner to it', partner: 'I\u2019ll be added to theirs', buy: buy, sep: 'Two different plans', unsure: HC_FULL }
      : early[0] ? { partner: 'From their own career', me: 'I\u2019ll add them to it', buy: buy, unsure: HC_FULL } : { me: 'From my own career', partner: 'I\u2019ll be added to theirs', buy: buy, unsure: HC_FULL };
    const title = both ? 'Will one plan cover you both until 65?' : early[0] ? 'Whose plan will cover your partner ' + span(1) + '?' : 'Whose plan will cover you ' + span(0) + '?';
    return <div role="group" aria-label={title} data-hq="" style={box}><h4 style={head}>{title}</h4>
      {Object.keys(names).map(k => <HcOption key={k} on={was && was.who === k} title={names[k]} sub={sub[k]} onClick={() => (k === 'buy' || k === 'unsure' ? onAnswer(k, [null, null]) : onStep({ who: k, kinds: [null, null] }))} />)}{keep}</div>;
  }
  const sep = !two || ask.who === 'sep', i = !two ? 0 : sep ? (ask.kinds[0] || early.indexOf(0) === -1 ? 1 : 0) : ask.who === 'me' ? 0 : 1, you = i === 0, stop = retire[i];
  // How long a job's plan would last for the person it covers, worked out the same way the cost is.
  const rider = sep ? null : early.find(x => x !== i), stops = you ? 'you stop' : 'they stop';
  let job = 'Ends when ' + stops + ' work at ' + stop + ', so Compass counts buying one';
  if (rider != null) {
    const c = ME.healthCosts(ME.normalizeParams(ME.healthAnswer(params, ask.who, i ? [null, 'job'] : ['job', null])).params), f = ((rider ? c.partner : c.you).before || { phases: [] }).phases, on = f.length && f[0].kind === 'job' ? f[0].to - f[0].from : 0;
    if (on) job = f.length === 1 ? 'Lasts until ' + (rider ? 'your partner is' : 'you\u2019re') + ' 65' : 'Lasts ' + on + (on === 1 ? ' year' : ' years') + ', until ' + stops + ' work at ' + stop + '. Then Compass counts buying one';
  }
  const list = [['military', 'Military', 'TRICARE, from a military retirement'], ['retiree', 'Teacher or government', 'Or another employer\u2019s plan for retirees'], ['job', 'A job', job]]
    .concat(sep ? [['own', you ? 'One I\u2019ll buy' : 'One they\u2019ll buy', 'HealthCare.gov or an insurer']] : [], [['unsure', 'Not sure yet', HC_FULL]]);
  const title = !two ? 'What will cover you ' + span(0) + '?' : sep ? (you ? 'What kind of plan will you have?' : 'What kind of plan will your partner have?') : you ? 'What kind of plan is yours?' : 'What kind of plan is your partner\u2019s?';
  const pick = (k) => {
    const kinds = ask.kinds.slice(); kinds[i] = k;
    if (sep && two && early.some(x => !kinds[x])) onStep({ who: 'sep', kinds: kinds }); else onAnswer(sep ? 'sep' : ask.who, kinds);
  };
  return <div>
    {two && <HcRecap both={both} early={early} who={ask.who} onChange={() => onStep({ who: null, kinds: [null, null] })} />}
    {two && sep && i === 1 && ask.kinds[0] && <div style={{ ...HC_FONT, marginTop: 4 }}>You: <strong>{HC_KIND[ask.kinds[0]]}</strong></div>}
    <div role="group" aria-label={title} data-hq="" style={box}><h4 style={head}>{title}</h4>
      {list.map(o => <HcOption key={o[0]} on={was && was.who === (two ? ask.who : 'sep') && was.kinds[i] === o[0]} title={o[1]} sub={o[2]} onClick={() => pick(o[0])} />)}{keep}</div></div>;
}
function HcRecap({ both, early, who, onChange }) {
  const names = both ? HC_WHO : early[0] ? HC_WHO_THEM : HC_WHO_YOU;
  return <div data-hrecap="" role="group" aria-label="Whose health plan" style={{ ...HC_FONT, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0 14px', borderTop: '1px solid ' + HC_RULE, marginTop: 12 }}>
    <span>{both ? 'One plan for you both?' : 'Whose plan?'} <strong>{who === 'sep' ? 'No, one each' : names[who]}</strong></span><HcLink onClick={onChange}>Change</HcLink></div>;
}
// One person's two costs. set(patch) writes settings of the plan.
function HealthCard({ params, i, set, compact, onOne, onMove, brief }) {
  const ME = window.MockEngine, c = ME.healthCosts(params), side = i ? c.partner : c.you, you = i === 0, key = (k) => (i ? 'spouse' + k.charAt(0).toUpperCase() + k.slice(1) : k);
  const plan = params[key('healthPlan')], level = params[key('healthLevel')], ctx = { level: level, plan: plan, help: hcHelped(params) && c.buying.indexOf(i) !== -1, first: !!side.before };
  const first = side.before && side.before.phases[0].kind, last = side.after.phases.length ? side.after.phases[side.after.phases.length - 1].kind : 'advantage65';
  const guess = side.before && side.before.phases.some(f => f.kind === 'guess');
  const title = !side.before ? 'Medicare' : guess ? 'Not sure yet' : plan === 'partner' ? (you ? 'On your partner\u2019s plan' : 'On your plan') : plan === 'own' ? 'Buying a plan' : plan === 'ask' ? 'Your own number' : HC_KIND[plan];
  const block = (part, from65) => {
    if (!part || !part.phases.length) return null;
    const k = key(from65 ? 'healthFrom65' : 'healthBefore'), start = part.phases[0].from, name = from65 ? 'From ' + start : start === 64 ? 'At 64' : start + ' to 65', label = (you ? 'Your' : 'Partner\u2019s') + ' health cost / yr ' + name.toLowerCase();
    return (
      <div data-box="" style={{ borderTop: '1px solid ' + HC_RULE, paddingTop: 10, marginTop: 10 }}>
        {part.typed ? <React.Fragment>
          <div style={{ ...HC_FONT, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>{name}, a year</div>
          <NumericStepper label={label} value={params[k]} onChange={v => set({ [k]: v })} min={0} max={60000} step={500} format={hcUsd}
            buttonStyle={{ width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(26,24,21,0.2)', background: 'transparent', color: '#1a1815', cursor: 'pointer', fontSize: 20, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}
            rowStyle={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #1a1815', paddingBottom: 6 }}
            inputStyle={{ width: '100%', minWidth: 0, margin: '0 8px', padding: '2px 4px', border: 'none', borderRadius: 2, textAlign: 'center', fontFamily: HC_DISPLAY, fontSize: 26, color: '#1a1815', fontVariantNumeric: 'tabular-nums', cursor: 'text' }}
            errorStyle={{ marginTop: 6, color: '#9c4b3e', fontSize: 12, lineHeight: 1.35 }} />
          <BoxHint text={hcOwnHint(params[k], from65, start)} />
          <HcLink onClick={(e) => { if (plan === 'ask' && !from65) onMove(); else cvFocus(e.currentTarget.closest('[data-box]')); set({ [k]: null }); }}>Use Compass&rsquo;s estimate</HcLink>
        </React.Fragment> : <React.Fragment>
          {part.phases.map((f, n) => <div key={f.from} style={{ marginTop: n ? 10 : 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <span style={{ ...HC_FONT, fontWeight: 600 }}>{hcSpan(f, from65, n === part.phases.length - 1)}{from65 && f.kind === 'advantage65' && level === 'typical' && <span style={{ marginLeft: 8 }}><ExampleTag k="healthcare65" /></span>}</span>
              <span style={{ ...HC_FONT, whiteSpace: 'nowrap' }}><strong style={{ fontFamily: HC_DISPLAY, fontSize: 23, fontWeight: 400 }}>{hcUsd(f.amount)}</strong> a year</span></div>
            <div style={{ ...HC_FONT, color: HC_SOFT, textWrap: 'pretty' }}>{cvHealthLine(f, you, ctx)}</div></div>)}
          <HcLink aria-label={'Use my own number for ' + label} onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); set({ [k]: Math.round(part.average / 100) * 100 }); }}>Use my own number</HcLink>
          {from65 && now === 'partner' && <div style={{ ...HC_FONT, color: HC_SOFT }}>Medicare Advantage on {you ? 'your' : 'their'} own is about {hcUsd(price('advantage'))} a year. Compare what each covers.
            <div><HcLink onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); set({ [key('health65Plan')]: 'advantage' }); }}>Count Medicare Advantage instead</HcLink></div></div>}
        </React.Fragment>}
      </div>
    );
  };
  const now = last === 'typed' ? null : /^spouse65/.test(last) ? 'partner' : last.replace('65', '');
  const price = (pick) => { const t = ME.healthCosts(ME.normalizeParams({ ...params, [key('health65Plan')]: pick, [key('healthFrom65')]: null }).params); const f = (i ? t.partner : t.you).after.phases; return f.length ? f[f.length - 1].amount : 0; };   // what it settles at, as on the card
  const kinds = [['advantage', 'Medicare Advantage', 'A private plan that replaces Original Medicare'], ['medigap', 'Medicare with Medigap', 'Extra insurance that pays most of what Medicare doesn\u2019t'], ['military', 'TRICARE For Life (military)'], ['retiree', (you ? 'My' : 'Their') + ' teacher or government plan']]
    .concat(params.hasPartner ? [['partner', (you ? 'My partner\u2019s' : 'Your') + ' teacher or government plan']] : []);
  const seg = [['less', 'Less'], ['typical', 'Typical'], ['more', 'More']], levelled = !(side.after.typed && (!side.before || side.before.typed));
  return (
    <div role="group" aria-label={(you ? 'Your' : 'Your partner\u2019s') + ' health costs'} data-hcard={i} style={{ border: '1px solid rgba(26,24,21,0.3)', padding: compact ? '12px 14px 4px' : '14px 18px 6px', marginTop: compact ? 14 : 0, minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}><div>
        {params.hasPartner && <div style={{ ...HC_FONT, fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: HC_SOFT }}>{you ? 'You' : 'Your partner'}</div>}
        <div style={{ fontFamily: HC_DISPLAY, fontSize: 19, lineHeight: 1.25 }}>{title}</div></div>
        {onOne && <HcLink aria-label={'Change ' + (you ? 'your' : 'your partner\u2019s') + ' plan'} onClick={onOne}>Change</HcLink>}</div>
      {!side.before && !side.after.phases.length && <p style={{ ...HC_FONT, color: HC_SOFT }}>The plan ends before {you ? 'you stop' : 'they stop'} work, so there&rsquo;s nothing to count.</p>}
      {block(side.before, false)}{block(side.after, true)}
      {!brief && <details style={{ ...HC_FONT, borderTop: '1px solid ' + HC_RULE, marginTop: 4 }}>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><span className="cv-chev" aria-hidden="true" /><span>Adjust it for {you ? 'your' : 'their'} health or Medicare plan</span></summary>
        {levelled && <React.Fragment>
          <div style={{ color: HC_SOFT, marginBottom: 6 }}>Optional. Compared with other people {you ? 'your' : 'their'} age, will {you ? 'you' : 'they'} pay for care, medicines and dental:</div>
          <div role="group" aria-label="Health bills" style={{ display: 'flex', border: '1px solid #1a1815' }}>{seg.map((s, n) => <button key={s[0]} type="button" aria-pressed={level === s[0]} onClick={() => set({ [key('healthLevel')]: s[0] })}
            style={{ ...HC_FONT, flex: '1 1 0', minWidth: 0, minHeight: 44, padding: 0, cursor: 'pointer', border: 'none', borderLeft: n ? '1px solid #1a1815' : 'none', fontWeight: 600, background: level === s[0] ? '#1a1815' : 'transparent', color: level === s[0] ? '#f6f2ea' : '#1a1815' }}>{s[1]}</button>)}</div>
          <div style={{ color: HC_SOFT, margin: '6px 0 12px' }}>{level === 'less' ? 'Few visits and no regular medicines. Our estimate of what the lowest 1 in 4 pay.' : level === 'more' ? 'An ongoing condition, costly medicines or a lot of dental work. Our estimate of what the highest 1 in 4 pay.' : 'What the person in the middle pays.'}</div>
        </React.Fragment>}
        {now && <React.Fragment><div style={{ fontWeight: 600 }}>From 65, {you ? 'I' : 'they'} expect to have</div>
          <div role="group" aria-label="Coverage from 65">{kinds.map(o => <button key={o[0]} type="button" aria-pressed={now === o[0]} onClick={() => set({ [key('health65Plan')]: o[0] })}
            style={{ ...HC_FONT, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, width: '100%', minHeight: 44, padding: '6px 10px', marginTop: 6, cursor: 'pointer', textAlign: 'left', border: '1px solid ' + (now === o[0] ? '#1a1815' : HC_RULE), background: now === o[0] ? '#efe9dc' : 'transparent' }}>
            <span style={{ fontWeight: now === o[0] ? 600 : 400 }}>{o[1]}{o[2] && <span style={{ display: 'block', color: HC_SOFT, fontWeight: 400 }}>{o[2]}</span>}</span><span style={{ whiteSpace: 'nowrap' }}>{hcUsd(price(o[0]))}</span></button>)}</div></React.Fragment>}
        <p style={{ margin: '10px 0' }}>Leave out nursing homes and long-term help at home: Compass doesn&rsquo;t count those. It does add the extra Medicare premium for higher incomes by itself. With a Medicare drug plan, the most you&rsquo;d pay for covered drugs in 2027 is $2,400.</p>
      </details>}
    </div>
  );
}
// Help with the premium of a plan someone buys. Never counted unless they enter an income: Compass can't see theirs well enough to promise it.
function HealthHelp({ params, set }) {
  const ME = window.MockEngine, two = !!params.hasPartner, limit = hcUsd(ME.healthHelpLimit(params)), who = two ? 'two people' : 'one person', income = params.healthIncome, line = ME.HEALTH.poverty[two ? 1 : 0], ref = React.useRef(null);
  // Someone still earning while the other one buys a plan: their pay is part of the household's income.
  const starts = (i) => { const c = ME.healthCosts(params), f = (i ? c.partner : c.you).before.phases.find(x => x.kind === 'own' || x.kind === 'ended'); return f.from - (i ? params.spouseAge : params.currentAge); };
  const works = !two ? null : ME.healthCosts(params).buying.map(i => (i ? { you: true, amount: params.salary, left: params.retireAge - params.currentAge, from: starts(1) }
    : { you: false, amount: params.spouseSalary, left: params.spouseRetireAge - params.spouseAge, from: starts(0) })), pay = works && works.find(x => x.left > x.from && x.amount > 0);
  const wrap = { ...HC_FONT, borderLeft: '2px solid #9c4b3e', paddingLeft: 12, marginTop: 16, maxWidth: 680 };
  if (income === null) return <div data-help="" ref={ref} style={wrap}><strong>No help with the premium is counted.</strong> There is some for incomes up to {limit} a year for {who}, and one dollar over ends it. Pay, pensions, Social Security, withdrawals from a 401(k) or traditional IRA, Roth conversions and gains all count.
    <div><HcLink onClick={() => { cvFocus(ref.current); set({ healthIncome: 0 }); }}>Count help at an income I enter</HcLink></div></div>;
  return <div data-help="" data-box="" data-ex="healthHelp" ref={ref} style={wrap}><strong>Help with the premium</strong>
    <div style={{ margin: '6px 0' }}>{two ? 'Your income together' : 'Your income'} in a year when you&rsquo;re buying a plan, in today&rsquo;s dollars. Add up any pay, pensions, Social Security, withdrawals from a 401(k) or traditional IRA, Roth conversions and gains:</div>
    <NumericStepper label={(two ? 'Your income together' : 'Your income') + ' before 65'} value={income} onChange={v => set({ healthIncome: v })} min={0} max={1000000} step={5000} format={hcUsd}
      buttonStyle={{ width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(26,24,21,0.2)', background: 'transparent', color: '#1a1815', cursor: 'pointer', fontSize: 20, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}
      rowStyle={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #1a1815', paddingBottom: 6, maxWidth: 340 }}
      inputStyle={{ width: '100%', minWidth: 0, margin: '0 8px', padding: '2px 4px', border: 'none', borderRadius: 2, textAlign: 'center', fontFamily: HC_DISPLAY, fontSize: 26, color: '#1a1815', fontVariantNumeric: 'tabular-nums', cursor: 'text' }}
      errorStyle={{ marginTop: 6, color: '#9c4b3e', fontSize: 12, lineHeight: 1.35 }} />
    <div style={{ marginTop: 6 }}>{income === 0 ? 'Nothing is counted until you type an income. Help ends above ' + limit + '.' : income > ME.healthHelpLimit(params) ? 'Over ' + limit + ' for ' + who + ' there\u2019s no help, so the full price is counted.' : income < line ? 'Under ' + hcUsd(line) + ' for ' + who + ' there\u2019s usually no help with these plans, so the full price is counted. Medicaid may cover you instead, depending on your state.'
      : 'Help is counted in the costs above, at the 2027 rules. If your real income ends up over ' + limit + ', it all goes away, so leave some room.'}</div>
    {pay && income > 0 && income < pay.amount && <div style={{ marginTop: 6 }}>{pay.you ? 'Your' : 'Your partner\u2019s'} {hcUsd(pay.amount)} pay counts too, in the years {pay.you ? 'you' : 'they'} still work.</div>}
    <HcLink onClick={() => { cvFocus(ref.current); set({ healthIncome: null }); }}>Don&rsquo;t count any help</HcLink></div>;
}
// The healthcare part of the Spending chapter. `boxes` = the two boxes every plan had until V20.5, which a plan keeps until it's answered.
// `brief` (V20.7) = on the short first path: the finer choices are offered after the score instead.
function HealthCosts({ params, setParams, compact, boxes, brief }) {
  const ME = window.MockEngine, plan = React.useContext(CvPlan), c = ME.healthCosts(params), early = c.early, two = !!params.hasPartner, each = params.healthEach, was = ME.healthAsked(params);
  // "Change my answer" on Results opens the question itself.
  const [ask, setAsk] = React.useState(() => { try { if (sessionStorage.getItem('compassHealthReask') === '1') { sessionStorage.removeItem('compassHealthReask'); return { who: null, kinds: [null, null] }; } } catch (e) {} return null; }), root = React.useRef(null), moved = React.useRef(false);
  const own = early.length > 0 && early.every(i => (i ? params.spouseHealthBefore : params.healthBefore) !== null);      // their own numbers need no answer
  const asking = early.length > 0 && (!!ask || (each ? !was && !own : !(plan && plan.kept && plan.kept.healthcare === params.healthcare)));
  // After a tap that swaps the question, the keyboard and the eye go to what came next.
  React.useEffect(() => {
    if (!moved.current || !root.current) return; moved.current = false;
    const next = root.current.querySelector(asking ? '[data-hq]' : '[data-hrecap],[data-hcard]'); if (!next) return;
    cvFocus(next); const top = next.getBoundingClientRect().top; if (top < 70 || top > window.innerHeight - 160) next.scrollIntoView({ block: asking ? 'start' : 'center' });
  });
  const go = (a) => { moved.current = true; setAsk(a); }, set = (patch) => setParams(p => ({ ...p, ...patch })), io = window.CompassIO || {};
  const answer = (who, kinds) => {
    if (!each) io._healthBefore = { healthcare: params.healthcare, healthcare65: params.healthcare65 };                  // for "Put them back"
    setParams(p => ME.healthAnswer(p, who, kinds)); go(null);
  };
  const back = io._healthBefore, soft = { ...HC_FONT, fontSize: 14, color: HC_SOFT, margin: '0 0 4px', maxWidth: 680, textWrap: 'pretty' };
  const stops = early.length === 2 ? 'you both stop work' : early[0] ? 'your partner stops work' : 'you stop work';
  const intro = !early.length ? (two ? 'You\u2019ll both have Medicare when you retire. These are typical costs, for each of you.' : 'You\u2019ll have Medicare when you retire. This is a typical cost.')
    : 'Medicare starts at 65, and ' + stops + ' before that.' + (asking && !each ? ' Say who will cover ' + (early.length === 2 ? 'you' : early[0] ? 'them' : 'you') + ' and Compass works out a cost that fits. Until then it keeps the ' + (two ? 'amounts below, for each of you.' : 'amounts below.') : '');
  return (
    <div ref={root} data-ex="healthAsk" style={{ gridColumn: '1 / -1', marginBottom: compact ? 22 : 8, scrollMarginTop: 56 }}>
      {(each || early.length > 0) && <p style={soft}>{intro}</p>}
      {asking && <HealthAsk params={params} ask={ask || { who: null, kinds: [null, null] }} was={was} onAnswer={answer} onStep={go} onKeep={was && ask ? () => go(null) : null} />}
      {asking && each && !was && <div><HcLink onClick={() => { moved.current = true; const v = {}; early.forEach(i => { v[i ? 'spouseHealthBefore' : 'healthBefore'] = Math.round(((i ? c.partner : c.you).before || { average: params.healthcare }).average / 100) * 100; }); setAsk(null); set(v); }}>Skip this and type my own amounts</HcLink></div>}
      {!each && early.length > 0 && !asking && <HcLink onClick={() => go({ who: null, kinds: [null, null] })}>Work it out from who covers {early.length === 2 ? 'you' : early[0] ? 'them' : 'you'}</HcLink>}
      {!each && <div style={compact ? { marginTop: 18 } : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(max(190px, calc((100% - 56px) / 3)), 1fr))', gap: '24px 28px', marginTop: early.length ? 20 : 0 }}>{boxes}</div>}
      {!each && !early.length && two && <HcLink onClick={() => { moved.current = true; set(ME.healthSplit(params, true)); }}>Set a different cost for each of you</HcLink>}
      {each && !asking && <React.Fragment>
        {early.length > 0 && two && was && <HcRecap both={early.length === 2} early={early} who={was.who} onChange={() => go({ who: null, kinds: [null, null] })} />}
        {early.length > 0 && !was && <HcLink onClick={() => go({ who: null, kinds: [null, null] })}>Work it out from who covers {early.length === 2 ? 'you' : early[0] ? 'them' : 'you'}</HcLink>}
        {back && <div role="note" style={{ ...HC_FONT, borderLeft: '2px solid #9c4b3e', paddingLeft: 12, margin: '10px 0 14px', maxWidth: 680 }}>These replace the amounts your plan had: {hcUsd(back.healthcare)} before 65 and {hcUsd(back.healthcare65)} from 65{two ? ', for each of you' : ''}. You can put them back until you close Compass.
          <div><HcLink onClick={() => { const b = io._healthBefore; io._healthBefore = null; go(null); set({ healthEach: false, healthcare: b.healthcare, healthcare65: b.healthcare65 }); }}>Put them back</HcLink></div></div>}
        <div style={compact ? {} : { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 20, alignItems: 'start', maxWidth: two ? 900 : 460, marginTop: 12 }}>
          {[0, 1].slice(0, two ? 2 : 1).map(i => <HealthCard key={i} i={i} params={params} set={set} compact={compact} brief={brief} onMove={() => { moved.current = true; }} onOne={was && early.indexOf(i) !== -1 && (was.who === 'sep') ? () => { const kinds = was.kinds.slice(); kinds[i] = null; go({ who: two ? 'sep' : null, kinds: kinds }); } : null} />)}</div>
        {c.buying.length > 0 && !brief && <HealthHelp params={params} set={set} />}
      </React.Fragment>}
      <p style={{ ...HC_FONT, color: HC_SOFT, margin: '14px 0 0' }}>In today&rsquo;s dollars. {brief ? 'After your score, you can adjust these for your health and your Medicare plan.' : 'Health costs grow ' + params.healthcareInflation + '% a year here. You can change that under Fine-tuning.'}</p>
    </div>
  );
}
// Under the older "Healthcare / yr to 65" box: one tap says that amount is right, which puts the question away.
function HealthKeep({ value, two }) {
  const plan = React.useContext(CvPlan);
  if (!plan || !plan.keep || (plan.kept && plan.kept.healthcare === value)) return null;
  return <HcLink onClick={(e) => { cvFocus(e.currentTarget.closest('[data-box]')); plan.keep('healthcare', value); }}>{hcUsd(value)} is right for {two ? 'us' : 'me'}</HcLink>;
}
window.HealthCosts = HealthCosts; window.HealthKeep = HealthKeep;
const CV_PAYMENT_OPTIONS = [{ v: 'ask', label: 'Choose one' }, { v: 'yes', label: 'Yes, both' }, { v: 'no', label: 'No, separately' }];
window.CV_PAYMENT_OPTIONS = CV_PAYMENT_OPTIONS;
// The line under a couple's lower Social Security box when the spousal benefit adds to it.
function cvTopUpHint(params, key) {
  const t = window.MockEngine.spousalTopUp(params);
  if (!t || (t.who === 'user' ? 'ssBenefit' : 'spouseSS') !== key || window.PlanRefresh.monthlySSNote(params[key])) return null;
  return 'Compass adds up to $' + Math.round(t.amount).toLocaleString('en-US') + ' a year in spousal benefits, because half of ' +
    (t.who === 'user' ? 'your partner\u2019s benefit is more than yours' : 'your benefit is more than theirs') + '. It\u2019s less if ' + (t.who === 'user' ? 'you claim' : 'they claim') + ' before 67. This assumes you\u2019re married.';
}
// V20.9: a state tax rate can have two decimals (Illinois, 4.95). One that doesn't need them still shows one: 4.0, 5.5.
function cvTaxRate(v) { return v.toFixed(Math.round(v * 100) % 10 ? 2 : 1); }
window.cvTaxRate = cvTaxRate;
window.cvAskMonthlySS = cvAskMonthlySS; window.cvTopUpHint = cvTopUpHint;

// V20.9: the icon still looks 15px and takes 15px of the line. What can be tapped around it is 44px. Only the icon itself opens on hover, so a
// mouse crossing a label doesn't.
function InfoTip({ field, label, text, theme }) {
  const t = theme || {};
  const ink = t.ink || '#1a1815';
  const ink50 = t.ink50 || 'rgba(26,24,21,0.5)';
  const paper = t.paper || '#fff';
  const rule = t.rule || 'rgba(0,0,0,0.15)';
  const body = t.body || 'Inter, system-ui, sans-serif';
  const detail = text || (field && FIELD_INFO[field] && FIELD_INFO[field].detail) || '';
  const [open, setOpen] = React.useState(false);
  // Measured from the icon when the popover opens, before the browser paints it, and again if the
  // screen changes size while it is open (turning a phone).
  const wrapRef = React.useRef(null);
  const [shift, setShift] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      if (wrapRef.current) setShift(infoTipShift(wrapRef.current.getBoundingClientRect().left, document.documentElement.clientWidth));
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);
  if (!detail) return null;
  return (
    <span
      ref={wrapRef}
      style={{ position: 'relative', display: 'inline-block', width: 15, height: 15, flex: '0 0 auto', verticalAlign: 'middle' }}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={`More about ${label || field || 'this input'}`}
        style={{
          position: 'absolute', left: -14.5, top: -14.5, width: 44, height: 44, borderRadius: '50%', border: 'none',
          background: 'transparent', color: ink50, cursor: 'help', padding: 0, lineHeight: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      ><span onMouseEnter={() => setOpen(true)} style={{ width: 15, height: 15, boxSizing: 'border-box', borderRadius: '50%', border: `1px solid ${ink50}`,
        fontSize: 10, fontStyle: 'italic', fontFamily: 'Georgia, serif', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>i</span></button>
      {open && (
        <span
          role="tooltip"
          style={{
            position: 'absolute', top: 'calc(100% + 7px)', left: shift,
            width: INFO_TIP_WIDTH, background: paper, color: ink, border: `1px solid ${ink}`,
            padding: '11px 13px', fontFamily: body, fontSize: 12, lineHeight: 1.5, fontWeight: 400,
            letterSpacing: 0, textTransform: 'none', zIndex: 50,
            boxShadow: '0 6px 22px rgba(0,0,0,0.16)', textAlign: 'left',
          }}
        >
          {/* The pointer stays under the icon when the popover slides. */}
          <span style={{ position: 'absolute', bottom: '100%', left: Math.min(8 - shift, INFO_TIP_WIDTH - 22),
            width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent',
            borderBottom: `6px solid ${ink}` }} />
          {detail}
        </span>
      )}
    </span>
  );
}

// "65 → 67  ⟲" — shows a changed value and offers a one-click reset to baseline.
function DiffChip({ from, to, onReset, theme }) {
  const t = theme || {};
  const ink = t.ink || '#1a1815';
  const ink50 = t.ink50 || 'rgba(26,24,21,0.5)';
  const accent = (t.accent && t.accent === t.sage && t.sageInk) || t.accent || ink;   // V20.9: small text
  const body = t.body || 'Inter, system-ui, sans-serif';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: body, fontSize: 11.5,
      color: ink, background: t.chipBg || 'rgba(0,0,0,0.04)', border: `1px solid ${t.rule || 'rgba(0,0,0,0.15)'}`,
      padding: '4px 6px 4px 10px', borderRadius: 2, fontVariantNumeric: 'tabular-nums',
    }}>
      <span style={{ color: ink50, textDecoration: 'line-through' }}>{from}</span>
      <span style={{ color: ink50 }}>→</span>
      <span style={{ fontWeight: 600, color: accent }}>{to}</span>
      <button type="button" onClick={onReset} title="Reset to your plan"
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18,
          border: 'none', background: 'transparent', color: ink50, cursor: 'pointer', padding: 0, borderRadius: 2 }}
        onMouseEnter={(e) => { e.currentTarget.style.color = accent; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = ink50; }}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <path d="M2.5 6a3.5 3.5 0 1 1 1 2.45" /><path d="M2.2 3.4v2.3h2.3" />
        </svg>
      </button>
    </span>
  );
}

// V20.4: how an amount fits its box. On an enlarged page the box is a few dozen pixels wide and "$520,000" read "$5". The
// number shrinks a little first; past that the + and - drop below it and it gets the whole row. `text` is the amount's width at
// the normal size, `beside` the room between the buttons, `row` the room without them.
function cvAmountFit(text, beside, row, base) {
  const at = (room) => (text > room ? Math.floor(base * room / text) : base);
  const small = Math.min(base, 20);
  if (at(beside) >= small) return { size: at(beside), stacked: false };
  return { size: Math.max(9, at(row)), stacked: true };
}
window.cvAmountFit = cvAmountFit;
// Editable number with optional step buttons. Typing commits only on Enter or
// blur, so incomplete text never reaches the retirement calculations.
// V20.2: `precision` lets a box accept finer typing than its + and - move (a 4.5% match, a step of 1).
function NumericStepper({ label, value, onChange, onSame, min = 0, max = 9999999, step = 1, precision: typed,
  suffix, format, rowStyle, buttonStyle, inputStyle, errorStyle, belowMin, aboveMax }) {
  const precision = typed != null ? typed : window.NumericEntry.stepPrecision(step);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(String(value));
  const [error, setError] = React.useState('');
  const ignoreBlurRef = React.useRef(false);
  const errorId = React.useId();
  const typedRef = React.useRef(false);      // V20.3: the person typed in the box, even if it's the same number
  const errorRef = React.useRef(null);
  const boxRef = React.useRef(null);
  React.useEffect(() => { if (error && errorRef.current && errorRef.current.scrollIntoView) errorRef.current.scrollIntoView({ block: 'nearest' }); }, [error]);

  // V20.6: the amount was changed from outside the box (a one-tap answer under it), so a refusal of what was typed before is over.
  React.useEffect(() => { if (error) { setError(''); window.NumericEntry.clearRejection(); } }, [value]);

  const errorMessage = (reason, typedValue) => {
    // V20.3: onSame is only passed while the box still holds Compass's example.
    const kept = value === '' ? '' : onSame ? ` Our example (${format ? format(value) : value}${suffix || ''}) is still here.` : ' Your previous value was kept.';
    if (reason === 'precision') return (precision === 0 ? 'Use a whole number.'
      : `Use no more than ${precision} decimal place${precision === 1 ? '' : 's'}.`) + kept;
    if (reason === 'number') return 'Use digits only' + (max >= 10000 ? ', like 72000.' : '.') + kept;
    // A box says what it wants: "$2,150" typed as monthly spending gets "a yearly amount", not just a range.
    const per = /\/ ?yr\b/i.test(label) ? 'yearly amount' : /\/ ?mo\b/i.test(label) ? 'monthly amount' : null;
    if (per && format) return `Enter a ${per} from ${format(min)} to ${format(max)}.` + (aboveMax && typedValue > max ? ' ' + aboveMax : '') + kept;   // V20.6: aboveMax
    // V20.4: a retired 70-year-old who typed 65 was only told "from 71 to 80".
    return `Enter a value from ${min.toLocaleString()} to ${max.toLocaleString()}.` + (belowMin && typedValue < min ? ' ' + belowMin : '') + (aboveMax && typedValue > max ? ' ' + aboveMax : '') + kept;
  };

  const commit = () => {
    if (value === '' && !draft.trim()) { setEditing(false); setDraft(''); setError(''); typedRef.current = false; window.NumericEntry.clearRejection(); return; }      // V20.11: a box with no number yet, left empty
    const parsed = window.NumericEntry.validateDraft(draft, { min, max, precision });
    setEditing(false);
    if (!parsed.ok) {
      setDraft(String(value));
      setError(errorMessage(parsed.reason, parsed.value));
      window.NumericEntry.noteRejection(boxRef.current);           // V20.3: Next stops once instead of hiding this message
      typedRef.current = false;
      return;
    }
    setError('');
    window.NumericEntry.clearRejection();
    setDraft(String(parsed.value));
    if (parsed.value !== value) onChange(parsed.value);
    else if (typedRef.current && onSame) onSame();   // V20.3: typed the example's own number: it's theirs now
    typedRef.current = false;
  };

  const adjust = (direction) => {
    const parsed = editing
      ? window.NumericEntry.validateDraft(draft, { min, max, precision })
      : { ok: true, value };
    const none = value === '' && !(editing && parsed.ok); if (none && direction < 0) { setEditing(false); setDraft(''); return; }      // V20.11: no number yet, so nothing to take from
    const base = none ? min : parsed.ok ? parsed.value : value;
    // V20.2: a stored value can sit outside this box's range (typed in "Update my numbers", or loaded from a
    // file). The range never pulls it the wrong way: + on a $6.5M balance used to drop it to the $5M limit.
    const next = window.NumericEntry.adjustedValue(base, direction * step,
      { min: Math.min(min, base), max: Math.max(max, base), precision });
    setEditing(false);
    setDraft(String(next));
    setError('');
    window.NumericEntry.clearRejection();   // V20.3
    if (next !== value) onChange(next);
  };

  const beginEditing = (input) => {
    if (editing) return;
    ignoreBlurRef.current = false;
    setEditing(true);
    setDraft(String(value));
    setError('');
    window.requestAnimationFrame(() => input.select());
  };

  const shown = editing ? draft : `${format ? format(value) : value}${suffix || ''}`;
  // V20.4: measured, not guessed from the number of characters (cvAmountFit). The hidden copy holds the longer of the amount
  // and what is being typed, at the normal size; the row is watched for zoom, rotation and the web font arriving.
  const baseSize = (inputStyle && inputStyle.fontSize) || 26, stepW = (buttonStyle && buttonStyle.width) || 28;
  const resting = `${format ? format(value) : value}${suffix || ''}`, longest = shown.length > resting.length ? shown : resting;
  const rowRef = React.useRef(null), copyRef = React.useRef(null);
  const [fit, setFit] = React.useState({ size: baseSize, stacked: false });
  React.useLayoutEffect(() => {
    const place = () => {
      if (!rowRef.current || !copyRef.current) return;
      const row = rowRef.current.clientWidth - 12, next = cvAmountFit(copyRef.current.getBoundingClientRect().width, row - 2 * stepW - 20, row, baseSize);
      setFit(f => (f.size === next.size && f.stacked === next.stacked ? f : next));
    };
    place();
    if (!window.ResizeObserver) { window.addEventListener('resize', place); return () => window.removeEventListener('resize', place); }
    const watch = new window.ResizeObserver(place);
    watch.observe(rowRef.current); watch.observe(copyRef.current);
    return () => watch.disconnect();
  }, [longest, baseSize, stepW]);
  return (
    <div ref={boxRef}>
      <div ref={rowRef} style={{ ...rowStyle, position: 'relative', flexWrap: fit.stacked ? 'wrap' : 'nowrap', rowGap: 8 }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', visibility: 'hidden' }}>
          <span ref={copyRef} style={{ display: 'inline-block', whiteSpace: 'pre', fontFamily: inputStyle && inputStyle.fontFamily, fontSize: baseSize,
            fontVariantNumeric: 'tabular-nums' }}>{longest}</span></span>
        <button type="button" aria-label={`Decrease ${label}`} onClick={() => adjust(-1)} style={buttonStyle}>−</button>
        <input
          type="text"
          inputMode={precision > 0 ? 'decimal' : 'numeric'}
          aria-label={`${label}${onSame ? ', example number' : ''}, type an exact value`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          title="Click or tap to type an exact value"
          value={shown} placeholder={value === '' ? 'Type it' : undefined}
          onFocus={(e) => beginEditing(e.currentTarget)}
          onClick={(e) => beginEditing(e.currentTarget)}
          onInput={() => { typedRef.current = true; }}   /* V20.9: 0 typed over a $0 example. The text is the same, so React sends no onChange, only this. */
          onChange={(e) => {
            setEditing(true);
            typedRef.current = true;
            setDraft(e.target.value);
            setError('');
          }}
          onBlur={() => {
            if (ignoreBlurRef.current) {
              ignoreBlurRef.current = false;
              return;
            }
            commit();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              ignoreBlurRef.current = true;
              commit();
              e.currentTarget.blur();
            }
            if (e.key === 'Escape') {
              ignoreBlurRef.current = true;
              typedRef.current = false;                  // V20.9: taken back, so it doesn't count as entered later
              setEditing(false);
              setDraft(String(value));
              setError('');
              e.currentTarget.blur();
            }
          }}
          style={{ ...inputStyle, fontSize: fit.size, ...(fit.stacked ? { order: -1, flex: '1 0 100%', margin: 0 } : null), outline: editing ? '1px solid currentColor' : 'none',
            background: editing ? 'rgba(26,24,21,0.045)' : 'transparent' }}
        />
        <button type="button" aria-label={`Increase ${label}`} onClick={() => adjust(1)} style={buttonStyle}>+</button>
      </div>
      {error && <div id={errorId} ref={errorRef} role="alert" style={{ ...errorStyle, fontSize: 13, fontWeight: 600 }}>{error}</div>}
    </div>
  );
}

Object.assign(window, { FIELD_INFO, InfoTip, infoTipShift, DiffChip, NumericStepper });
