// results-page.jsx — V20.14: Results in one order (does it last, for how long, what gets it there), and one place to try changes, the same on a
// phone and a laptop. From 1000 pixels the two sit side by side. Results always shows the saved plan. Rules and words are in plan-changes.js.
(function () {
  const { useState, useEffect, useRef, useMemo, useContext, useCallback } = React;
  const C = window.PlanChanges, T = window.TwoScores, Pool = window.ScorePool, cs = window.cvStyles, ME = window.MockEngine;
  // A browser can hold one old file for a moment during a release, and a download can fail. Then nothing here is defined, and compass-cover.jsx
  // asks for a reload instead of showing half a page.
  if (!C || !C.holds || !C.asksMore || !C.leans || !T || !Pool || !Pool.kinds || !window.useTwoScores || !window.cvUsePoolTick || !window.ShortResults || !C.bar || !Pool.split || !ME.outcomesAsync) return;
  const WIDE = 1000, GOLD = cs.amber, GREEN = cs.sageInk, AMBER = window.cvSecondInk.yellow;
  const text = { fontFamily: cs.body, fontSize: 16, lineHeight: 1.5, color: cs.ink, margin: 0 }, soft = { ...text, fontSize: 15, color: cs.ink70 };
  const srOnly = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };
  const link = { background: 'none', border: 'none', padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: cs.body, fontSize: 15, fontWeight: 600, color: cs.ink, textDecoration: 'underline', textUnderlineOffset: 3, textAlign: 'left' };
  const btn = (fill) => ({ minHeight: 48, padding: '0 20px', cursor: 'pointer', fontFamily: cs.body, fontSize: 15.5, fontWeight: 600, borderRadius: 0, border: `1px solid ${cs.ink}`, background: fill ? cs.ink : 'transparent', color: fill ? cs.paper : cs.ink });
  const num = { fontFamily: cs.display, fontVariantNumeric: 'tabular-nums' }, tone = (x) => window.cvSecondInk[x.verdict];

  function useWide() {
    const [on, set] = useState(() => window.innerWidth >= WIDE);
    useEffect(() => { const f = () => set(window.innerWidth >= WIDE); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
    return on;
  }
  // Scores this part of the page needs, asked for in the order it draws them. What the newest drawing no longer asks for is let go of.
  function useAsk() {
    const who = useRef({}).current, was = useRef(new Map()), want = new Map();
    window.cvUsePoolTick(true);
    useEffect(() => {
      const stale = [...was.current.keys()].some(k => !want.has(k)); was.current = want; if (stale) Pool.drop(who);
      [...want.values()].reverse().forEach(w => Pool.want(w[0], who, true, w[1]));
    });
    useEffect(() => () => Pool.drop(who), []);
    return (plan, kind) => { const k = kind + JSON.stringify(plan); if (!want.has(k)) want.set(k, [plan, kind]); };
  }

  // ---- what's being tried ---------------------------------------------------------------------
  // One record for every screen (index.html's `tried`), and what happens to it. d = { change: amount }, always as the plan stands now.
  function useTrying({ params, setParams, kept, setKept }) {
    const shell = useContext(window.CvPlan), came = (window.CompassIO || {})._arrived || 0;
    const d = useMemo(() => C.now(kept, params), [kept, params]), ids = C.ids(d), [gone, setGone] = useState(null), [busy, setBusy] = useState(false), last = useRef(null), keeping = useRef(false), now = useRef(params); now.current = params;
    // The plan changed under something being tried: its own number, or all of it (a file, another tab). The change goes, and the page says so.
    useEffect(() => {
      const was = last.current; last.current = { params, d, came };
      if (!was || was.params === params) return;
      if (keeping.current) { keeping.current = false; return; }
      const lost = {}; C.ids(was.d).filter(id => !ids.includes(id)).forEach(id => { lost[id] = was.d[id]; });
      const other = came !== was.came, same = !other && C.whose(was.params) === C.whose(params), list = C.names(was.params, lost);
      if (list.length || other) setGone(old => !list.length ? null : { same: same && (!old || old.same), list: (old && !other ? old.list : []).concat(list) });
    }, [params, d]);
    const store = (f) => { setGone(null); setKept(was => C.keep(f(C.now(was, params)), params)); };
    return {
      params, shell, d, ids, busy, gone: gone && C.gone(gone.list, gone.same), dismiss: () => setGone(null),
      set: (id, v) => store(x => C.plus(x, id, v)), off: (id) => store(x => C.without(x, id)), clear: () => { setGone(null); setKept(null); }, add: (mix) => store(x => ({ ...x, ...mix })),
      // Working out the whole page again takes a moment on a phone, so the button says so before it starts. first, two = the scores before.
      keep: (first, two, after) => {
        const patch = C.toStore(params, d), names = C.names(params, d); if (!names.length || busy) return;
        setBusy(true);
        setTimeout(() => {
          setBusy(false); if (now.current !== params) return;                      // another tab's plan arrived in between: this was never meant for it
          window.CompassIO._did = { before: params, marks: shell.marks, after: null, say: 'You kept ' + C.quote(names) + '.', score: first.score, second: two && two.second, cases: two && two.cases };
          keeping.current = true; setKept(null); setGone(null);
          // Asked again at the very moment it's stored: a plan taken from another tab may not be on screen yet.
          setParams(q => { if (q === params) return { ...q, ...patch }; window.CompassIO._did = null; keeping.current = false; return q; });
          if (after) after();
        }, 40);
      }
    };
  }
  const CvTry = React.createContext(null);
  // Around every screen of a started plan, so that looking at another page loses nothing.
  function TryHost({ params, setParams, tried, onTry, children }) { const t = useTrying({ params, setParams, kept: tried, setKept: onTry }); return <CvTry.Provider value={t}>{children}</CvTry.Provider>; }
  // Under the tabs of any page that doesn't show what's being tried.
  function TryStrip({ screen, onOpen }) {
    const t = useContext(CvTry), n = t ? t.ids.length : 0; if (!n) return null;
    return (
      <div data-strip="" style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: cs.ink, color: cs.paper, fontFamily: cs.body, fontSize: 14, lineHeight: 1.35, padding: '4px clamp(20px, 5vw, 64px)' }}>
        <span>{screen === 'quiz' ? <><strong style={{ fontWeight: 600 }}>Edits here go into your saved plan.</strong> You&rsquo;re still trying {C.many(n)}.</> : <><strong style={{ fontWeight: 600 }}>Trying {C.many(n)}.</strong> Not in your plan yet.</>}</span>
        <button type="button" onClick={() => { if (screen === 'quiz' && window.NumericEntry && window.NumericEntry.takeRejection()) return; onOpen(); }} style={{ ...link, color: cs.paper, flex: '0 0 auto' }}>{n === 1 ? 'See it' : 'See them'}</button>
      </div>
    );
  }
  function Gone({ t }) {
    if (!t || !t.gone) return null;
    return <div role="status" data-gone="" style={{ ...text, fontSize: 15, background: cs.paperWarm, border: `1px solid ${cs.rule}`, padding: '10px 14px 4px', marginBottom: 16 }}>{t.gone}<div><button type="button" onClick={t.dismiss} style={{ ...link, minWidth: 44 }}>OK</button></div></div>;
  }

  // ---- pictures -------------------------------------------------------------------------------
  // The share of simulations with enough money so far, birthday by birthday. It ends at the score. next = the same with changes.
  function LastsCurve({ lasts, next, params, big }) {
    const A = lasts && lasts.curve, B = next && next.curve; if (!A || A.length < 2 || (next && !B)) return null;
    const main = B || A, L = next || lasts, W = big ? 480 : 340, H = big ? 210 : 178, l = 44, r = 62, t = 14, lo = Math.min(A[0][0], main[0][0]), hi = Math.max(A[A.length - 1][0], main[main.length - 1][0]);
    const x = a => l + (a - lo) / (hi - lo) * (W - l - r), y = v => t + (100 - v) / 100 * (H - t), path = P => P.map(([a, v], i) => (i ? 'L' : 'M') + x(a).toFixed(1) + ' ' + y(v).toFixed(1)).join(''), end = P => P[P.length - 1], say = v => (v > 0 && v < 1 ? 'under 1%' : Math.floor(v + 1e-9) + '%');
    const at = L.at90 !== null && L.at90 > lo && L.at90 < L.end ? L.at90 : null, room = Math.max(4, (hi - lo) * 0.11), ticks = [lo, hi].concat(at !== null && at - lo >= room && hi - at >= room ? [at] : []);
    for (let a = Math.ceil(lo / 5) * 5; a < hi; a += hi - lo > 34 ? 10 : 5) if (ticks.every(b => Math.abs(a - b) >= room)) ticks.push(a);
    const z = end(main), zy = Math.max(t + 8, Math.min(H - 4, y(z[1]))), old = B && Math.abs(y(end(A)[1]) - zy) > 19, near = Math.abs(zy - y(90)) < 19, words = { fontFamily: cs.body, fontSize: 13, fill: '#5b564c' };
    const aria = `A line by your age, from ${lo} to ${hi}. ${B ? `Your plan ends at ${say(end(A)[1])}. With these changes it ends at ${say(z[1])}.` : `It ends at ${say(z[1])}.`} The goal is 90%.`;
    return (
      <figure data-curve="" style={{ margin: '20px 0 0' }}>
        <figcaption style={{ ...text, fontWeight: 600 }}>How often your money lasts{params.hasPartner ? ' together' : ''}, by your age</figcaption>
        <svg viewBox={`0 0 ${W} ${H + 38}`} role="img" aria-label={aria} style={{ display: 'block', width: '100%', maxWidth: big ? 620 : 440, marginTop: 6 }}>
          {[0, 50, 100].map(v => <g key={v}><line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke={cs.rule} /><text x={l - 6} y={y(v) + 4.5} textAnchor="end" style={words}>{v}%</text></g>)}
          <path d={`${path(main)}L${x(z[0])} ${H}L${x(main[0][0])} ${H}Z`} fill="#ecdfc8" />
          <line x1={l} x2={W - r} y1={y(90)} y2={y(90)} stroke={cs.sage} strokeWidth="2.5" strokeDasharray="7 4" />
          {at !== null && <><line x1={x(at)} x2={x(at)} y1={y(90)} y2={H} stroke="#5b564c" strokeWidth="1.5" strokeDasharray="3 3" /><circle cx={x(at)} cy={y(main.filter(m => m[0] === at)[0][1])} r="4.5" fill={cs.paper} stroke={cs.ink} strokeWidth="2.5" /></>}
          {B && <><path d={path(A)} fill="none" stroke="#8d8472" strokeWidth="2.5" strokeDasharray="2 4" strokeLinecap="round" />{old && <text x={x(end(A)[0]) + 7} y={Math.max(t + 6, Math.min(H, y(end(A)[1]) + 5))} style={{ ...words, fontFamily: cs.display, fontSize: 17 }}>{say(end(A)[1])}</text>}</>}
          <path d={path(main)} fill="none" stroke={cs.ink} strokeWidth="3" strokeLinejoin="round" /><circle cx={x(z[0])} cy={y(z[1])} r="5" fill={cs.ink} />
          <text x={x(z[0]) + 9} y={zy + 7} style={{ fontFamily: cs.display, fontSize: z[1] > 0 && z[1] < 1 ? 14 : 22, fill: cs.ink }}>{say(z[1])}</text>
          {!near && !(old && Math.abs(y(end(A)[1]) - y(90)) < 19) && <text x={W - r + 8} y={y(90) + 5} style={{ ...words, fontWeight: 700, fontSize: 14, fill: GREEN }}>90%</text>}
          {ticks.map(a => <text key={a} x={x(a)} y={H + 17} textAnchor="middle" style={{ ...words, ...(a === at ? { fontWeight: 700, fill: cs.ink } : {}) }}>{a}</text>)}
          <text x={(l + W - r) / 2} y={H + 35} textAnchor="middle" style={words}>Your age</text>
        </svg>
        <p style={{ ...soft, fontSize: 14, display: 'flex', flexWrap: 'wrap', gap: '2px 18px', marginTop: 4 }}>{[['The goal: 90%', `3px dashed ${cs.sage}`]].concat(B ? [['Your plan now', '3px dotted #8d8472'], ['With these changes', `3px solid ${cs.ink}`]] : []).map(k => <span key={k[0]} style={{ whiteSpace: 'nowrap' }}><span aria-hidden="true" style={{ display: 'inline-block', width: 22, marginRight: 7, verticalAlign: 4, borderTop: k[1] }} />{k[0]}</span>)}</p>
      </figure>
    );
  }
  // A score as a bar, with the goal marked. was = the score today, now = with a change.
  const Gauge = ({ was, now }) => <span aria-hidden="true" style={{ position: 'relative', display: 'flex', width: '100%', height: 11, background: '#e2dac8' }}><span style={{ width: Math.min(was, now) + '%', background: '#5b564c' }} />{now > was && <span style={{ width: now - was + '%', background: GOLD }} />}<span style={{ position: 'absolute', left: '90%', top: -4, width: 3, height: 19, background: cs.sage }} /></span>;
  // Closed until someone wants it, and nothing in it is worked out before that.
  function Fold({ id, title, open, onOpen, children }) {
    return <details data-fold={id} open={open} onToggle={e => { if (e.target === e.currentTarget && e.currentTarget.open !== open) onOpen(e.currentTarget.open); }} style={{ borderTop: `1px solid ${cs.rule}` }}><summary style={{ ...text, display: 'flex', alignItems: 'center', gap: 8, minHeight: 52, cursor: 'pointer', fontWeight: 600 }}><span className="cv-chev" aria-hidden="true" /><span>{title}</span></summary><div style={{ padding: '6px 0 24px' }}>{open ? children : null}</div></details>;
  }
  const Sec = ({ title, children, ...more }) => <section {...more} style={{ marginTop: 30, paddingTop: 18, borderTop: `1px solid ${cs.ink}` }}><h2 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 25, lineHeight: 1.15, margin: '0 0 8px' }}>{title}</h2>{children}</section>;

  // ---- Results --------------------------------------------------------------------------------
  function Results({ params, setParams, results, two, compact, goQuiz, retireWarnings, onTry, wide }) {
    const t = useContext(CvTry), plan = useContext(window.CvPlan), ask = useAsk(), own = !plan.isSample, pair = !!(two && two.on), first = window.cvFirstOf(results), second = pair ? two.second : null;
    const [open, setOpen] = useState({}), show = (id, on) => setOpen(o => ({ ...o, [id]: on })), focus = useRef(0);
    const p = useMemo(() => ME.normalizeParams(params).params, [params]), low = C.isLow({ exact: first.exact, lasts: results.lasts }), solid = first.exact >= 90 && (!pair || (second && second.exact >= 90));
    // "See it year by year" opens the fold with that row in view.
    useEffect(() => { window.cvShowYears = () => { focus.current++; show('years', true); setTimeout(() => { const el = document.querySelector('[data-fold="years"]'); if (el) el.scrollIntoView({ block: 'start' }); }, 60); }; return () => { window.cvShowYears = null; }; }, []);
    const nums = goQuiz || (() => window._coverNav('quiz')), did = window.ShortDidNote && <window.ShortDidNote params={params} setParams={setParams} results={results} compact={compact} two={pair ? two : null} />;
    // The second score first, then the changes: which ones are suggested can hang on it.
    const wait = pair && second === null, H = solid || wait ? null : C.help(p, Pool.peek, ask, pair && second !== false, t && t.shell);
    // V20.17: is the plan at 90% only because of automatic cuts? The same question for the one left alone. null = still to come.
    const lean = C.leans(p, first, Pool.peek, ask, !!results.guardrailSummary && results.guardrailSummary.cutCount === 0), says = C.status(lean), alone = second ? C.leansAlone(p, second, Pool.peek, ask) : null, aloneSays = second ? C.status(alone) : null;
    // V20.18: how the simulations end. A plan with automatic cuts needs a second run for that. null = still to come.
    const split = results.outcomes || Pool.peek(p, 'split'); if (!split) ask(p, 'split');
    const parts = split && !split.failed ? C.bar(p, results, split, a => window.cvAgeBoth(a, p)) : null;
    const line = C.headline(first, pair ? second : null, results.outcomeCounts, p, { goal: results.goal, lean });
    const danger = window.cvDangerLine(results), cuts = !parts || parts.often || (lean && lean.on) ? null : window.cvGuardrailLine(results), theme = window.cvTheme(window.cvVerdictColor(results.verdict));
    const fold = (id, title, body) => <Fold key={id} id={id} title={title} open={!!open[id]} onOpen={on => show(id, on)}>{open[id] ? body() : null}</Fold>;
    const story = () => window.cvPaycheckStory(params, results.paycheck), h3 = { fontFamily: cs.display, fontWeight: 400, fontSize: 20, lineHeight: 1.25, margin: '0 0 6px' };
    return (
      <div data-results="" style={{ fontFamily: cs.body, color: cs.ink, textAlign: 'left' }}>
        <Gone t={t} />
        {!own && <div style={{ display: 'inline-block', marginBottom: 12, padding: '5px 12px', border: `1px solid ${cs.clay}`, color: cs.clay, background: cs.claySoft, fontSize: 13, fontWeight: 600 }}>Sample plan, not your numbers yet</div>}
        <window.CoverExamplesNote compact above onFill={nums} />
        {did}
        <p style={{ ...soft, marginBottom: 6 }}>{own ? 'Your saved plan' : 'A sample plan'}, in today&rsquo;s dollars</p>
        <h1 data-headline="" style={{ fontFamily: cs.display, fontWeight: 400, fontSize: compact ? 29 : 36, lineHeight: 1.16, letterSpacing: '-0.005em', margin: '0 0 10px', textWrap: 'balance' }}>{line}</h1>
        {!(lean && lean.on) && <p style={text}>Compass ran {own ? 'your' : 'this'} plan through {Number(results.numPaths || 5000).toLocaleString()} simulations, with good markets and bad.</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: compact ? 14 : 22, alignItems: 'center', marginTop: 20 }}>
          <div data-score="" style={{ ...num, fontSize: compact ? 'min(66px, 18vw)' : 88, lineHeight: 1, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{results.successRate}<span style={{ fontSize: '0.62em', color: cs.ink70 }}>%</span></div>
          <div><p style={text}>{C.scoreLine(results)}{window.InfoTip && <window.InfoTip text={window.cvChanceTooltip(params)} label="how the score counts" theme={cs} />}</p>
            <p data-status="" style={{ ...text, marginTop: 4 }}>{says ? says.word ? <strong style={{ color: AMBER }}>{says.word}.</strong> : <strong>{says.note}</strong> : <><strong style={{ color: tone(first) }}>{results.verdictWord}.</strong> <strong>{C.goal(results.verdictWord)}</strong></>}</p></div>
        </div>
        {!split || parts ? <SpendBar parts={parts} big={!compact} onTry={lean && lean.on ? onTry : null} /> : <NoBar p={p} lean={lean} results={results} />}
        <LastsCurve lasts={results.lasts} params={params} big={!compact} />
        {results.goal > 0 && results.lasts && results.outcomeCounts && results.outcomeCounts.funded > results.outcomeCounts.success && <p data-goal-note="" style={{ ...text, marginTop: 12 }}>The picture shows only whether the money lasts. Your score also asks for {ME.formatCurrency(results.goal, { compact: true })} left at the end, and that brings it to {results.successRate}%.</p>}
        {danger && <p data-danger="" style={{ ...text, marginTop: 12 }}>{pair && <strong>Together: </strong>}{danger}</p>}
        {cuts && <p style={{ ...text, marginTop: 10 }}>{cuts}</p>}
        <window.CoverShortfallLink results={results} />
        {pair && <window.SecondBlock two={two} params={params} compact goQuiz={goQuiz} says={aloneSays && { ...aloneSays, line: C.aloneLine(second, alone) }} words={second ? C.deathWords(p, two.cases, Pool.peek, ask) : null} />}
        <div data-notes="" style={{ display: 'grid', gap: 0 }}>
          <window.CoverExamplesNote compact onFill={nums} />
          <window.CoverHealthOpenNote params={params} compact onFill={nums} />
          <window.CoverHelpNote results={results} compact onFill={nums} />
          <window.CoverChangedNote params={params} setParams={setParams} compact />
          <window.CoverScoreAlert results={results} compact />
          <window.CoverRetireNote warnings={retireWarnings} compact />
          <window.CoverConflictNote params={params} compact onFill={nums} />
        </div>
        {!own && <button type="button" onClick={nums} style={{ ...btn(true), marginTop: 16 }}>Enter your numbers</button>}
        {solid && <Room p={p} results={results} ask={ask} pair={pair && second !== false} shell={t && t.shell} />}
        {solid ? <Could p={p} t={t} ask={ask} pair={pair} first={first} two={two} onTry={onTry} /> : <Help H={H} wait={wait} p={p} t={t} first={first} results={results} low={low} onTry={onTry} />}
        <div style={{ marginTop: 34, borderBottom: `1px solid ${cs.rule}` }}>
          {fold('years', 'Your money, year by year', () => <Years params={params} results={results} theme={theme} compact={compact} at={focus.current} />)}
          {fold('month', 'A month of bills in retirement', () => <><h3 style={h3}>{story().headline}</h3><p style={{ ...soft, marginBottom: 14 }}>{story().dollars} {window.cvPaycheckNote(params, results.paycheck.atAge)}</p><window.CoverPaycheck paycheck={window.cvInToday(results.paycheck)} uses={story().uses} />
            {results.paycheck.fullyRetired === false && <p style={{ ...text, fontSize: 14, color: cs.clay, border: `1px solid ${cs.clay}`, background: cs.claySoft, padding: '8px 12px', marginTop: 12 }}>One of you is still working when this plan ends, so this month still includes pay. Extend the plan past both retirement ages to see your bills once you&rsquo;ve both stopped.</p>}
            <p style={{ ...text, marginTop: 14 }}>{story().story}</p></>)}
          {fold('if', 'What could lower your score', () => <window.CoverWhatIf results={results} compact />)}
          {own && fold('more', 'Details you could add', () => <window.ShortResults part="more" params={params} setParams={setParams} results={results} compact goQuiz={goQuiz} two={pair ? two : null} />)}
          {own && fold('asm', plan.short ? 'What Compass filled in for you' : 'What your plan assumes', () => <window.ShortResults part="asm" params={params} setParams={setParams} results={results} compact goQuiz={goQuiz} two={pair ? two : null} />)}
          {fold('glance', 'Your plan at a glance', () => <><window.CoverGlance params={params} results={results} /><div style={{ marginTop: 20 }}><window.CoverHealthCosts params={params} compact onFill={nums} /></div></>)}
          <window.CoverScoreDetails results={results} />
        </div>
        <p style={{ ...soft, fontSize: 12, textAlign: 'center', marginTop: 30 }}>V20.19</p>
      </div>
    );
  }
  // V20.18: can you spend what you planned? The score as 100 lines, the 90% goal across them, and each part in words. Shorter lines had less to live on,
  // so it doesn't rest on color. parts null = still working it out: the space is held, so that nothing jumps far.
  const PART = { plan: [cs.sage, GREEN], cuts: [GOLD, AMBER], goal: ['#8d8472', '#5b564c'], out: [cs.clay, cs.clay] };
  function SpendBar({ parts, big, onTry }) {
    const H = big ? 84 : 70, wide = big ? 620 : 440; let at = 0;
    return (
      <section data-bar={parts ? 'ready' : 'wait'} style={{ marginTop: 22, maxWidth: wide }}>
        <p style={{ ...text, fontWeight: 600 }}>Can you spend what you planned?{parts && window.InfoTip && ' '}{parts && window.InfoTip && <window.InfoTip text={parts.tip} label="this bar" theme={cs} />}</p>
        {!parts ? <p role="status" style={{ ...soft, minHeight: big ? 340 : 500, marginTop: 6 }}>Working out how much of this depends on cutting back&hellip;</p> : <>
          <div role="img" aria-label="The score as a bar of 100 lines, with the goal marked at 90%. Its parts are listed below." style={{ position: 'relative', height: H, marginTop: 28 }}>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '100%' }}>
              {parts.rows.map(r => { const from = at; at += r.ticks; const h = (100 * r.high).toFixed(1); return <path key={r.id} data-part={r.id} fill={PART[r.id][0]} d={Array.from({ length: r.ticks }, (_, i) => `M${from + i} 100V${(100 - h).toFixed(1)}h${r.id === 'goal' ? 0.3 : 0.7}V100Z`).join('')} />; })}
            </svg>
            <span aria-hidden="true" style={{ position: 'absolute', left: '90%', top: -5, bottom: -5, width: 2, marginLeft: -1, background: cs.ink }} />
            <span aria-hidden="true" style={{ position: 'absolute', right: 0, bottom: 'calc(100% + 6px)', fontSize: 13, lineHeight: '16px', fontWeight: 600, whiteSpace: 'nowrap' }}>Goal: 90%</span>
          </div>
          <p style={{ ...soft, fontSize: 14, marginTop: 10 }}>{parts.note}</p>
          <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, borderBottom: `1px solid ${cs.rule}` }}>
            {parts.rows.map(r => <li key={r.id} data-part-row={r.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(62px, max-content) minmax(0, 1fr)', gap: 10, alignItems: 'baseline', padding: '9px 0', borderTop: `1px solid ${cs.rule}` }}>
              <span style={{ ...num, fontSize: r.share.length > 4 ? 19 : 27, lineHeight: 1.1, color: PART[r.id][1] }}>{r.share}</span>
              <span style={{ ...text, lineHeight: 1.4 }}>{r.words.map((w, i) => (w.b ? <strong key={i} style={{ fontWeight: 600 }}>{w.b}</strong> : w))}</span></li>)}
          </ul>
          {parts.often && <p data-often="" style={{ ...text, marginTop: 12 }}>{parts.often}</p>}
          {onTry && <button type="button" data-lean-try="" onClick={onTry} style={link}>See what would help without cuts</button>}</>}
      </section>
    );
  }
  // The bar couldn't be worked out here (an old file in the background worker). What V20.17 said in its place is still known.
  function NoBar({ p, lean, results }) {
    const said = C.cutsLine(p, results);
    return <div data-bar="none" style={{ marginTop: 18 }}>{said && <p style={text}>{said}</p>}{lean && lean.on && <p style={{ ...text, marginTop: 8 }}>Without automatic cuts, your score would be <strong>{lean.score}%</strong>.</p>}</div>;
  }
  // What gets it there: the best three changes of different kinds, and all of them together.
  function Help({ H, wait, p, t, first, results, low, onTry }) {
    const weak = !!(H && H.weak), title = wait ? 'What would help' : weak ? 'What would help the one left alone' : low ? 'What would help most' : 'What gets you closer to 90%', far = C.far(p, results, first), ready = H && H.ready;
    const status = <span role="status" style={srOnly}>{ready ? 'The changes that would help are ready.' : 'Working out which changes would help.'}</span>;
    if (!ready) return <Sec title={title} data-moves="">{status}<div aria-hidden="true" style={{ minHeight: 300 }}><p style={soft}>{H && H.was && H.was.failed ? 'We couldn\u2019t work this out here. Reload the page to try again.' : wait || !H || !H.done ? 'Working out your scores first\u2026' : `Trying changes: ${H.done} of ${H.of}`}</p>{H && H.of > 0 && <div style={{ height: 4, background: 'rgba(26,24,21,0.12)', marginTop: 10 }}><div style={{ height: 4, width: H.done / H.of * 100 + '%', background: cs.sage }} /></div>}</div></Sec>;
    const farLine = first.exact >= 90 ? null : !results.sustainableChecked && !results.extrasError ? 'Working out what spending alone would take\u2026' : far, lost = H.lost && <p style={{ ...soft, marginTop: 10 }}>One change couldn&rsquo;t be worked out here, so it isn&rsquo;t listed.</p>;
    if (!H.top.length) return <Sec title={title} data-moves="">{status}<p style={text}>{H.held ? 'The changes that would help the two of you would lower the score for one of you alone. Each one says so on Try changes.' : <>No single change we test helps by a full point. Start with the biggest numbers: when you stop work, what you spend, and what you&rsquo;ve saved.</>}</p>{lost}{farLine && <p style={{ ...text, marginTop: 10 }}>{farLine}</p>}<button type="button" onClick={onTry} style={{ ...btn(false), marginTop: 16 }}>See all changes</button></Sec>;
    // One score on every row. V20.15: the second one stands once, under the first.
    const m = (r) => C.main(r, H.was) || r, now = m(H.was), over = C.overlap(H);
    const n = H.top.length;
    const row = (key, name, r, all) => { const e = C.effect(r, H.was, H.share), age = e.kind === 'age'; return (
      <li key={key} data-help={key} style={{ borderTop: `1px solid ${cs.rule}`, padding: all ? '13px 12px 15px' : '13px 0 15px', ...(all ? { background: cs.paperWarm, margin: '0 -12px' } : {}) }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 }}><span style={{ ...text, fontWeight: all ? 600 : 400 }}>{name}</span>
          {age ? <span style={{ ...soft, flex: '0 0 auto', textAlign: 'right' }}>until <strong style={{ ...num, fontWeight: 400, fontSize: 26, color: cs.ink }}>{e.is}</strong>{!C.isLow(r) && <><br />score {r.score}%</>}</span> : <span style={{ ...num, fontSize: 28, lineHeight: 1.1, flex: '0 0 auto' }}>{m(r).score}%</span>}</span>
        {!age && <span style={{ display: 'block', marginTop: 9 }}><Gauge was={now.score} now={m(r).score} /></span>}
        {/* V20.16: one sentence here at most. Needing to cut back matters more than why the gains don't add up. */}
        {(all || n === 1) && H.bare ? <span data-bare-help="" style={{ ...text, fontWeight: 600, display: 'block', marginTop: 9 }}>{H.bare}</span> : all && over && <span data-overlap="" style={{ ...soft, display: 'block', marginTop: 9 }}>{over}</span>}
      </li>); };
    const ss = H.top.map(x => C.notes(x.l, x.v, p, x.plan, x.r, H.was).filter(s => /^Waiting/.test(s))[0]).filter(Boolean)[0];
    return (
      <Sec title={title} data-moves="">{status}
        {H.share ? <p style={text}>With a score this low, look at how long your money lasts. In {H.share === 50 ? 'half' : '90%'} of the simulations, it now lasts {C.age(H.was, H.share) === 'not at any age' ? 'less than a year' : 'until you\u2019re ' + C.age(H.was, H.share)}. Here is the age with each change.</p>
          : <>{weak && <p style={{ ...text, marginBottom: 8 }}>The two of you are already at 90% or more. These are scores for one of you alone, whichever is lower.</p>}<p style={{ ...soft, fontSize: 14, display: 'flex', flexWrap: 'wrap', gap: '2px 16px' }}>{[['Now, ' + now.score + '%', '#5b564c', 14], ['With the change', GOLD, 14], ['The goal, 90%', cs.sage, 3]].map(k => <span key={k[0]} style={{ whiteSpace: 'nowrap' }}><span aria-hidden="true" style={{ display: 'inline-block', width: k[2], height: 12, marginRight: 6, verticalAlign: -1, background: k[1] }} />{k[0]}</span>)}</p></>}
        <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
          {H.top.map(x => row(x.l.id, x.l.add(p, x.v), x.r))}
          {H.together && row('all', (n === 2 ? 'Both' : 'All three') + ' together', H.together, true)}</ul>
        {H.together && m(H.together).exact < 90 && !low && <p style={{ ...text, marginTop: 12 }}>Even together they don&rsquo;t reach 90%, so you&rsquo;d need bigger steps too.</p>}
        {farLine && <p style={{ ...text, marginTop: 12 }}>{farLine}</p>}
        {ss && <p style={{ ...soft, marginTop: 10 }}>{ss}</p>}{lost}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}><button type="button" data-try-these="" onClick={() => { t.add(H.mix); onTry(); }} style={btn(true)}>{n === 1 ? 'Try this' : n === 2 ? 'Try both' : 'Try these three'}</button><button type="button" onClick={onTry} style={btn(false)}>See all changes</button></div>
        {low && !p.hasPartner && <p style={{ ...soft, marginTop: 18 }}>Widowed, or divorced after 10 years of marriage? You may be able to get Social Security on their record. Compass doesn&rsquo;t work that out, so ask Social Security.</p>}
      </Sec>
    );
  }
  // For a plan that lasts: what it leaves room for.
  function Room({ p, results, ask, pair, shell }) {
    const r = C.room(p, results, Pool.peek, ask, pair, shell), f = Math.pow(1 + p.inflation / 100, results.planEndAge - p.currentAge), left = (v) => ME.formatCurrency(Math.round((v || 0) / f / 1000) * 1000);
    const line = r ? C.roomLine(r) : results.extrasError ? '' : 'Working out how much more you could spend\u2026';
    // V20.16: "room to spare" and a sum left at the end would say the opposite of "no room". What could be left stays in the year-by-year part.
    // Nor while that isn't known yet, or couldn't be worked out. A plan that never cuts back reads as it always did.
    const none = p.enableGuardrails && (!r || r.failed || r.cuts), lost = p.enableGuardrails && (r ? r.failed : results.extrasError);
    return <Sec title={none ? 'Spending more' : 'Room to spare'}>
      {(lost || line) && <p style={text}>{lost ? 'We couldn\u2019t work out here whether you could spend more.' : line}</p>}
      {!none && results.medianLegacy / f >= 10000 && <p style={{ ...text, marginTop: 8 }}>At {window.cvAgeBoth(results.planEndAge, p)}, about {left(results.medianLegacy)} would be left in the middle simulation, and {left(results.roughLegacy)} after rough markets.</p>}</Sec>;
  }
  function Could({ p, t, ask, pair, first, two, onTry }) {
    const d = {}; ['stop', 'stop2'].forEach(id => { const v = C.idea(C.get(id), p, true); if (v !== null) d[id] = v; });
    // V20.16: only when it holds at 90% without cutting back. Until that's known, nothing is offered.
    const all = C.ids(d), safe = all.length ? C.holds(C.planOf(p, d, t && t.shell), Pool.peek, ask, pair) : false, ids = safe ? all : [], r = ids.length ? C.judge(C.planOf(p, d, t && t.shell), Pool.peek, ask, pair) : null;
    // Stopping sooner is offered because both scores are at 90%. If only theirs would drop under it, that's said here too.
    const cost = r && !r.failed && pair && two.second && C.weak(r) ? C.hurtLine(r, { ...first, alone: two.second, cases: two.cases }) : '';
    if (!ids.length) return <Sec title={safe === null ? 'Could you stop sooner?' : 'Want to try something?'} data-moves="">{safe === null && <p style={{ ...text, marginBottom: 16 }}>Working it out&hellip;</p>}<button type="button" onClick={onTry} style={btn(false)}>See all changes</button></Sec>;
    return <Sec title="Could you stop sooner?" data-moves=""><p style={text}>{ids.length === 2 ? `You stop work at ${d.stop}, and your partner at ${d.stop2}` : C.get(ids[0]).add(p, d[ids[0]])}: {!r ? 'working it out\u2026' : r.failed ? 'we couldn\u2019t work this out here.' : <><strong>{r.score}%</strong>, now {first.score}%.{cost ? ' ' + cost : ''}</>}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 16 }}><button type="button" onClick={() => { t.add(d); onTry(); }} style={btn(true)}>Try it</button><button type="button" onClick={onTry} style={btn(false)}>See all changes</button></div></Sec>;
  }
  function Years({ params, results, theme, compact, at }) {
    const W = compact ? 360 : 640, H = compact ? 240 : 280, h3 = { fontFamily: cs.display, fontWeight: 400, fontSize: 20, lineHeight: 1.25, margin: '26px 0 6px' };
    return (
      <div>
        <h3 style={{ ...h3, marginTop: 0 }}>Who pays your bills</h3>
        <p style={{ ...soft, marginBottom: 12 }}>In the middle simulation, in each year&rsquo;s own dollars. Red means the money has run out, and that part of the bills isn&rsquo;t covered.</p>
        <window.IncomeSourceChart results={results} theme={theme} width={W} height={H} />
        <h3 style={h3}>What your savings could do</h3>
        <p style={{ ...soft, marginBottom: 12 }}>The line is the middle simulation. Four in five simulations land inside the band, and the best ones run off the top.</p>
        <window.BalanceFanChart results={results} theme={theme} width={W} height={H} />
        <h3 style={h3}>What could be left at the end</h3>
        <window.CoverOutcomes results={results} compact={compact} />
        <h3 style={h3}>Every year in a table</h3>
        <window.YearByYearTable key={at} results={results} theme={theme} />
      </div>
    );
  }

  // ---- Try changes ----------------------------------------------------------------------------
  function TryChanges({ params, results, two, wide, onDone }) {
    const t = useContext(CvTry), plan = useContext(window.CvPlan), ask = useAsk(), p = useMemo(() => ME.normalizeParams(params).params, [params]), shell = t.shell, own = !plan.isSample, pair = !!(two && two.on && two.second !== false);
    const first = window.cvFirstOf(results), base = useMemo(() => ({ score: first.score, exact: first.exact, verdict: first.verdict, word: first.word, lasts: results.lasts }), [results]);
    const seen = (q, kind) => (kind === 'both' && q === p ? base : Pool.peek(q, kind)), d = t.d, ids = t.ids, any = ids.length > 0, [pic, setPic] = useState(false);
    // V20.17: for a plan at 90% only because of automatic cuts, every score on this page is without them. With them, a change that takes 82% to 93%
    // would read "No change". The plans asked about differ, nothing else: plain turns the cuts off in each. null = not known yet, and no score shows.
    const real = C.judge(p, seen, ask, pair), plain = C.plain(p, real, Pool.peek, ask, pair), only = (f) => (q, kind) => f(C.bare(q), kind);
    const peek = plain ? only(Pool.peek) : seen, know = plain ? peek : Pool.peek, want = plain ? only(ask) : ask;
    const was = plain === null ? null : plain ? C.judge(p, peek, want, pair) : real, next = useMemo(() => (any ? C.planOf(p, d, shell) : p), [p, JSON.stringify(d)]);
    const quick = useMemo(() => (any ? T.quickOf(next) : null), [next]), full = plain === null ? null : any ? C.judge(next, know, () => {}, pair) : was, about = plain !== null && any && !full ? C.judge(quick, know, want, pair) : null; if (plain !== null && any && !full) C.judge(next, know, want, pair);
    // V20.16: a score that needs cutting back says what it would be without. Not while cutting back is itself what's new: that change says it already.
    // Asked for before the list's scores, so that it's there before anyone taps Keep.
    const bareNow = !plain && any && C.counts(p, next, full) ? C.bareScores(next, Pool.peek, ask, pair) : null, bareSay = !plain && any && C.counts(p, next, full) ? C.bareLine(full, bareNow, C.speaksOfOne(full, was)) : '', blind = !!(plain && any && full && full.failed), withCuts = blind ? C.judge(next, Pool.peek, ask, pair) : null,
      sure = plain ? !!full && (!blind || !!withCuts && !withCuts.failed) : C.canKeep(p, next, full, bareNow);      // a check that fails never blocks Keep: the score with cuts is real (V20.16)
    const now = full || (about && !about.failed ? about : null), stands = plain === null ? null : plain ? false : C.holds(p, Pool.peek, ask, pair), low = !!was && !was.failed && C.isLow(was);
    // Best first, set once for a plan, so a row never moves under a finger.
    const kept = useRef({ key: null, list: null }), key = plain + JSON.stringify(p); if (kept.current.key !== key) kept.current = { key, list: null };
    // V20.16: which way the list goes, more room or more help, waits for the answer without cutting back.
    if (!kept.current.list && stands !== null) { kept.current.easy = !!was && !was.failed && was.low >= 90 && stands === true; kept.current.list = C.order(p, peek, want, pair, shell, kept.current.easy); }
    const easy = !!kept.current.easy;
    const list = kept.current.list, rest = (l) => !ids.includes(l.id) && l.has(p);
    // The button just tapped is gone from the page, so the reader is taken to what it did: the change now on, or the list it went back to. Two quick
    // taps can't turn on two changes, because the rows have moved by the second.
    const root = useRef(null), then = useRef(null), tapped = useRef(0), held = useRef(false);
    useEffect(() => {
      const what = then.current; then.current = null; if (!what || !root.current) return;
      const el = root.current.querySelector(what === 'list' ? '[data-list]' : `[data-on="${what}"] [data-name]`); if (!el) return;
      if (what !== 'list') el.scrollIntoView({ block: 'nearest' }); window.cvFocus(el);
    }, [d]);
    const h3 = { fontFamily: cs.body, fontSize: 16, fontWeight: 600, margin: '24px 0 6px' };
    const word = (q, x) => { const w = plain || x.failed ? x.word : C.wordFor(q, x, Pool.peek, ask); return w === x.word && x.alone ? w + ', together' : w; };
    const Col = ({ title, x, q, sure, dark }) => (
      <div data-col={dark ? 'with' : 'plan'} style={{ minWidth: 0, padding: '9px 12px 10px', ...(dark ? { background: cs.ink, color: cs.paper } : {}) }}>
        <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>{title}</div>
        {!x ? <div style={{ fontSize: 15, minHeight: 58, display: 'flex', alignItems: 'center' }}>{dark && !any ? 'Nothing on yet' : 'Working it out\u2026'}</div> : x.failed ? <div style={{ fontSize: 15, minHeight: 58, display: 'flex', alignItems: 'center' }}>We couldn&rsquo;t work this out here.</div> : <>
          <div style={{ ...num, fontSize: sure ? 38 : 25, lineHeight: 1.1, minHeight: 42, display: 'flex', alignItems: 'center' }}>{sure ? '' : 'about '}{x.score}%</div><div style={{ fontSize: 14, lineHeight: 1.3 }}>{sure ? word(q, x) : 'still counting' + (x.alone ? ', together' : '')}</div>
          {low && x.lasts && <div style={{ fontSize: 14, lineHeight: 1.35, marginTop: 6 }}>{C.until(x) === null ? 'Under 90% from the start' : 'In 90% of simulations, lasts to ' + (C.until(x) >= x.lasts.end ? 'the end' : C.until(x))}</div>}</>}
      </div>);
    const fx = (e, x) => !e ? <span style={soft}>&hellip;</span> : e.kind === 'failed' ? <span style={{ ...soft, fontSize: 14 }}>Couldn&rsquo;t<br />work it out</span> : e.kind === 'none' ? <span style={soft}>No change</span> : e.kind === 'age' ? <span style={soft}>{e.same ? 'still ' : 'lasts until '}<strong style={{ ...num, fontWeight: 400, fontSize: 22, color: cs.ink }}>{e.is}</strong>{!C.isLow(x) && <><br />score {x.score}%</>}</span>
      : <strong style={{ ...num, fontWeight: 400, fontSize: 25, lineHeight: 1.1 }}>{x.score}%</strong>;
    const say = (lines) => lines.length > 0 && <div style={{ ...soft, fontSize: 14, padding: '0 46px 12px 0' }}>{lines.map((s, i) => <p key={i} style={{ margin: i ? '4px 0 0' : 0 }}>{s}</p>)}</div>;
    const add = (l) => {
      const v = C.offer(l, any ? { ...p, ...C.toStore(p, d) } : p, easy); if (v === null) return null;
      const q = C.planOf(p, C.plus(d, l.id, v), shell), x = C.judge(q, know, want, pair);
      // V20.16: a row that asks for more says so when it only holds by cutting back, and shows nothing until that's known. Said once: not again here
      // when what's on now already needs cutting back.
      const more = !plain && easy && !bareSay && C.asksMore(l, p, v) && C.counts(p, q, x), b = more ? C.bareScores(q, Pool.peek, ask, pair) : null, e = more && !b ? null : C.effect(x, full, low ? 90 : undefined), bareRow = b ? C.bareLine(x, b, C.speaksOfOne(x, full)) : '';
      return <li key={l.id} data-add={l.id} style={{ borderTop: `1px solid ${cs.rule}` }}>
        <button type="button" onClick={() => { if (Date.now() - tapped.current < 450) return; tapped.current = Date.now(); then.current = l.id; t.set(l.id, v); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 62, padding: '9px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: cs.ink, fontFamily: cs.body }}>
          <span style={{ ...text, flex: '1 1 auto', minWidth: 0 }}>{l.add(p, v, { ...p, ...C.toStore(p, d) })}</span><span style={{ flex: '0 0 auto', textAlign: 'right' }}>{fx(e, x)}</span><span aria-hidden="true" style={{ flex: '0 0 auto', width: 34, height: 34, borderRadius: '50%', border: `1px solid ${cs.ink}`, display: 'grid', placeItems: 'center', fontSize: 21, lineHeight: 1 }}>+</span></button>
        {say((e ? C.notes(l, v, p, q, x, full, shell) : []).concat(bareRow ? [bareRow] : []))}</li>;
    };
    const mains = list ? list.map(C.get).filter(rest).map(add).filter(Boolean) : null, others = list ? C.LIST.filter(l => l.other && rest(l) && !(plain && l.id === 'cuts')).map(add).filter(Boolean) : null;
    // Held down, minus and plus keep going, so $1,500 isn't fifteen taps. A turn is always from the amount on screen.
    const at = useRef(d), hold = useRef(null); at.current = d;
    const turn = (l, by) => { const to = C.turn(l, p, at.current[l.id], by); if (to !== null) t.set(l.id, to); }, let_go = () => { clearInterval(hold.current); clearTimeout(hold.current); hold.current = null; };
    useEffect(() => let_go, []);
    const press = (l, by) => ({ onPointerDown: (e) => { if (e.button) return; let_go(); hold.current = setTimeout(() => { held.current = true; hold.current = setInterval(() => turn(l, by), 130); }, 450); }, onPointerUp: let_go, onPointerCancel: let_go, onPointerLeave: let_go, onContextMenu: (e) => e.preventDefault(),
      onClick: () => { let_go(); if (held.current) { held.current = false; return; } turn(l, by); } });
    const round = (off) => ({ width: 46, height: 46, borderRadius: '50%', border: `1px solid ${cs.ink}`, background: cs.paper, color: cs.ink, fontSize: 24, lineHeight: 1, cursor: off ? 'default' : 'pointer', opacity: off ? 0.35 : 1, padding: 0, touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' });
    // The one place here that speaks of the one left alone, besides the warning on a change that hurts them.
    const left = full && !full.failed && was && !was.failed ? C.leftLine(full, any ? was : null) : '';
    const on = ids.map(id => {
      const l = C.get(id), v = d[id], q0 = C.planOf(p, C.without(d, id), shell), x0 = ids.length > 1 ? C.judge(q0, know, want, pair) : was, name = l.on(p, next), was0 = l.get(p), dn = C.turn(l, p, v, -1) === null, up = C.turn(l, p, v, 1) === null;
      const lines = plain && id === 'cuts' ? ['These scores are without automatic cuts, so this doesn\u2019t move them.' + (v > 0 ? '' : ' If you keep it, Results will show this score.')] : C.notes(l, v, p, next, full, x0, shell).filter(s => !(left && ids.length === 1 && (s === C.hurtLine(full, x0) || s === C.helpLine(full, x0)))), health = id === 'stop' && window.cvHealthTryText && window.cvHealthTryText({ ...p, ...C.toStore(p, d) }, shell && shell.kept);
      return <li key={id} data-on={id} style={{ border: `1px solid ${cs.ink}`, background: cs.paperWarm, padding: '10px 12px 4px', marginBottom: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '6px 10px' }}><span data-name="" style={{ ...text, fontWeight: 600, flex: '1 1 130px', scrollMarginTop: 220 }}>{name}{l.sub && <span style={{ ...soft, fontSize: 14, fontWeight: 400, display: 'block' }}>{l.sub}</span>}</span>
          <span style={{ display: 'flex', alignItems: 'center' }}><button type="button" aria-label={name + ': less'} aria-disabled={dn} {...press(l, -1)} style={round(dn)}>&minus;</button><output style={{ ...num, minWidth: 76, textAlign: 'center', fontSize: 22 }}>{l.show(v)}</output><button type="button" aria-label={name + ': more'} aria-disabled={up} {...press(l, 1)} style={round(up)}>+</button></span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><span style={{ ...soft, fontSize: 14 }}>{l.other && C.same(was0, 0) ? 'Not in your plan' : 'Your plan: ' + l.show(was0)}</span><button type="button" onClick={() => { then.current = 'list'; t.off(id); }} aria-label={'Turn off: ' + name} style={link}>Turn off</button></div>
        {say(lines.concat(health ? [health] : []))}</li>;
    });
    const H = wide ? 'h2' : 'h1', ready = !!full && !full.failed, bold = { fontSize: 14, lineHeight: 1.45, fontWeight: 600, color: GREEN, margin: '8px 0 0' };
    return (
      <div ref={root} data-try-page="" style={{ position: 'relative', fontFamily: cs.body, color: cs.ink, textAlign: 'left' }}>
        <span role="status" style={srOnly}>{!any ? '' : blind && sure ? 'We couldn\u2019t check this without automatic cuts. You can still keep it.' : !ready ? 'Working out the score.' : `With these changes: ${full.score}%${plain ? ' without automatic cuts' : ''}. ${bareSay ? bareSay + ' ' : ''}${left ? left + ' ' : ''}Not in your plan yet.`}</span>
        {!wide && <Gone t={t} />}
        <H data-try-title="" style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 27, lineHeight: 1.15, margin: '0 0 4px' }}>Try changes</H>
        <p style={{ ...soft, marginBottom: 12 }}>Nothing changes in your plan until you tap Keep.</p>
        {plain && <p data-plain="" style={{ ...text, marginBottom: 12 }}>These scores are without automatic cuts, so you can see what would make your plan last without them.</p>}
        <div data-scores="" style={{ position: 'sticky', top: 0, zIndex: 4, background: cs.paper, paddingBottom: 8, borderBottom: `1px solid ${cs.rule}` }}><div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', border: `1px solid ${cs.ink}` }}><Col title={own ? 'Your plan' : 'The sample plan'} x={was} q={p} sure /><Col title={ids.length > 1 ? 'With these ' + ids.length : 'With this change'} x={any ? now : null} q={next} sure={!!full} dark /></div>
          <p style={bold}>{plain ? 'Without automatic cuts. ' : ''}The goal is 90%.</p></div>
        {!any && left && <p data-left="" style={{ ...text, margin: '12px 0 0' }}>{left}</p>}
        {any && <>
          <h2 style={h3}>On now</h2><ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{on}</ul>
          {ready && left && <p data-left="" style={{ ...text, margin: '0 0 12px' }}>{left}{T.guessed(p, [full.alone]) ? ` That counts on half of ${T.guessed(p, [full.alone])} going on.` : ''}</p>}
          {blind && sure && <p data-blind="" style={{ ...text, fontWeight: 600, margin: '0 0 12px' }}>We couldn&rsquo;t check this without automatic cuts. You can still keep it.</p>}
          {ready && bareSay && <p data-bare="" style={{ ...text, fontWeight: 600, margin: '0 0 12px' }}>{bareSay}</p>}
          {ready && full.exact < 90 && was && !was.failed && <p style={{ ...text, margin: '0 0 12px' }}>{was.exact >= 90 ? 'That takes you under the 90% goal.' : full.exact < was.exact ? 'That takes you further from 90%.' : 'That\u2019s still under 90%. Try a bigger step, or add another change.'}</p>}
          {own ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><button type="button" data-keep="" aria-disabled={!sure || t.busy} onClick={() => { if (sure) t.keep(first, two, onDone); }} style={{ ...btn(true), opacity: sure ? 1 : 0.5 }}>{t.busy ? 'Updating\u2026' : ids.length === 1 ? 'Keep in my plan' : ids.length === 2 ? 'Keep both' : `Keep all ${ids.length}`}</button><button type="button" data-off="" onClick={() => { then.current = 'list'; t.clear(); }} style={btn(false)}>{ids.length === 1 ? 'Turn it off' : 'Turn all off'}</button></div>
            : <p style={text}>This is the sample plan. Enter your numbers to try changes on a plan of your own.</p>}
          <details open={pic} onToggle={e => setPic(e.currentTarget.open)} style={{ borderTop: `1px solid ${cs.rule}`, borderBottom: `1px solid ${cs.rule}`, marginTop: 16 }}><summary style={{ ...text, display: 'flex', alignItems: 'center', gap: 8, minHeight: 50, cursor: 'pointer', fontWeight: 600 }}><span className="cv-chev" aria-hidden="true" /><span>Picture with {ids.length === 1 ? 'this change' : 'these changes'}</span></summary>{pic && <div style={{ paddingBottom: 16 }}>{ready && full.lasts && (!plain || was && was.lasts) ? <LastsCurve lasts={plain ? was.lasts : results.lasts} next={full.lasts} params={next} /> : <p style={soft}>Working it out&hellip;</p>}</div>}</details></>}
        <h2 data-list="" style={h3}>{any ? 'Add another' : 'Tap one to try it'}</h2>
        <p style={{ ...soft, fontSize: 14, margin: '0 0 6px' }}>{low ? 'Each age is how long your money lasts in 90% of the simulations' + (any ? ', with that change on top of what\u2019s on now.' : ', with that one change.') : (any ? 'Each score is with that change on top of what\u2019s on now.' : 'Each score is with that one change.') + (C.weak(was) ? ' The ones that help the one left alone most come first.' : '')}</p>
        {!mains ? <p role="status" style={{ ...soft, minHeight: 300 }}>Working out what each change would do&hellip;</p> : mains.length ? <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{mains}</ul> : <p style={soft}>Nothing more to add here.</p>}
        {others && others.length > 0 && <><h2 style={h3}>Other ways</h2><ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{others}</ul></>}
      </div>
    );
  }

  Object.assign(window, { CvTry, TryHost, TryStrip, ResultsBody: Results, TryChanges, LastsCurve, cvUseWide: useWide });
})();
