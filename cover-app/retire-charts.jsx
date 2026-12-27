// retire-charts.jsx — Shared, themeable charts for Compass + Cover.
// Every chart takes a `theme` object so it adopts each concept's palette + type:
//   { paper, paperWarm, ink, ink70, ink50, rule, sage, sageInk (small text), sageSoft, amber,
//     amberSoft, rust, rustSoft, clay, claySoft, display, body, accent }
//
// Charts:
//   • BalanceFanChart      — median balance + good/bad market band over time
//   • IncomeSourceChart    — stacked: where each retirement dollar comes from
//   • GlidePathChart       — stock vs bond mix over time
//   • ScenarioCompareChart — success odds across what-if moves, horizontal bars

// V19.8: matches real-engine.js's verdictFor tiers (90 / 80 / 65), so a Try Changes bar
// is always the same color as the Results verdict at that same score.
function rcVerdictColor(rate, th) {
  return rate >= 90 ? th.sage : rate >= 80 ? th.amber : rate >= 65 ? th.rust : th.clay;
}

// Linear-interpolated percentile of an ASCENDING-sorted array.
function rcPercentile(sortedAsc, p) {
  const n = sortedAsc.length;
  if (!n) return 0;
  const idx = (n - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
  return lo === hi ? sortedAsc[lo] : sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

// ── Balance over time, with a P10–P90 band and the P50 (median) line ──────
function BalanceFanChart({ results, theme: th, width = 860, height = 320 }) {
  const path = results.path;
  if (!path || !path.length) return null;
  const W = width, H = height, pad = { l: 62, r: 20, t: 18, b: 36 };
  const ages = path.map(p => p.age);
  // True per-year percentiles across ALL paths: collect each age's balances, sort, then
  // read P10/P50/P90. Built by scanning + per-age sort (NOT Math.max(...spread), which
  // overflows the call stack at high path counts and blanks the app).
  const byAge = {};
  results.paths.forEach(p => p.path.forEach(pt => { (byAge[pt.age] || (byAge[pt.age] = [])).push(pt.balance); }));
  ages.forEach(a => { if (byAge[a]) byAge[a].sort((x, y) => x - y); });
  const p10 = {}, p50 = {}, p90 = {};
  ages.forEach(a => { const arr = byAge[a] || [0]; p10[a] = rcPercentile(arr, 0.10); p50[a] = rcPercentile(arr, 0.50); p90[a] = rcPercentile(arr, 0.90); });
  // Scale to the 90th percentile (not the absolute max) so rare extreme paths don't flatten the chart.
  let maxBal = 1;
  ages.forEach(a => { if (p90[a] > maxBal) maxBal = p90[a]; });
  const minAge = ages[0], maxAge = ages[ages.length - 1];
  const xs = a => pad.l + ((a - minAge) / (maxAge - minAge)) * (W - pad.l - pad.r);
  const ys = b => pad.t + (1 - Math.min(b, maxBal) / maxBal) * (H - pad.t - pad.b);
  let upper = '', lower = '';
  ages.forEach((a, i) => { upper += (i === 0 ? 'M' : 'L') + xs(a) + ',' + ys(p90[a]) + ' '; });
  for (let i = ages.length - 1; i >= 0; i--) lower += 'L' + xs(ages[i]) + ',' + ys(p10[ages[i]]) + ' ';
  let med = '';
  ages.forEach((a, i) => { med += (i === 0 ? 'M' : 'L') + xs(a) + ',' + ys(p50[a]) + ' '; });
  const retireX = xs(results.params.retireAge);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', background: th.paper,
        border: `1px solid ${th.ink}` }}>
        <path d={upper + lower + 'Z'} fill={th.sageSoft} opacity="0.6" />
        <path d={med} fill="none" stroke={th.ink} strokeWidth="2.5" />
        <line x1={retireX} x2={retireX} y1={pad.t} y2={H - pad.b} stroke={th.clay}
          strokeDasharray="5 4" strokeWidth="1.5" />
        <text x={retireX + 7} y={pad.t + 13} fontSize="11" fill={th.clay} fontFamily={th.display}>Retirement</text>
        {[0, 0.5, 1].map(f => {
          const v = maxBal * f;
          return (
            <g key={f}>
              <line x1={pad.l} x2={W - pad.r} y1={ys(v)} y2={ys(v)} stroke={th.rule} />
              {/* V19.14 (Release 3, item 3): hand-rolled "$10506k" style read badly at large
                  balances; reuse the same compact formatter every dollar figure elsewhere in
                  the app already uses ("$10.5M" / "$40k"). Same fix applied to both this chart
                  and the fan chart above — same class of issue, same axis pattern. */}
              <text x={pad.l - 8} y={ys(v) + 4} textAnchor="end" fontSize="11.5" fill={th.ink70}
                fontFamily={th.body}>{window.MockEngine.formatCurrency(v, { compact: true })}</text>
            </g>
          );
        })}
        {[minAge, results.params.retireAge, results.planEndAge].map(a => (
          <text key={a} x={xs(a)} y={H - 13} textAnchor={a === results.planEndAge ? 'end' : 'middle'} fontSize="10.5" fill={th.ink70}
            fontFamily={th.body}>Age {a}{a > results.params.endAge ? ` (partner ${results.params.spouseAge + a - results.params.currentAge})` : ''}</text>
        ))}
      </svg>
      <div style={{ fontSize: 12, color: th.ink70, marginTop: 8, fontFamily: th.body, lineHeight: 1.5 }}>
        Bold line = median (P50) balance at each age. Shaded band = 10th–90th percentile across {(results.paths.length || 0).toLocaleString()} paths;
        four in five futures land inside it. The axis tops out at the 90th percentile, so rarer high outcomes run off the top.
      </div>
    </div>
  );
}

// ── Where each retirement dollar comes from (stacked area) ────────────────
function IncomeSourceChart({ results, theme: th, width = 860, height = 300 }) {
  const data = results.incomeByYear;
  if (!data || !data.length) return null;
  const W = width, H = height, pad = { l: 62, r: 16, t: 18, b: 34 };
  // V20.2: drawn from the year's real money. Each layer is what that source actually paid; the portfolio layer
  // is what was really withdrawn (so it includes tax money, and stops when savings run out); the top layer is
  // bills nobody paid. Before V20.2 everything above guaranteed income was painted "drawn from your portfolio"
  // up to spending, even decades after the balance hit $0.
  const guar = d => d.ss + d.pension + d.other + (d.windfall || 0);
  const earned = d => guar(d) + (d.wages || 0);
  const drawn = d => earned(d) + Math.max(0, d.portfolio);
  const maxNeed = Math.max(...data.map(d => drawn(d) + (d.unpaid || 0)), 1);
  const minAge = data[0].age, maxAge = data[data.length - 1].age;
  const xs = a => pad.l + ((a - minAge) / (maxAge - minAge || 1)) * (W - pad.l - pad.r);
  const ys = v => pad.t + (1 - v / maxNeed) * (H - pad.t - pad.b);
  // cumulative layers, bottom → top: SS, pension+other, portfolio
  const layer = (loFn, hiFn, fill, key) => {
    let up = '', lo = '';
    data.forEach((d, i) => { up += (i === 0 ? 'M' : 'L') + xs(d.age) + ',' + ys(hiFn(d)) + ' '; });
    for (let i = data.length - 1; i >= 0; i--) lo += 'L' + xs(data[i].age) + ',' + ys(loFn(data[i])) + ' ';
    return <path key={key} d={up + lo + 'Z'} fill={fill} />;
  };
  const hasGuar = data.some(d => d.pension + d.other + (d.windfall || 0) > 0);
  const hasUnpaid = data.some(d => (d.unpaid || 0) > 0.5);
  const hasWages = data.some(d => (d.wages || 0) > 0);
  const Legend = ({ c, label, hatch }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: th.ink70 }}>
      <span style={{ width: 12, height: 12, background: hatch ? th.paper : c,
        backgroundImage: hatch ? `repeating-linear-gradient(45deg, ${th.clay}, ${th.clay} 1.5px, transparent 1.5px, transparent 4px)` : 'none',
        border: `1px solid ${hatch ? th.clay : c}` }} />
      {label}
    </span>
  );
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', background: th.paper,
        border: `1px solid ${th.ink}` }}>
        <defs>
          <pattern id="rc-port-hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill={th.paperWarm} />
            <line x1="0" y1="0" x2="0" y2="6" stroke={th.clay} strokeWidth="1.4" opacity="0.55" />
          </pattern>
        </defs>
        {layer(() => 0, d => d.ss, th.sage, 'ss')}
        {layer(d => d.ss, guar, th.amber, 'pen')}
        {layer(guar, earned, th.rust || th.clay, 'wage')}
        {layer(earned, drawn, 'url(#rc-port-hatch)', 'port')}
        {hasUnpaid && layer(drawn, d => drawn(d) + (d.unpaid || 0), th.clay, 'unpaid')}
        {[0, 0.5, 1].map(f => {
          const v = maxNeed * f;
          return (
            <g key={f}>
              <line x1={pad.l} x2={W - pad.r} y1={ys(v)} y2={ys(v)} stroke={th.rule} opacity="0.5" />
              {/* V19.14 (Release 3, item 3): hand-rolled "$10506k" style read badly at large
                  balances; reuse the same compact formatter every dollar figure elsewhere in
                  the app already uses ("$10.5M" / "$40k"). Same fix applied to both this chart
                  and the fan chart above — same class of issue, same axis pattern. */}
              <text x={pad.l - 8} y={ys(v) + 4} textAnchor="end" fontSize="11.5" fill={th.ink70}
                fontFamily={th.body}>{window.MockEngine.formatCurrency(v, { compact: true })}</text>
            </g>
          );
        })}
        {[minAge, Math.round((minAge + maxAge) / 2), maxAge].map(a => (
          <text key={a} x={xs(a)} y={H - 12} textAnchor={a === maxAge ? 'end' : 'middle'} fontSize="10.5" fill={th.ink70}
            fontFamily={th.body}>Age {a}{a > results.params.endAge ? ` (partner ${results.params.spouseAge + a - results.params.currentAge})` : ''}</text>
        ))}
      </svg>
      <div style={{ display: 'flex', gap: 22, marginTop: 12, fontFamily: th.body, flexWrap: 'wrap' }}>
        <Legend c={th.sage} label="Social Security" />
        {hasGuar && <Legend c={th.amber} label="Pension & other income" />}
        {hasWages && <Legend c={th.rust || th.clay} label="Take-home pay (still working)" />}
        <Legend hatch label="Drawn from your portfolio" />
        {hasUnpaid && <Legend c={th.clay} label="Unpaid: savings have run out" />}
      </div>
    </div>
  );
}

// ── Stock vs bond mix over time ───────────────────────────────────────────
function GlidePathChart({ results, theme: th, width = 860, height = 240 }) {
  const data = results.allocByYear;
  if (!data || !data.length) return null;
  const W = width, H = height, pad = { l: 48, r: 16, t: 18, b: 34 };
  const minAge = data[0].age, maxAge = data[data.length - 1].age;
  const xs = a => pad.l + ((a - minAge) / (maxAge - minAge || 1)) * (W - pad.l - pad.r);
  const ys = v => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  let stockUp = '', stockLo = '';
  data.forEach((d, i) => { stockUp += (i === 0 ? 'M' : 'L') + xs(d.age) + ',' + ys(d.stock) + ' '; });
  stockLo = `L${xs(maxAge)},${ys(0)} L${xs(minAge)},${ys(0)} Z`;
  let line = '';
  data.forEach((d, i) => { line += (i === 0 ? 'M' : 'L') + xs(d.age) + ',' + ys(d.stock) + ' '; });
  const retireX = xs(results.params.retireAge);
  const first = data[0], last = data[data.length - 1];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', background: th.amberSoft,
        border: `1px solid ${th.ink}` }}>
        {/* bonds fill the whole field (background tint); stocks overlay from the floor */}
        <path d={stockUp + stockLo} fill={th.sage} opacity="0.85" />
        <path d={line} fill="none" stroke={th.ink} strokeWidth="2" />
        <line x1={retireX} x2={retireX} y1={pad.t} y2={H - pad.b} stroke={th.ink}
          strokeDasharray="5 4" strokeWidth="1.2" opacity="0.6" />
        <text x={retireX + 6} y={pad.t + 12} fontSize="10.5" fill={th.ink70} fontFamily={th.body}>Retirement</text>
        {[0, 50, 100].map(v => (
          <g key={v}>
            <text x={pad.l - 8} y={ys(v) + 4} textAnchor="end" fontSize="11.5" fill={th.ink70}
              fontFamily={th.body}>{v}%</text>
          </g>
        ))}
        <text x={xs(first.age) + 4} y={ys(first.stock / 2) + 4} fontSize="12" fill={th.paper}
          fontFamily={th.display}>{first.stock}% stocks</text>
        <text x={xs(maxAge)} y={ys(95)} textAnchor="end" fontSize="11" fill={th.ink70}
          fontFamily={th.body}>{100 - last.stock}% bonds at {maxAge}</text>
        {[minAge, results.params.retireAge, maxAge].map(a => (
          <text key={a} x={xs(a)} y={H - 12} textAnchor={a === maxAge ? 'end' : 'middle'} fontSize="10.5" fill={th.ink70}
            fontFamily={th.body}>Age {a}{a > results.params.endAge ? ` (partner ${results.params.spouseAge + a - results.params.currentAge})` : ''}</text>
        ))}
      </svg>
    </div>
  );
}

// ── Success odds across what-if moves (horizontal bars) ───────────────────
// V19.3: no longer computes its own odds. Takes precomputed `data` from
// window.MockEngine.computeMoves() — the SAME full-path-count runs that feed the
// Results move cards — so a move can never show two different values on two screens.
// V19.13 (UX-FIX-PLAN Release 2a): at or near the score ceiling every move's bar reads the
// same width as "Your plan today" — several identical full-width bars, all saying "100," rank
// changes that buy nothing. Filter to the same >=1-point set the Results cards and Try Changes
// buttons use (window.cvQualifyingMoves — single source, so this chart can never disagree with
// the cards about which moves qualify), and when none clear the bar, replace the whole chart
// with the same honest empty-state line those surfaces show.
function ScenarioCompareChart({ data, theme: th, labelWidth = 168, baseLabel }) {
  if (!data) return null;
  const base = data.base;
  const qualifying = window.cvQualifyingMoves ? window.cvQualifyingMoves(data.moves)
    : data.moves.filter(m => m.delta >= 1).sort((a, b) => b.delta - a.delta);
  if (qualifying.length === 0) {
    return (
      <div style={{ fontSize: 14, lineHeight: 1.6, color: th.ink70, fontFamily: th.body,
        border: `1px solid ${th.rule}`, background: th.paperWarm, padding: '18px 20px' }}>
        {window.cvNoMoves(base).message}
      </div>
    );
  }
  const rows = [
    { id: 'base', label: baseLabel || 'Your plan today', rate: base, note: 'as entered' },
    ...qualifying.map(m => ({ id: m.id, label: m.title, rate: m.rate, note: m.note })),
    ...(data.combined ? [{ id: 'all', label: 'All together', rate: data.combined.rate, note: 'combined' }] : []),
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontFamily: th.body }}>
      {rows.map(r => {
        const c = rcVerdictColor(r.rate, th);
        const delta = r.rate - base;
        return (
          <div key={r.id} style={{ display: 'grid', gridTemplateColumns: `${labelWidth}px 1fr 96px`,
            alignItems: 'center', gap: 14 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, color: th.ink, fontWeight: r.id === 'base' ? 600 : 400 }}>{r.label}</div>
              <div style={{ fontSize: 11.5, color: th.ink70, letterSpacing: '0.03em' }}>{r.note}</div>
            </div>
            <div style={{ position: 'relative', height: 26, background: th.paperWarm,
              border: `1px solid ${th.rule}` }}>
              <div style={{ position: 'absolute', inset: 0, width: `${r.rate}%`, background: c,
                transition: 'width 400ms cubic-bezier(.2,.7,.3,1), background 300ms' }} />
              {r.id !== 'base' && (
                <div style={{ position: 'absolute', top: -3, bottom: -3, left: `${base}%`,
                  borderLeft: `1.5px dashed ${th.ink}`, opacity: 0.5 }} />
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontFamily: th.display, fontSize: 22, color: th.ink,
                fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{r.rate}</span>
              {r.id !== 'base' && delta !== 0 && (
                <span style={{ fontSize: 11.5, fontWeight: 600, color: delta > 0 ? th.sageInk : th.clay }}>
                  {delta > 0 ? `+${delta}` : delta}
                </span>
              )}
            </div>
          </div>
        );
      })}
      <div style={{ fontSize: 12, color: th.ink70, marginTop: 4, paddingLeft: labelWidth + 14 }}>
        Dashed line marks your plan’s current odds ({base}/100).
        {/* V19.13 (Release 2a): shown wherever per-move deltas sit alongside a combined figure,
            so a 98-99 reading (say +1/+2/+1 that can't sum past 100) doesn't look like broken
            math — points cannot add past 100 by construction. */}
        {data.combined ? ' ' + (window.CV_OVERLAP_FOOTNOTE || 'Moves overlap — together they can’t push past 100.') : ''}
      </div>
    </div>
  );
}

// ── V19.2: Year-by-year table — three coherent "storyline" views ───────────
// Collapsed by default (an expander at the bottom of the Projection screen).
// Views come from results.yearTables (adapter): Average = one steady vol=0 run;
// Rough/Strong = the actual simulated paths at the 10th/90th percentile rank of
// final outcome. Every row reconciles — this doubles as an engine spot-check.
// RC1 (F3e): every money movement has a column, each row reconciles (the "Adds up" column), unpaid
// years are highlighted, and the Results link can open the table on the exact row it named
// (window.__cvYearFocus = { view, age }), with a way back.
function rcRowChecks(r) {
  const bal = r.startBalance + r.growth + r.contributions - r.grossWithdrawals + r.savedBack - r.endBalance;
  const cash = r.retired ? (r.wages + r.ss + r.pensionOther + r.grossWithdrawals + r.windfallToBills + r.unpaid
    - r.expenses - r.taxes - r.payrollTax - (r.savedBack - (r.windfallBanked || 0))) : 0;
  // RC3 (RC1-07): no $0-balance shortcut. The old one-sided test let a row that drew more than it had
  // pass; a $0 row's pre-clamp residue is ~1e-11 over every fixture, well inside the $2 tolerance.
  return { bal, cash, ok: Math.abs(bal) <= 2 && Math.abs(cash) <= 2 };
}
// V20.2: years when one partner still works can bring in more pay than the year's bills. The plan leaves that
// pay out of savings on purpose, so it is explained with a mark of its own instead of "Does not reconcile".
function rcPayLeft(r) {
  const c = rcRowChecks(r);
  // Pay can only be left over in a year that sold nothing beyond required withdrawals and left no bill unpaid.
  const needed = r.grossWithdrawals - (r.rmd || 0) > 2 || r.unpaid > 0.5;
  return r.retired && r.wages > 0 && !needed && Math.abs(c.bal) <= 2 && c.cash > 2 && c.cash <= r.wages + 2 ? c.cash : 0;
}
function YearByYearTable({ results, theme: th }) {
  const focus = React.useRef(window.__cvYearFocus || null);
  const [open, setOpen] = React.useState(!!focus.current);
  const [view, setView] = React.useState(focus.current ? focus.current.view : 'average');
  const [todays, setTodays] = React.useState(false);
  const focusRow = React.useRef(null);
  React.useEffect(() => {
    if (focus.current && focusRow.current) focusRow.current.scrollIntoView({ block: 'center' });
    window.__cvYearFocus = null;                     // consumed once
  }, []);
  const yt = results.yearTables;
  if (!yt) return null;
  const params = results.params;
  const both = params.hasPartner && results.planEndAge > params.endAge;   // V20.3: rows past the plan-to age are the older person's
  const fmt$ = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString();
  const nSims = Number(params.numPaths || 5000).toLocaleString();
  const VIEWS = [
    { id: 'average', label: 'Average markets', blurb: 'Steady projection: markets earn their long-run average every year. It is a baseline, not one of the simulations behind your score.' },
    // RC2 (RC1-11): the actual simulation count, not a hard-coded 5,000.
    { id: 'rough', label: 'Rough markets', blurb: `One simulated future from the ${nSims}: a bad run of luck. Only 1 in 10 turns out worse.` },
    { id: 'strong', label: 'Strong markets', blurb: `One simulated future from the ${nSims}: a good run of luck. Only 1 in 10 turns out better.` }
  ];
  const v = yt[view] || yt.average;
  const rows = v.rows || [];
  const inflRate = (params.inflation || 0) / 100;
  // Today's-$ deflators: cash flows and the start balance use the row's own cumulative
  // inflation; the END balance sits on the NEXT birthday, so it uses the next row's
  // factor — that keeps "End balance" equal to the next row's "Start balance" in BOTH
  // dollar modes (the spot-check property must survive the toggle).
  const endFactor = i => (rows[i + 1] ? rows[i + 1].inflation : rows[i].inflation * (1 + inflRate));
  const d = (val, f) => (todays ? val / f : val);
  const segBtn = (active) => ({
    padding: '9px 14px', cursor: 'pointer', fontFamily: th.body, fontSize: 12,
    letterSpacing: '0.04em', border: `1px solid ${th.ink}`, marginLeft: -1,
    background: active ? th.ink : th.paper, color: active ? th.paper : th.ink
  });
  const thStyle = {
    position: 'sticky', top: 0, zIndex: 1, background: th.paper, textAlign: 'right',
    padding: '8px 10px', fontSize: 11.5, letterSpacing: '0.06em', textTransform: 'uppercase',
    color: th.ink70, borderBottom: `1.5px solid ${th.ink}`, fontFamily: th.body, whiteSpace: 'nowrap'
  };
  const tdStyle = {
    textAlign: 'right', padding: '6px 10px', fontSize: 12.5, color: th.ink,
    fontVariantNumeric: 'tabular-nums', fontFamily: th.body, whiteSpace: 'nowrap'
  };
  const COLS = [
    { key: 'age', label: 'Age', left: true },
    { key: 'startBalance', label: 'Start balance' },
    { key: 'wages', label: 'Wages' },
    { key: 'ss', label: 'Social Security' },
    { key: 'pensionOther', label: 'Pension & other' },
    { key: 'grossWithdrawals', label: 'Withdrawals' },
    { key: 'windfallToBills', label: 'Windfall for bills' },
    { key: 'expenses', label: 'Expenses' },
    { key: 'taxes', label: 'Income tax' },
    { key: 'payrollTax', label: 'Payroll tax' },
    { key: 'unpaid', label: 'Unpaid' },
    { key: 'savedBack', label: 'Saved back' },
    { key: 'contributions', label: 'Contributions' },
    { key: 'growth', label: 'Market growth' },
    { key: 'endBalance', label: 'End balance' },
    // RC2 (RC1-07, Cris 2026-12-12): the check always runs in FUTURE dollars; in Today's view the
    // column says so rather than implying the deflated figures sum exactly.
    { key: 'check', label: todays ? 'Adds up (future $)' : 'Adds up',
      title: 'Checked in future dollars: money in equals money out, and the balance reconciles. In Today\u2019s dollars each figure is deflated separately, so the shown numbers can differ by inflation.' }
  ];
  const money = (val, f) => (Math.abs(val) > 0.5 ? fmt$(d(val, f)) : '—');
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{
        display: 'block', padding: '14px 22px', cursor: 'pointer', background: 'transparent',
        border: `1px solid ${th.ink}`, color: th.ink, fontFamily: th.body, fontSize: 12.5,
        letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        See the year-by-year numbers &darr;
      </button>
    );
  }
  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginBottom: 10 }}>
        <div style={{ display: 'flex' }} role="group" aria-label="Market storyline">
          {VIEWS.map(o => (
            <button key={o.id} onClick={() => setView(o.id)} aria-pressed={view === o.id} style={segBtn(view === o.id)}>{o.label}</button>
          ))}
        </div>
        <div style={{ display: 'flex' }} role="group" aria-label="Dollar basis">
          {[{ id: false, label: 'Future dollars' }, { id: true, label: "Today's dollars" }].map(o => (
            <button key={String(o.id)} onClick={() => setTodays(o.id)} aria-pressed={todays === o.id} style={segBtn(todays === o.id)}>{o.label}</button>
          ))}
        </div>
        {focus.current && window._coverNav && (
          <button onClick={() => window._coverNav('cover')} style={{ background: 'transparent', border: 'none',
            cursor: 'pointer', color: th.ink, fontFamily: th.body, fontSize: 13, fontWeight: 600, minHeight: 44,
            textDecoration: 'underline', textUnderlineOffset: 3 }}>&larr; Back to results</button>
        )}
        <button onClick={() => setOpen(false)} style={{ marginLeft: 'auto', background: 'transparent',
          border: 'none', cursor: 'pointer', color: th.ink70, fontFamily: th.body, fontSize: 12 }}>
          Hide table &uarr;
        </button>
      </div>
      <div style={{ fontSize: 13, color: th.ink70, fontFamily: th.body, margin: '0 0 14px', lineHeight: 1.5 }}>
        {VIEWS.find(o => o.id === view).blurb}
      </div>
      {(v.firstShortfallAge != null) && (
        <div style={{ padding: '10px 14px', marginBottom: 14, border: `1px solid ${th.clay}`,
          background: th.claySoft, color: th.clay, fontFamily: th.body, fontSize: 13.5 }}>
          {/* RC1 (F1, F3e): name the first UNPAID year and amount; a $0 balance alone is not a failure. */}
          In this storyline, expenses first go unpaid at age {window.cvAgeBoth(v.firstShortfallAge, params)}: {fmt$(d(v.firstShortfallAmount, (rows.find(r => r.age === v.firstShortfallAge) || { inflation: 1 }).inflation))} short
          {v.firstShortfallPayroll > 0.5 ? `, including ${fmt$(d(v.firstShortfallPayroll, (rows.find(r => r.age === v.firstShortfallAge) || { inflation: 1 }).inflation))} payroll tax` : ''}.
          {' '}Unpaid years are shaded.
        </div>
      )}
      <div style={{ maxHeight: 430, overflowY: 'auto', border: `1px solid ${th.ink}`, background: th.paper }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {COLS.map(c => (
                <th key={c.key} title={c.title} style={{ ...thStyle, textAlign: c.left ? 'left' : 'right' }}>{c.key === 'age' && both ? 'Age / partner' : c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const short = r.unpaid > 0.5;
              const retireYear = r.age === params.retireAge;
              const focused = focus.current && focus.current.view === view && focus.current.age === r.age;
              const rowBg = short ? th.claySoft : (i % 2 ? th.paperWarm : th.paper);
              const chk = rcRowChecks(r);
              return (
                <tr key={r.age} ref={focused ? focusRow : null} style={{ background: rowBg,
                  outline: focused ? `2px solid ${th.clay}` : 'none', outlineOffset: -2,
                  borderTop: retireYear ? `2px solid ${th.ink}` : `1px solid ${th.rule}` }}>
                  <td style={{ ...tdStyle, textAlign: 'left', fontWeight: retireYear || focused ? 700 : 400 }}>
                    {r.age}{both ? ' / ' + (params.spouseAge + r.age - params.currentAge) : ''}{retireYear ? ' · retire' : ''}
                  </td>
                  <td style={tdStyle}>{fmt$(d(r.startBalance, r.inflation))}</td>
                  <td style={tdStyle}>{money(r.wages, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.ss, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.pensionOther, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.grossWithdrawals, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.windfallToBills, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.expenses, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.taxes, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.payrollTax, r.inflation)}</td>
                  <td style={{ ...tdStyle, color: short ? th.clay : th.ink, fontWeight: short ? 700 : 400 }}>{money(r.unpaid, r.inflation)}</td>
                  <td style={{ ...tdStyle, color: r.savedBack > 0.5 ? th.sageInk : th.ink }}>{r.savedBack > 0.5 ? '+' + fmt$(d(r.savedBack, r.inflation)) : '—'}</td>
                  <td style={tdStyle}>{money(r.contributions, r.inflation)}</td>
                  <td style={tdStyle}>{money(r.growth, r.inflation)}</td>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{fmt$(d(r.endBalance, endFactor(i)))}</td>
                  <td style={{ ...tdStyle, textAlign: 'center', color: !(chk.ok || rcPayLeft(r)) ? th.clay : short ? th.ink : th.sageInk }} title={chk.ok ? 'Money in equals money out (checked in future dollars)' : rcPayLeft(r) ? 'Adds up, with pay left over that isn’t counted as savings' : 'Does not reconcile'}>{chk.ok ? '✓' : rcPayLeft(r) ? '✓*' : '!'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 12, color: th.ink70, marginTop: 10, fontFamily: th.body, lineHeight: 1.6 }}>
        Each row covers the year that begins at that age; End balance is measured on the following
        birthday and matches the next row's Start balance. Wages are take-home pay after retirement
        contributions; payroll tax is shown on its own and is not inside Income tax. Expenses combine
        everyday spending, housing, and healthcare. Withdrawals include required minimum distributions.
        Unpaid is the part of expenses and taxes no cash covered that year. Saved back is leftover income
        or windfall deposited into savings. Every row adds up: money in equals money out, and Start balance
        plus market growth, contributions and savings deposits, minus withdrawals, equals End balance.
        Before retirement, take-home pay left after taxes covers living costs Compass doesn't model.
        {rows.some(r => rcPayLeft(r)) && ' * One of you still works that year and earns more than the year’s bills. That leftover pay isn’t added to savings, so if you’d save it, your real odds may be better than the score.'}
        {view === 'average' && (' The Average view usually finishes above the projection chart’s median line: '
          + 'a steady ride beats a bumpy one with the same average return when you’re withdrawing.')}
        {todays && (' Today’s dollars remove assumed inflation so amounts are comparable to your budget now. '
          + 'The Adds up check is done in future dollars. In this view each figure is divided by its own year’s inflation, '
          + 'and End balance uses the next birthday’s, so the shown numbers can be off by thousands. That gap is inflation, not missing money.')}
        {params.enableRothConversion && ' While everyone still works, Withdrawals also include the savings used to pay the extra tax on a Roth conversion.'}
        {params.enableWindfall && ` A windfall of ${fmt$(params.windfallAmount)} arrives at age ${params.windfallAge} (it appears in the balance, not as income).`}
      </div>
    </div>
  );
}

Object.assign(window, { BalanceFanChart, IncomeSourceChart, GlidePathChart, ScenarioCompareChart, YearByYearTable, rcVerdictColor });
