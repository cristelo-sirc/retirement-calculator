// short-start.jsx — V20.7: the screens of the short first path, and what Results shows after it: details that could sharpen the
// score, each with its points, and the numbers Compass filled in. The questions, limits and rules are in short-start.js.
// One set of components for both layouts (`compact` = the phone), so they can't drift apart. Loaded before cover-inputs.jsx.

(function () {
  const S = window.ShortStart, Pool = window.ScorePool, cs = window.cvStyles, PR = window.PlanRefresh, NE = window.NumericEntry;
  const { useState, useEffect, useRef, useMemo, useContext } = React;
  const money = (v) => window.MockEngine.formatCurrency(v);
  const FMT = { share: (v) => (v === '' ? '' : FMT.pct(v) + '%'), usd: money, age: (v) => String(v), pct: (v) => String(Math.round(v * 100) / 100) };
  // The worker is asked for with this file's own ?v=, so a release never mixes two versions of the math.
  const tag = document.querySelector && document.querySelector('script[src*="short-start.js"]');
  Pool.setup('cover-app/score-worker.js' + (tag && tag.src.indexOf('?') !== -1 ? tag.src.slice(tag.src.indexOf('?')) : ''));
  const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const STEP_KEY = 'compassShortStep';

  // ---- pieces --------------------------------------------------------------------------
  const text = { fontFamily: cs.body, color: cs.ink }, soft = { ...text, color: cs.ink70, fontSize: 14, lineHeight: 1.45, textWrap: 'pretty' };
  const labelStyle = { ...text, fontSize: 16, fontWeight: 600, lineHeight: 1.35 };
  const plainBtn = { fontFamily: cs.body, color: cs.ink, background: 'transparent', border: 'none', padding: 0, margin: 0, cursor: 'pointer', textAlign: 'left' };
  const linkBtn = { ...plainBtn, minHeight: 44, fontSize: 14.5, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 };
  const bigBtn = (dark) => ({ ...plainBtn, minHeight: 50, padding: '0 20px', fontSize: 15.5, fontWeight: 600, textAlign: 'center', border: `1px solid ${cs.ink}`, background: dark ? cs.ink : 'transparent', color: dark ? cs.paper : cs.ink });
  const roundBtn = { width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(26,24,21,0.5)', background: 'transparent', color: cs.ink, cursor: 'pointer', fontSize: 22, lineHeight: 1,
    display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto', fontFamily: cs.body };
  const Tag = () => <span style={{ fontFamily: cs.body, fontSize: 11.5, fontWeight: 600, color: cs.clay, border: `1px solid ${cs.clay}`, padding: '1px 6px', marginLeft: 8, whiteSpace: 'nowrap', verticalAlign: 1 }}>Example</span>;

  // One typed number. `mark` = it still holds an example; `onSame` = they typed the example's own number, so it's theirs now.
  function NumBox({ f, value, onChange, mark, onSame, note, ask, hint, exKey, held, children }) {
    return (
      <div data-ex={exKey} data-box="" style={{ padding: '0 0 26px', ...(held ? heldStyle : null) }}>
        <div style={labelStyle}>{f.label}{mark && <Tag />}</div>
        {f.help && <div style={{ ...soft, marginTop: 2 }}>{f.help}</div>}
        <window.NumericStepper label={f.label} value={value} onChange={onChange} onSame={onSame} min={f.min} max={f.max} step={f.step} precision={f.precision != null ? f.precision : f.f === 'pct' ? undefined : 0}
          format={FMT[f.f]} suffix={f.f === 'pct' ? '%' : ''} belowMin={f.low} aboveMax={f.high === 'share' ? 'This box is a share of your pay, not an amount.' : f.high === 'year' ? 'For a yearly payment, divide it by 12.' : f.high === 'rent' ? 'For a yearly rent, divide it by 12.' : undefined} buttonStyle={roundBtn}
          rowStyle={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${cs.ink}`, padding: '8px 0' }}
          inputStyle={{ width: '100%', minWidth: 0, margin: '0 10px', padding: '3px 4px', border: 'none', borderRadius: 2, textAlign: 'center', fontFamily: cs.display, fontSize: 28, color: mark ? cs.ink50 : cs.ink, fontVariantNumeric: 'tabular-nums', cursor: 'text' }}
          errorStyle={{ marginTop: 7, color: cs.clay, lineHeight: 1.4 }} />
        {note && <div role="note" style={{ ...text, marginTop: 9, borderLeft: `2px solid ${cs.clay}`, paddingLeft: 10, fontSize: 14, lineHeight: 1.45 }}>{note}</div>}
        <window.BoxAsk ask={ask} />
        <window.BoxHint text={hint} />
        {children}
      </div>
    );
  }
  const heldStyle = { borderLeft: `3px solid ${cs.clay}`, paddingLeft: 13, marginLeft: -16 };       // Next is waiting for this one
  // Two or more choices. value null = nobody has answered yet; `held` = Next is waiting for it.
  function PickBox({ f, value, onChange, held, exKey }) {
    const on = (v) => value !== null && value !== undefined && String(v) === String(value);
    return (
      <div data-ex={exKey} data-pick={f.k} role="group" aria-label={f.label} style={{ padding: '0 0 26px', ...(held ? heldStyle : null) }}>
        <div style={labelStyle}>{f.label}</div>
        {f.help && <div style={{ ...soft, marginTop: 2 }}>{f.help}</div>}
        {f.tall
          ? f.list.map(o => <button key={String(o[0])} type="button" aria-pressed={on(o[0])} onClick={() => onChange(o[0])} style={{ ...plainBtn, display: 'block', width: '100%', minHeight: 54, padding: '9px 14px', marginTop: 8, fontSize: 15,
              border: `1px solid ${on(o[0]) ? cs.ink : 'rgba(26,24,21,0.45)'}`, background: on(o[0]) ? cs.paperWarm : 'transparent' }}><span style={{ display: 'block', fontWeight: 600 }}>{o[1]}</span>{o[2] && <span style={{ ...soft, display: 'block' }}>{o[2]}</span>}</button>)
          : <div style={{ display: 'flex', border: `1px solid ${cs.ink}`, marginTop: 10 }}>{f.list.map((o, n) => <button key={String(o[0])} type="button" aria-pressed={on(o[0])} onClick={() => onChange(o[0])}
              style={{ ...plainBtn, flex: '1 1 0', minWidth: 0, minHeight: 48, padding: '6px 6px', fontSize: 15, fontWeight: 600, lineHeight: 1.25, textAlign: 'center', borderLeft: n ? `1px solid ${cs.ink}` : 'none',
                background: on(o[0]) ? cs.ink : 'transparent', color: on(o[0]) ? cs.paper : cs.ink }}>{o[1]}</button>)}</div>}
        {held && <div style={{ ...text, marginTop: 8, fontSize: 14, fontWeight: 500, color: cs.clay }}>Still needs an answer.</div>}
        {value === 'unsure' && <div style={{ ...soft, marginTop: 8 }}>We&rsquo;ll leave it out for now.</div>}
      </div>
    );
  }

  // V20.11: how much of a pension (or annuity, or rent) goes on to the one left. One component for the short path and the chapters.
  // mate = whose income it is: 0 yours, 1 your partner's. The value is a share, or null for "Not sure", which counts half and says so.
  function PensionLeft({ params, mate, onChange, wide }) {
    const ME = window.MockEngine, k = mate ? 'spousePensionLeft' : 'pensionLeft', v = params[k], g = ME.goesOn && v !== undefined ? ME.goesOn(params, mate ? 'spouse' : 'user') : null, [other, setOther] = useState(false);
    if (!g) return null;
    const typed = other || (v !== null && !S.LEFT.some(o => o[0] === v)), amount = money(params[mate ? 'spousePension' : 'pension']), pen = /pension/.test(g.what), both = / and /.test(g.what), started = pen && (mate ? params.spouseAge >= params.spousePensionStartAge : params.currentAge >= params.pensionStartAge);
    const on = (o) => (typed ? o === 'other' : o === v), tap = (o) => { if (o === 'other' && typed) return; setOther(o === 'other'); onChange(o === 'other' ? null : o); };      // "Another share" isn't an answer until a number is typed, and a second tap keeps what was
    const less = 'less than the full pension: often 3% to 10% less if half goes on, and 6% to 20% less if all of it does. The pension papers give the exact amount. With the full pension, both scores look too good.';
    const sum = v === 0 && !started ? `With None, the ${amount} above should be the full pension, before tax.` : started ? `The ${amount} above should be what ${mate ? 'their' : 'your'} pension pays now, before tax.` : v === null ? `Still choosing? Try each answer, and change the ${amount} above to what that choice pays. It\u2019s ${less}` : `The ${amount} above should be what\u2019s paid with this choice, before tax. That\u2019s ${less}`;
    const note = { ...soft, marginTop: 8 };
    return (
      <div data-ex={k} style={{ padding: '0 0 26px', ...(wide ? { gridColumn: '1 / -1', maxWidth: 600 } : null) }}>
        <div role="group" aria-label={S.leftLabel(params, mate)}>
          <div data-hq="" style={{ ...labelStyle, outline: 'none' }}>{S.leftLabel(params, mate)}</div>
          <div style={{ ...soft, marginTop: 2 }}>{pen ? 'This is chosen when the pension starts.' : 'Rent usually all goes on, so choose All of it. For an annuity, the contract says.'}{both ? ' One answer covers this and any annuity or rent. A $20,000 pension that stops and $20,000 of rent that goes on is Half.' : ''} Compass also scores one of you living on alone, and this answer changes only that score.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 10 }}>{S.LEFT.map(o => <button key={String(o[0])} type="button" aria-pressed={on(o[0])} onClick={() => tap(o[0])}
            style={{ ...plainBtn, minHeight: 48, padding: '6px 4px', fontSize: 15, fontWeight: 600, lineHeight: 1.2, textAlign: 'center', border: `1px solid ${cs.ink}`, background: on(o[0]) ? cs.ink : 'transparent', color: on(o[0]) ? cs.paper : cs.ink }}>{o[1]}</button>)}</div>
        </div>
        {typed && <div style={{ marginTop: 16, marginBottom: -20 }}><NumBox f={{ label: 'The share of ' + (mate ? 'your partner\u2019s ' : 'your ') + (both ? 'pension and annuity or rent' : pen ? 'pension' : 'annuity or rent') + ' that goes on', help: v === null ? 'Type the share from ' + (pen ? 'the pension papers' : 'the contract') + '. We count half until you do.' : '', f: 'share', min: 0, max: 100, step: 5, precision: 2 }} value={v === null ? '' : v} onChange={x => { setOther(true); onChange(x); }} note={v > 0 && v < 1 ? `That\u2019s less than 1%. For ${FMT.pct(v * 100)}%, type ${FMT.pct(v * 100)}.` : null} /></div>}
        {v === null && !typed && <div role="note" style={note}>We count half until you know.</div>}
        {/* The amount and the choice go together. Said for every answer: a full pension typed above makes both scores too good if some goes on, and a smaller one too low if none does. */}
        {pen && (v !== null || (!typed && !started)) && <div role="note" style={{ ...note, borderLeft: `2px solid ${cs.clay}`, paddingLeft: 10, color: cs.ink }}>{sum}</div>}
        {pen && <Fold title="Which one fits my pension?">{S.LEFT_HELP.map(h => <p key={h[0]} style={{ ...soft, margin: '0 0 8px' }}><strong style={{ color: cs.ink, fontWeight: 600 }}>{h[0]}:</strong> {h[1]}</p>)}</Fold>}
      </div>
    );
  }
  const Fold = ({ title, children }) => <details style={{ marginTop: 10 }}><summary style={{ ...text, display: 'flex', alignItems: 'center', gap: 7, minHeight: 48, cursor: 'pointer', fontSize: 15, fontWeight: 600 }}><span className="cv-chev" aria-hidden="true" /><span>{title}</span></summary>{children}</details>;

  // V20.13: under a Social Security box, for someone without their statement: where to find the number, and a rough one from their pay.
  // Nothing goes into the box until they tap. est = MockEngine.ssEstimate, or null when there is no pay to go by. on = the box holds it now.
  function SSHelp({ mate, est, on, value, onUse }) {
    const mine = !mate, pay = est && money(est.pay), moved = on && est && est.year !== value;
    return (
      <div>
        {on && <div role="note" data-est="" style={{ ...text, marginTop: 9, borderLeft: `2px solid ${cs.clay}`, paddingLeft: 10, fontSize: 14, lineHeight: 1.45 }}>This is our rough estimate from {mine ? 'your' : 'their'} pay. Type the one on {mine ? 'your' : 'their'} statement over it when you have it.
          {moved && <button type="button" onClick={onUse} style={{ ...linkBtn, display: 'block' }}>{mine ? 'Your' : 'Their'} pay or dates changed. Use {money(est.year)} now</button>}</div>}
        <Fold title={mine ? 'I don\u2019t have my statement' : 'We don\u2019t have their statement'}>
          {est && !on && <div style={{ border: `1px solid ${cs.rule}`, background: cs.paperWarm, padding: '12px 14px', marginBottom: 12 }}>
            <div style={{ ...text, fontSize: 15.5, lineHeight: 1.45 }}>From {pay} a year, a rough amount at 67 is <strong>{money(est.year)} a year</strong>, or {money(est.month)} a month.</div>
            <button type="button" data-use-est="" onClick={onUse} style={{ ...holdBtn, marginTop: 10 }}>Use {money(est.year)} for now</button></div>}
          {est && <p style={{ ...soft, margin: '0 0 10px' }}>It uses Social Security&rsquo;s own formula, as if {mine ? 'you' : 'they'}&rsquo;d worked every year from 22{est.stop < 67 ? ' until ' + (mine ? 'you' : 'they') + ' stop at ' + est.stop : ''}, for a little less pay in earlier years. Years without work, or in a job that doesn&rsquo;t pay into Social Security, make the real one smaller.</p>}
          <p style={{ ...soft, margin: '0 0 8px' }}><strong style={{ color: cs.ink, fontWeight: 600 }}>For the real one,</strong> sign in at ssa.gov/myaccount and look for the monthly amount at 67. Then multiply it by 12.</p>
          {!est && <p style={{ ...soft, margin: '0 0 8px' }}>{mine ? 'You' : 'They'} can also get a rough one without signing in, from the Quick Calculator on ssa.gov.</p>}
          {!mate && <p style={{ ...soft, margin: '0 0 8px' }}><strong style={{ color: cs.ink, fontWeight: 600 }}>Widowed, or divorced after 10 years of marriage?</strong> You may qualify on their record. Compass doesn&rsquo;t work that out, so ask Social Security.</p>}
        </Fold>
      </div>
    );
  }
  // Is the amount in the box our estimate? The mark says so. A plan saved before marks existed has none, so there the amount itself has to match.
  function isEst(plan, p, k) {
    if (plan.isUnsure(k) || plan.tracked || !window.MockEngine.ssEstimate) return plan.isUnsure(k);
    const e = window.MockEngine.ssEstimate(p, k === 'spouseSS' ? 'spouse' : 'user'); return !!e && e.year === p[k];
  }
  // V20.13: the last line of the spending step.
  function SpendTotal({ params }) {
    const t = S.spendTotal && S.spendTotal(params); if (!t) return null;
    return (
      <div data-total="" role="status" style={{ ...text, borderTop: `2px solid ${cs.ink}`, padding: '12px 0 22px', fontSize: 16, lineHeight: 1.5 }}>
        <div>{t.bits.map((b, i) => <span key={b[0]}>{i ? ' + ' : ''}{money(b[1])} {b[0]}</span>)}</div>
        <div style={{ fontSize: 18, fontWeight: 600 }}>= {money(t.year)} a year, about {money(t.year / 12)} a month</div>
        <div style={{ ...soft, marginTop: 4 }}>Before health costs and income tax, which Compass adds.{t.after ? ' After the house is paid off at ' + t.after.age + ', it\u2019s ' + money(t.after.year) + '.' : ''} If your everyday number already includes {t.home}, take that part out above.</div>
      </div>
    );
  }

  // ---- the five steps --------------------------------------------------------------------
  function loadStep() { try { const n = parseInt(sessionStorage.getItem(STEP_KEY), 10); if (n >= 0 && n < S.STEPS.length) return n; } catch (e) {} return 0; }
  function healthLead(p) {
    const e = window.MockEngine.healthCosts(p).early;
    return e.length ? null : 'At the ages you\u2019ve given, ' + (p.hasPartner ? 'you\u2019ll both have Medicare by then' : 'you\u2019ll have Medicare by the time you stop work') + ', so there\u2019s nothing you have to answer here.';
  }
  const LEAD0 = (left) => (left ? 'Numbers marked Example are made up. Change them to yours.' : 'Change anything that\u2019s different now.');

  function ShortNumbers({ params, setParams, compact, onFinish, resultsReady, adjustNote, freshStart, onEvery }) {
    const plan = useContext(window.CvPlan), root = useRef(null), foot = useRef(null), then = useRef(null);
    const [step, setStep] = useState(() => (plan.isSample ? 0 : loadStep())), [held, setHeld] = useState(false), [stop, setStop] = useState(null), [round, setRound] = useState(0), [healthRound, setHealthRound] = useState(0), told = useRef(null);
    const [seen, setSeen] = useState([]);
    useEffect(() => { if (plan.begin) plan.begin(); }, []);          // someone typing over the built-in sample starts a plan of their own
    const open = (k) => plan.isOpen(k), conflicts = PR.findConflicts(params);
    // What Next waits for on a page: a question with no fair guess, and an amount that looks like a month's in a yearly box.
    // V20.8: once a plan has been on Results, its new questions wait there, as for any saved plan. V20.7 let those numbers through.
    const later = (f) => resultsReady && (f.ask === 'home' || f.ask === 'payment' || (f.ask === 'pension' && !PR.monthlySSNote(params[f.k])));
    const asked = (f) => { const a = plan.short && f.ask && !later(f) && (f.ask === 'home' || !plan.isExample(f.k)) ? askFor(f) : null; return a && !PR.isKept(plan.kept, a.key, a.value) ? a : null; };
    // Only for a plan begun here. One from before is never held up: Results asks what it has to, as it did.
    const missing = (i) => (!plan.short ? [] : S.fields(i, params, open)).map(f => { const a = asked(f); return a ? { ...f, asking: a } : f.need && !(f.first && resultsReady) ? f : null; }).filter(Boolean);
    const put = (k, v) => {
      const io = window.CompassIO, was = io._was || (io._was = {});
      if (k.slice(0, 2) === 'q:') {
        // No, then Yes: what they had typed comes back. Without it, Yes shows our example again, tagged as one.
        const name = k.slice(2), u = 'u:' + name, own = name === 'tax' ? ['stateTaxRate'] : [name, name + 'StartAge'], kept = name === 'tax' ? own : own.concat(name + 'Left'), amount = params[own[0]];
        if (v !== 'yes' && amount > 0) was[k] = { set: Object.fromEntries(kept.map(x => [x, params[x]])), marks: own.filter(x => !plan.isExample(x)), kind: window.MockEngine.leftKind && name !== 'tax' ? window.MockEngine.leftKind(params, name === 'spousePension') : null };
        const back = v === 'yes' && !(amount > 0) ? was[k] : null;
        plan.mark([k].concat(v === 'unsure' ? [u] : [], back ? back.marks : []), v === 'yes' ? (back || amount > 0 ? [u] : [u].concat(own)) : v === 'no' ? [u].concat(own) : own);
        io._filled = v === 'yes' && !back && !(amount > 0) ? own[0] : null;
        setParams(p => S.write(p, k, v, back && { ...back.set, set: back.set, kind: back.kind })); return;
      }
      // A partner with no pay follows your date (see settle). When the pay comes back, so does the date they had.
      if (k === 'spouseSalary') {
        if (!v && params.spouseSalary > 0) was.stop = params.spouseRetireAge;
        else if (v && !params.spouseSalary && was.stop > params.spouseAge) { const stop = was.stop; was.stop = null; setParams(p => ({ ...S.write(p, k, v), spouseRetireAge: stop })); return; }
      }
      setParams(p => S.write(p, k, v));
    };
    const go = (i, wait) => {
      if (!S.STEPS[i]) return;
      try { sessionStorage.setItem(STEP_KEY, String(i)); } catch (e) {}
      setSeen(s => (s.includes(step) ? s : [...s, step])); setStop(null); setHeld(!!wait); setStep(i); then.current = wait ? 'missing' : 'top';
    };
    window.useAimedBox(root, round);
    useEffect(() => { setStop(null); }, [params]);          // the number is right now, or something else was answered
    // After a step opens or an answer is given beside Next, the page and the cursor go where the eye should.
    useEffect(() => {
      const what = then.current, el = root.current; then.current = null; if (!what || !el) return;
      const first = missing(step)[0], box = (k) => el.querySelector(`[data-ex="${k}"]`);
      if (what === 'top') { el.scrollTop = 0; window.cvFocus(el.querySelector('h1')); return; }
      const aim = what === 'missing' ? first && box(first.k) : box(first ? first.k : what); if (aim) aim.scrollIntoView({ block: aim.getBoundingClientRect().height > el.clientHeight ? 'start' : 'center' });
      if (what === 'missing') { const b = foot.current && foot.current.querySelector('[data-hold]'); if (b) window.cvFocus(b); }
      else { const b = foot.current && foot.current.querySelector('[data-hold] button,[data-next]'); if (b) b.focus({ preventScroll: true }); }
    });
    // A number that wasn't kept is said once, right beside the button that was tapped. A second tap goes on.
    const refused = () => {
      // One further up is easy to miss once other boxes are filled in after it, so its message still counts here, once.
      const old = root.current && root.current.querySelector('[data-box] [role="alert"]');
      if (!NE.takeRejection()) {
        if (!old || told.current === old) return false;
        told.current = old; const b = old.closest('[data-box]'); b.scrollIntoView({ block: 'center' }); setStop({ label: b.firstChild.textContent.replace(/Example$/, ''), text: old.textContent }); return true;
      }
      const tell = (again) => {
        const said = NE.lastRejected && NE.lastRejected(), b = said && said.closest && said.closest('[data-box]'), msg = b && b.querySelector('[role="alert"]');
        if (!msg && again) { setTimeout(tell, 0); return; }                     // the box was left by this very tap, and its message isn't drawn yet
        told.current = msg; setStop(msg && root.current && root.current.contains(b) ? { label: b.firstChild.textContent.replace(/Example$/, ''), text: msg.textContent } : null);
      };
      tell(true); return true;
    };
    const leave = (i) => { if (!refused()) go(i); };
    const next = () => {
      if (refused()) return; setStop(null);
      if (miss.length) { setHeld(true); then.current = 'missing'; setRound(n => n + 1); return; }
      if (step < S.STEPS.length - 1 && !resultsReady) return go(step + 1);
      const bad = S.STEPS.findIndex((s, i) => missing(i).length); if (bad !== -1) return go(bad, true);
      if (window._coverNav) window._coverNav('cover'); if (onFinish) onFinish();
    };
    const type = (f) => { const i = root.current && root.current.querySelector(`[data-ex="${f.k}"] input`); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } };
    const answer = (f, v) => { then.current = f.k; if (f.t === 'health') { setParams(p => window.MockEngine.healthAnswer(p, 'unsure', [null, null])); setHealthRound(n => n + 1); } else put(f.k, v); };

    const askFor = (f) => {
      const set = (n) => put(f.k, n);
      if (f.ask === 'ss') return window.cvAskMonthlySS(params, f.k, set);
      if (f.ask === 'pension') return window.cvAskMonthlyPension(params, f.k, set);
      if (f.ask === 'rent') return window.cvAskYearlyRent(params, set);
      if (f.ask === 'payment') return window.cvAskYearlyPayment(params, set);
      if (f.ask === 'home') return window.cvAskZeroHome(params);
      return f.ask === 'pay' ? window.cvAskMonthlyPay(params, f.k, set) : f.ask ? window.cvAskMonthlyYear(params, f.k, 500, set) : null;
    };
    const mateOf = (k) => (k === 'spouseSS' ? 'spouse' : 'user'), estOf = (k) => (window.MockEngine.ssEstimate && (k === 'ssBenefit' || k === 'spouseSS') ? window.MockEngine.ssEstimate(params, mateOf(k)) : null);
    const useEst = (k) => { const e = estOf(k); if (!e) return; plan.mark([k, 'u:' + k], []); window.CompassIO._filled = k; setParams(p => ({ ...p, [k]: e.year })); };
    const miss = missing(step), waiting = held && miss.length > 0, isHeld = (f) => waiting && miss.some(x => x.k === f.k);
    const hintFor = (f) => !plan.short && PR.SHORT_EX[f.k] === params[f.k] ? 'This is our example. Type yours over it.' : f.hint === 'topup' ? window.cvTopUpHint(params, f.k) : f.hint === 'early' ? PR.earlyPensionNote(params, f.k === 'pensionStartAge' ? 'user' : 'spouse') : f.hint === 'home' ? window.cvHousingHint(params) : f.ask === 'pension' ? PR.pensionHint(params[f.k], params, f.k)
      : f.ask === 'spending' && params.spending >= 10000 ? money(params.spending) + ' a year is about ' + money(params.spending / 12) + ' a month.' : null;
    const noteFor = (f) => f.note ? S.relabel(PR.conflictNote(conflicts, f.k)) || (f.k === 'propertyTax' ? PR.homeCostNote(params.propertyTax) : null) : null;
    const draw = (f) => {
      if (f.t === 'part') return <h2 key={'part-' + f.label} style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 22, lineHeight: 1.2, margin: '4px 0 18px', borderTop: `1px solid ${cs.rule}`, paddingTop: 14 }}>{f.label}</h2>;
      if (f.t === 'health') return <window.HealthCosts key={'health' + healthRound} params={params} setParams={setParams} compact={compact} brief boxes={<React.Fragment>
        {window.MockEngine.healthCosts(params).early.length > 0 && <NumBox f={{ k: 'healthcare', label: 'Health costs a year, until 65', help: 'For each person: premiums plus what they pay for care.', f: 'usd', min: 0, max: 60000, step: 500 }} value={params.healthcare} onChange={v => put('healthcare', v)} />}
        <NumBox f={{ k: 'healthcare65', label: 'Health costs a year, from 65', help: 'For each person, Medicare\u2019s premium included.', f: 'usd', min: 0, max: 60000, step: 100 }} exKey="healthcare65" value={params.healthcare65} onChange={v => put('healthcare65', v)} note={window.cvHealth65Note(params.healthcare65)} mark={plan.isExample('healthcare65')} onSame={plan.isExample('healthcare65') ? () => plan.confirm('healthcare65') : undefined} />
      </React.Fragment>} />;
      if (f.t === 'left') return <window.PensionLeft key={f.k} params={params} mate={f.k === 'spousePensionLeft' ? 1 : 0} onChange={v => put(f.k, v)} />;
      if (f.t === 'pick') {
        const k = f.k.slice(2), amount = f.q ? params[k === 'tax' ? 'stateTaxRate' : k] : 0;
        const value = f.q ? (amount > 0 ? 'yes' : open(f.k) ? null : plan.isUnsure(k) ? 'unsure' : 'no') : f.need ? null : params[f.k];
        return <PickBox key={f.k} f={f.q && !plan.tracked ? { ...f, list: f.list.filter(o => o[0] !== 'unsure') } : f} exKey={f.k} value={value} held={isHeld(f)} onChange={v => put(f.k, v)} />;
      }
      const ex = plan.isExample(f.k);
      return <NumBox key={f.k} f={f} exKey={f.k} value={params[f.k]} onChange={v => put(f.k, v)} mark={ex} onSame={ex ? () => plan.confirm(f.k) : undefined} note={noteFor(f)} ask={askFor(f)} hint={hintFor(f)} held={isHeld(f)}>{f.ask === 'ss' && window.MockEngine.ssEstimate ? <SSHelp mate={f.k === 'spouseSS'} est={estOf(f.k)} on={isEst(plan, params, f.k)} value={params[f.k]} onUse={() => useEst(f.k)} /> : null}</NumBox>;
    };
    const shown = (f) => (f.f === 'pct' ? FMT.pct(params[f.k]) + '%' : money(params[f.k]));
    const st = S.STEPS[step], list = S.fields(step, params, open), cut = list.findIndex((f, n) => n > 0 && f.t === 'part'), last = step === S.STEPS.length - 1;
    const lead = step === 0 ? LEAD0(plan.left.length > 0) : step === 3 ? healthLead(params) : st.lead;
    // Back from Results to replace our examples: one tap to the next page that still has one.
    const nextLeft = resultsReady && plan.left.find(e => e.step > step) || resultsReady && plan.left.find(e => e.step < step) || null;
    const seeing = resultsReady || last, first = waiting ? miss[0] : null, ours = waiting ? miss.filter(f => f.t === 'num' && !f.asking) : [];      // ours = our numbers, said right or replaced in one go

    const body = (
      <div ref={root} style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: compact ? '24px 20px 12px' : 'clamp(20px, 4vh, 38px) clamp(24px, 5vw, 56px) 12px' }}>
        <div style={{ maxWidth: compact ? 'none' : cut > 0 ? 900 : 600 }}>
          {adjustNote && adjustNote.length > 0 && <div style={{ ...text, marginBottom: 20, padding: '10px 14px', border: `1px solid ${cs.amber}`, background: cs.amberSoft, fontSize: 14, lineHeight: 1.5 }}>{window.cvAdjustMessage(adjustNote)}</div>}
          {!freshStart && step === 0 && plan.isSample && !plan.short && <div style={{ marginBottom: 24 }}><window.CoverSaveLoadCallout params={params} setParams={setParams} prompt="Returning? Load your saved plan instead of typing it again." primary="load" compact /></div>}
          <h1 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: compact ? 30 : 38, lineHeight: 1.08, letterSpacing: '-0.01em', margin: '0 0 8px' }}>{st.title}</h1>
          {lead && <p style={{ ...soft, fontSize: 15.5, margin: '0 0 26px' }}>{lead}</p>}
          {!compact && cut > 0 ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0 56px', alignItems: 'start' }}><div>{list.slice(0, cut).map(draw)}</div><div>{list.slice(cut).map(draw)}</div></div> : list.map(draw)}
          {step === 2 && !miss.some(f => f.t === 'num' && !f.asking) && <SpendTotal params={params} />}
          {step === 0 && <p style={{ ...soft, margin: '0 0 10px' }}>{window.CV_PRIVACY_NOTE}</p>}
          {onEvery && (resultsReady || step === 0) && compact && <button type="button" onClick={() => { if (!refused()) onEvery(step); }} style={linkBtn}>{resultsReady ? 'See every setting' : 'Rather answer everything now? See every setting'}</button>}
        </div>
      </div>
    );
    const hold = first ? (
      <div data-hold="" role="group" aria-label="Before you go on" style={holdStyle(compact)}>
        <div role="alert"><div style={{ ...text, fontSize: 14, fontWeight: 600, color: cs.clay }}>{miss.length === 1 ? 'One answer needed before you go on' : miss.length + ' answers needed before you go on'}</div>
          <div style={{ ...text, fontSize: 17, fontWeight: 600, lineHeight: 1.35, marginTop: 2 }}>{first.asking ? first.label + ': ' + first.asking.text : first.t !== 'num' ? first.label : ours.length === 1 ? first.label + ' is still our example, ' + shown(first) + '.' : ours.length > 4 ? ours.length + ' boxes on this page still hold our examples. Each one is marked \u201cExample\u201d.' : 'These are still our examples: ' + ours.map(f => f.label.charAt(0).toLowerCase() + f.label.slice(1) + ' (' + shown(f) + ')').join(', ') + '.'}</div></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {first.asking
            ? <React.Fragment><button type="button" onClick={() => { if (first.asking.type) { type(first); return; } then.current = first.k; window.cvUseAmount(plan, first.asking); }} style={holdBtn}>{first.asking.button}</button>
                <button type="button" onClick={() => { then.current = first.k; plan.keep(first.asking.key, first.asking.value); }} style={holdBtn}>{first.asking.right || 'No, that\u2019s the ' + (first.asking.period || 'yearly') + ' amount'}</button></React.Fragment>
            : first.t === 'num'
            ? <React.Fragment><button type="button" onClick={() => type(first)} style={holdBtn}>Type mine</button>
                {estOf(first.k) && <button type="button" onClick={() => { then.current = first.k; useEst(first.k); }} style={holdBtn}>Estimate {first.k === 'spouseSS' ? 'theirs' : 'mine'}: {money(estOf(first.k).year)}</button>}
                <button type="button" onClick={() => { then.current = first.k; plan.mark(ours.map(f => f.k), []); }} style={holdBtn}>{ours.length === 1 ? shown(first) + ' is right for me' : 'They\u2019re right for me'}</button></React.Fragment>
            : first.t === 'health'
            ? <React.Fragment><button type="button" onClick={() => { const q = root.current && (root.current.querySelector('[data-hq]') || root.current.querySelector('[data-ex="healthAsk"]')); if (q) { q.scrollIntoView({ block: 'start' }); window.cvFocus(q); } }} style={holdBtn}>Show me the choices</button>
                <button type="button" onClick={() => answer(first)} style={holdBtn}>Not sure yet</button></React.Fragment>
            : first.list.filter(o => plan.tracked || o[0] !== 'unsure').map(o => <button key={String(o[0])} type="button" onClick={() => answer(first, o[0])} style={holdBtn}>{o[1]}</button>)}
        </div>
      </div>
    ) : stop ? (
      <div data-hold="" role="alert" style={holdStyle(compact)}>
        <div style={{ ...text, fontSize: 14, fontWeight: 600, color: cs.clay }}>{stop.label}</div>
        <div style={{ ...text, fontSize: 16, fontWeight: 600, lineHeight: 1.35, marginTop: 2 }}>{stop.text}</div>
        <div style={{ ...soft, marginTop: 4 }}>Change it, or tap again to go on with the number shown.</div>
      </div>
    ) : null;
    const footer = (
      <div ref={foot} style={{ flex: '0 0 auto', borderTop: `1px solid ${cs.rule}`, background: cs.paper }}>
        {hold}
        <div className="cv-tiny-wrap" style={{ display: 'flex', alignItems: 'center', gap: 16, justifyContent: compact ? 'stretch' : 'space-between', padding: compact ? '10px 20px calc(12px + env(safe-area-inset-bottom, 0px))' : '14px clamp(24px, 5vw, 56px)' }}>
          <button type="button" onClick={() => leave(step - 1)} style={{ ...plainBtn, minHeight: 48, fontSize: 15.5, fontWeight: 600, flex: '0 0 auto', visibility: step ? 'visible' : 'hidden', display: compact && (!step || resultsReady) ? 'none' : 'block' }}>Back</button>
          {nextLeft && <button type="button" onClick={() => { if (refused()) return; window.cvAimAtExample([nextLeft]); then.current = null; setHeld(false); setStop(null); try { sessionStorage.setItem(STEP_KEY, String(nextLeft.step)); } catch (e) {} setStep(nextLeft.step); setRound(n => n + 1); }} style={{ ...bigBtn(false), padding: '0 14px', flex: compact ? '1 1 0' : '0 0 auto' }}>Next example</button>}
          <button type="button" data-next="" onClick={next} style={{ ...bigBtn(true), ...(compact ? { flex: '1 1 0' } : { minWidth: 260 }) }}>{seeing ? 'See my score' : 'Next: ' + S.STEPS[step + 1].title}</button>
        </div>
      </div>
    );
    const bar = <div style={{ height: 4, background: 'rgba(26,24,21,0.12)', flex: '0 0 auto' }}><div style={{ height: 4, width: (step + 1) * 20 + '%', background: cs.ink, transition: 'width 300ms' }} /></div>;
    if (compact) return (
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {resultsReady
          ? <nav aria-label="Parts of my numbers" style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `1px solid ${cs.rule}`, background: cs.paperWarm, padding: '0 10px', overflowX: 'auto', flex: '0 0 auto' }}>
              {S.STEPS.map((x, i) => <button key={x.name} type="button" onClick={() => leave(i)} aria-current={i === step ? 'step' : undefined} style={{ ...plainBtn, flex: 'none', minHeight: 44, padding: '0 8px', fontSize: 14, fontWeight: i === step ? 600 : 400, color: i === step ? cs.ink : cs.ink70, boxShadow: i === step ? `inset 0 -3px 0 ${cs.ink}` : 'none' }}>{x.name}</button>)}</nav>
          : <React.Fragment>{bar}<div style={{ ...text, fontSize: 14, color: cs.ink70, background: cs.paperWarm, borderBottom: `1px solid ${cs.rule}`, padding: '9px 20px', flex: '0 0 auto' }}>Step {step + 1} of {S.STEPS.length}</div></React.Fragment>}
        {body}{footer}
      </div>
    );
    return (
      <window.CoverChrome active="quiz" fill right={<window.CoverSaveCompact params={params} setParams={setParams} saveOnly />}>
        {bar}
        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <nav aria-label="Parts of my numbers" style={{ width: 248, flex: '0 0 auto', borderRight: `1px solid ${cs.rule}`, padding: '28px 0 22px', display: 'flex', flexDirection: 'column', overflowY: 'auto', boxSizing: 'border-box' }}>
            {S.STEPS.map((x, i) => {
              const cur = i === step, toGo = plan.left.filter(e => e.step === i).length, done = !cur && (seen.includes(i) || resultsReady) && !toGo && !S.missing(i, params, open).length;
              return <button key={x.name} type="button" onClick={() => leave(i)} aria-current={cur ? 'step' : undefined} style={{ ...plainBtn, display: 'flex', alignItems: 'center', gap: 12, minHeight: 46, padding: '6px 22px', background: cur ? cs.paperWarm : 'transparent', borderLeft: `3px solid ${cur ? cs.ink : 'transparent'}` }}>
                <span aria-hidden="true" style={{ fontFamily: cs.display, fontSize: 15, width: 16, color: done ? cs.sageInk : cs.ink50 }}>{done ? '\u2713' : i + 1}</span>
                <span style={{ fontFamily: cs.display, fontSize: 17.5, lineHeight: 1.2, color: cur ? cs.ink : cs.ink70 }}>{x.title}</span>{done && <span style={srOnly}>, done</span>}</button>;
            })}
            {onEvery && <div style={{ marginTop: 'auto', padding: '22px 25px 0' }}><button type="button" onClick={() => { if (!refused()) onEvery(step); }} style={linkBtn}>See every setting</button>
              <div style={{ ...soft, fontSize: 13 }}>All of it, in eight chapters. Your answers stay as they are.</div></div>}
            <div style={{ padding: '16px 25px 0', fontFamily: cs.body, fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: cs.ink50, marginTop: onEvery ? 0 : 'auto' }}>V20.14</div>
          </nav>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>{body}{footer}</div>
        </div>
      </window.CoverChrome>
    );
  }
  const holdStyle = (compact) => ({ background: cs.paperWarm, borderTop: `4px solid ${cs.clay}`, padding: compact ? '12px 20px 14px' : '14px clamp(24px, 5vw, 56px) 16px', maxHeight: '55vh', overflowY: 'auto', outline: 'none' });
  const holdBtn = { ...plainBtn, flex: '1 1 auto', maxWidth: 320, minHeight: 48, padding: '8px 14px', border: `1px solid ${cs.ink}`, background: cs.paper, textAlign: 'center', fontSize: 15, fontWeight: 600, lineHeight: 1.25 };
  const srOnly = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

  // Which view of My numbers is up: the short path or the eight chapters. A new plan opens short; a plan from before V20.7, or a file
  // from an older version, opens on the chapters it was entered in. A note on Results that sends someone to a box only one of them
  // has opens that one, for this visit.
  function useNumbersView(params) {
    const plan = useContext(window.CvPlan);
    const [view, setView] = useState(() => {
      let key = null, was = null; try { key = sessionStorage.getItem('compassFocusBox'); was = sessionStorage.getItem('compassChapter'); } catch (e) {}
      if (plan.view !== 'short' || !key) return plan.view;
      const at = S.stepFor(key, params); if (at === null) return 'all';
      try { sessionStorage.setItem(STEP_KEY, String(at)); if (was === null) sessionStorage.removeItem('compassChapter'); } catch (e) {}
      return 'short';
    });
    // A file loaded here can change the view. (A visit opened for one box keeps its own.)
    const had = useRef(plan.view); useEffect(() => { if (had.current !== plan.view) { had.current = plan.view; setView(plan.view); } }, [plan.view]);
    const swap = (to, from) => {
      if (NE.takeRejection()) return;                               // a number that wasn't kept is read first, as at every other way out
      try { if (to === 'all') sessionStorage.setItem('compassChapter', String(S.CHAPTER_OF[from] || 0)); else sessionStorage.setItem(STEP_KEY, String(S.STEP_OF[from] || 0)); } catch (e) {}
      plan.setView(to); setView(to);
    };
    return [view, swap];
  }
  // The laptop's My numbers.
  function CoverNumbers(props) {
    const [view, swap] = useNumbersView(props.params);
    return view === 'short' ? <ShortNumbers {...props} onEvery={(i) => swap('all', i)} /> : <window.CoverInputs {...props} onShort={(i) => swap('short', i)} />;
  }

  // ---- after the score ----------------------------------------------------------------------
  const Points = ({ m }) => (
    <span style={{ flex: '0 0 auto', textAlign: 'right', fontFamily: cs.body, fontSize: 13, color: m === 0 || m == null ? cs.ink70 : m > 0 ? cs.sageInk : cs.clay, minWidth: 52 }}>
      {m == null ? '\u2026' : m === false ? <span>Couldn&rsquo;t<br />work it out</span> : m === 0 ? <span>under<br />1 point</span> : <React.Fragment><strong style={{ display: 'block', fontFamily: cs.display, fontWeight: 400, fontSize: 27, lineHeight: 1 }}>{m > 0 ? '+' : '\u2212'}{Math.abs(m)}</strong>{Math.abs(m) === 1 ? 'point' : 'points'}</React.Fragment>}</span>
  );
  const spoken = (m) => m == null ? '' : m === false ? 'its points couldn\u2019t be worked out' : m === 0 ? 'moves your score less than 1 point' : 'could ' + (m > 0 ? 'add ' : 'take off ') + 'about ' + many(Math.abs(m), 'point');
  const signed = (m) => m === false ? 'couldn\u2019t work it out' : m === 0 ? 'under 1 point' : (m > 0 ? '+' : '\u2212') + many(Math.abs(m), 'point');
  const rowBtn = { ...plainBtn, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, width: '100%', minHeight: 62, padding: '10px 0', borderBottom: `1px solid ${cs.rule}` };
  const Head = ({ children }) => <h2 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 25, lineHeight: 1.15, margin: '0 0 8px' }}>{children}</h2>;

  // Every score this part of the page needs, asked for in the background and redrawn as they land, never under a finger.
  // A score is null while it's being worked out and false if it can't be.
  // V20.11: pair = the plans at the front of the list that need the score for one of a couple alone as well, right after their own.
  function useScores(plans, first, pair) {
    const who = useRef({}).current, key = (pair || 0) + ':' + plans.length + ':' + plans.map(p => JSON.stringify(p)).join('|');
    usePoolTick(true);
    // After the first paint, so the score itself is on screen before this starts.
    useEffect(() => { const t = setTimeout(() => { const all = []; plans.forEach((p, n) => { all.push([p]); if (n < pair) all.push([p, 'left']); }); (first ? all.reverse() : all).forEach(x => Pool.want(x[0], who, first, x[1])); }, first ? 0 : 30); return () => { clearTimeout(t); Pool.drop(who); }; }, [key]);
    return (p) => { const r = Pool.peek(p); return !r ? null : r.failed ? false : r.score; };
  }
  // Draws the caller again when a score lands, but never under a finger. V20.10: two-scores.jsx uses it too.
  function usePoolTick(on) {
    const [, draw] = useState(0);
    useEffect(() => {
      if (!on) return undefined;
      let down = false, timer = 0, off = false;
      const tick = () => { if (timer || off) return; timer = setTimeout(function again() { if (down) { timer = setTimeout(again, 150); return; } timer = 0; if (!off) draw(n => n + 1); }, 60); };
      const press = () => { down = true; }, lift = () => { setTimeout(() => { down = false; }, 350); };
      const stop = Pool.on(tick); window.addEventListener('pointerdown', press, true); ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, lift, true));
      return () => { off = true; stop(); clearTimeout(timer); window.removeEventListener('pointerdown', press, true); ['pointerup', 'pointercancel'].forEach(t => window.removeEventListener(t, lift, true)); };
    }, [on]);
  }
  window.cvUsePoolTick = usePoolTick;

  // two = both scores of a couple (two-scores.js), or null.
  // onHold = on a phone, a suggestion is being tried: a detail goes straight into the plan, so opening one asks to settle that first (V20.12).
  function ShortResults({ params, setParams, results, compact, goQuiz, two, onHold }) {
    const plan = useContext(window.CvPlan), [open, setOpen] = useState(null), back = useRef(null), root = useRef(null);
    const sample = plan.isSample, base = results.successRate, p = useMemo(() => S.norm(params), [params]);
    const list = useMemo(() => {
      if (sample) return { more: [], asm: [], plans: [] };
      const more = S.left(p).map(id => ({ id, plan: S.withExample(id, p) })), asm = S.filled(p).map(id => ({ id, fx: S.examples(id, p) }));
      return { more, asm, plans: more.map(x => x.plan).concat(...asm.map(x => x.fx.map(y => y.plan).filter(Boolean))) };
    }, [p, sample]);
    // V20.11: a couple's details are worked out, shown and ordered by both scores. `one` = the page for one person, and for a couple whose
    // second score can't be worked out: the first score only, as before.
    const T = window.TwoScores, one = !two || two.second === false || !T.details;
    const score = useScores(list.plans, false, one ? 0 : list.more.length), both = one ? null : T.details(two, list.more, Pool.peek);
    // Closing a detail puts the reader back where they were, or on what changed.
    const close = (saved) => { setOpen(null); then.current = saved ? 'did' : 'row'; }, then = useRef(null);
    useEffect(() => {
      if (open || !then.current) return; const what = then.current; then.current = null;
      if (what === 'row') { const b = root.current && root.current.querySelector(`[data-item="${back.current}"]`); if (b) b.focus({ preventScroll: true }); return; }
      const did = document.querySelector('[data-did]') || document.querySelector('[data-score]'); if (did) { (document.querySelector('[data-score]') || did).scrollIntoView({ block: 'start' }); window.cvFocus(did); }
    });
    if (sample) return null;
    const go = (id) => { back.current = id; setOpen(id); }, show = (id) => { if (onHold) onHold(() => go(id), id); else go(id); };
    const move = (q) => { if (!q) return 0; const s = score(q); return s == null || s === false ? s : s - base; };
    const more = list.more.map(x => ({ id: x.id, say: S.ITEMS[x.id].say(x.plan, p), m: one ? move(x.plan) : null })), ready = one ? more.filter(x => x.m !== null).length : both.done;
    const pairRow = (x) => { const q = more.find(m => m.id === x.id); return <button key={x.id} type="button" data-item={x.id} onClick={() => show(x.id)} aria-label={`${S.title(x.id, p)}. ${q.say}: ${x.failed ? spoken(false) : T.moved(x)}`} style={{ ...rowBtn, display: 'block' }}>
      <span style={{ display: 'block', fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{S.title(x.id, p)}</span><span style={{ ...soft, display: 'block' }}>{q.say}</span>
      {x.failed ? <span style={{ ...soft, display: 'block' }}>We couldn&rsquo;t work this one out here.</span> : <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 18px', marginTop: 5 }}>{[{ who: '', d: x.d1 }].concat(x.alone).map(a => <span key={a.who} style={{ ...soft, whiteSpace: 'nowrap' }}>{a.who ? T.label(a).replace('Your partner', 'Partner') : 'Together'} <strong style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 22, marginLeft: 3, color: a.d > 0 ? cs.sageInk : a.d < 0 ? cs.clay : cs.ink70 }}>{a.d > 0 ? '+' + a.d : a.d < 0 ? '\u2212' + -a.d : 'same'}</strong></span>)}</span>}</button>; };
    const row = (x) => <button key={x.id} type="button" data-item={x.id} onClick={() => show(x.id)} aria-label={`${S.title(x.id, p)}. ${x.say}: ${spoken(x.m)}`} style={rowBtn}><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{S.title(x.id, p)}</span><span style={{ ...soft, display: 'block' }}>{x.say}</span></span><Points m={x.m} /></button>;
    let details;
    if (!more.length) details = <p style={soft}>You&rsquo;ve added every detail Compass has.</p>;
    else if (ready < more.length) details = <div role="status" style={{ ...soft, padding: '14px 0' }}>Working out what each detail would do to {one ? 'your score' + (two ? ' together' : '') : 'both scores'}: {ready} of {more.length}<div style={{ height: 4, background: 'rgba(26,24,21,0.12)', marginTop: 10 }}><div style={{ height: 4, width: ready / more.length * 100 + '%', background: cs.sage }} /></div></div>;
    else if (!one) {
      const big = both.rows.filter(x => x.most >= 3 || x.failed), tiny = both.rows.filter(x => x.most < 3 && !x.failed);
      details = <React.Fragment>
        {base >= 97 && two.second.score >= 97 && <p style={{ ...soft, borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12 }}>Both scores are near the top already, so most details can only lower them or leave them alone.</p>}
        {big.length ? <div style={{ borderTop: `1px solid ${cs.ink}`, marginTop: 14 }}>{big.map(pairRow)}</div> : <p style={{ ...soft, color: cs.ink }}><strong>None of these would move either score by 3 points or more.</strong> You can skip them all.</p>}
        {tiny.length > 0 && <Fold title={many(tiny.length, big.length ? 'more detail' : 'detail') + ' you can skip'}><div style={soft}>Each one moves both scores by 2 points or less as your plan stands now.</div>{tiny.map(pairRow)}</Fold>}</React.Fragment>;
    } else {
      const all = S.rank(more), big = all.filter(x => Math.abs(x.m) >= 3), tiny = all.filter(x => Math.abs(x.m) < 3);
      details = <React.Fragment>
        {base >= 97 && (!two || (two.second && two.second.score >= 97)) && <p style={{ ...soft, borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12 }}>Your score is near the top already, so most details can only lower it or leave it alone.</p>}
        {big.length ? <div style={{ borderTop: `1px solid ${cs.ink}`, marginTop: 14 }}>{big.map(row)}</div> : <p style={{ ...soft, color: cs.ink }}><strong>None of these would move your score{two ? ' together' : ''} by 3 points or more.</strong> {two ? 'Some could matter more for one of you alone.' : 'You can skip them all.'}</p>}
        {tiny.length > 0 && <Fold title={many(tiny.length, big.length ? 'more detail' : 'detail') + (two ? ' with little effect together' : ' you can skip')}><div style={soft}>{two ? 'Each one moves your score together by 2 points or less as your plan stands now. Some could matter more for one of you alone.' : 'Each one moves your score by 2 points or less as your plan stands now.'}</div>{tiny.map(row)}</Fold>}</React.Fragment>;
    }
    const on = S.added(p);
    const asm = list.asm.map(x => { const fx = x.fx.map(y => ({ words: y.words, m: move(y.plan) })); return { id: x.id, fx, wait: fx.some(y => y.m === null), top: fx.length ? Math.max(...fx.map(y => Math.abs(y.m || 0))) : 0 }; }), wait = asm.some(x => x.wait);
    const sorted = wait ? asm : asm.slice().sort((a, b) => b.top - a.top), big = wait ? sorted.slice(0, 4) : sorted.filter(x => x.top >= 3).slice(0, 4), rest = sorted.filter(x => !big.includes(x));
    const asmRow = (x) => <button key={x.id} type="button" data-item={x.id} onClick={() => show(x.id)} style={rowBtn}><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 15.5, lineHeight: 1.3 }}>{S.title(x.id, p)}</span>
      {x.fx.length > 0 && <span style={{ ...soft, fontSize: 13.5, display: 'block' }}>{wait ? '\u2026' : x.top === 0 ? (two ? 'Under 1 point together' : 'Barely matters') : x.fx.map((y, n) => <span key={n} style={{ display: 'block' }}>{y.words}: {signed(y.m)}</span>)}{!wait && x.id === 'infl' && x.fx[0].m > 0 && <span style={{ display: 'block' }}>Social Security rises with prices, and health costs have a rate of their own.</span>}</span>}</span>
      <span style={{ flex: '0 1 auto', textAlign: 'right', fontSize: 15, fontWeight: 600, maxWidth: '48%' }}>{S.ITEMS[x.id].val(p)}{plan.short && S.isOwn(x.id, p) && <span style={{ ...soft, fontSize: 12.5, fontWeight: 400, display: 'block' }}>Changed by you</span>}</span></button>;
    const box = { marginBottom: compact ? 30 : 0, minWidth: 0 };
    const every = () => { try { sessionStorage.setItem('compassChapter', '7'); } catch (e) {} plan.setView('all'); if (goQuiz) goQuiz(); else if (window._coverNav) window._coverNav('quiz'); };
    return (
      <div ref={root} data-short="" style={compact ? { borderBottom: `1px solid ${cs.rule}`, marginBottom: 24 } : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 56, alignItems: 'start', paddingBottom: 56, borderBottom: `1px solid ${cs.rule}`, marginBottom: 56 }}>
        <div>
          <section style={box}><Head>Want to sharpen your score?</Head>
            <p style={{ ...soft, fontSize: 15, margin: 0 }}>{results.verdict === 'red' ? 'These are extras, and all optional. With a score this low, start with the main answers: when you stop, what you spend and when Social Security starts.' : two && !(two.second && two.second.verdict === 'green') ? 'These details are optional. The changes above come first.' : 'You can stop here. These details are optional' + (one ? ', with the biggest first.' : '.')} {one ? <>Each line shows what its example would do to {two ? 'your score together' : <em>your</em>}{two ? '' : ' score'}, up or down.</> : 'Each line shows how many points its example would add to both scores, or take off. The one that moves your lower score the most comes first.' + (both.rows && both.rows.some(x => x.alone.length > 1) ? ' A third number means the lower score would switch to that person.' : '')}</p>
            {results.verdict === 'red' && document.querySelector && <button type="button" onClick={() => { const m = document.querySelector('[data-moves]'); if (m) { m.scrollIntoView({ block: 'start' }); window.cvFocus(m); } }} style={linkBtn}>See which main answers move it most</button>}
            {details}</section>
          {on.length > 0 && <section style={{ ...box, marginTop: 30 }}><Head>Details you&rsquo;ve added</Head><div style={{ borderTop: `1px solid ${cs.ink}`, marginTop: 12 }}>{on.map(id => <button key={id} type="button" data-item={id} onClick={() => show(id)} style={rowBtn}><span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{S.title(id, p)}</span><span style={{ fontSize: 15, textAlign: 'right', maxWidth: '50%' }}>{S.ITEMS[id].val(p)}</span></button>)}</div></section>}
        </div>
        <section style={box}><Head>{plan.short ? 'What we filled in for you' : 'What your plan assumes'}</Head>
          <p style={{ ...soft, fontSize: 15, margin: 0 }}>{plan.short ? 'We didn\u2019t ask about these, so Compass used its usual numbers.' : 'These are Compass\u2019s usual numbers unless you changed them.'} Tap any of them to change it.{one ? '' : ' The points here are for your score together, and some can move the score for one of you alone much more. Tap one and change it to see both.'}</p>
          {['ssBenefit', 'spouseSS'].filter(k => isEst(plan, p, k) && (k === 'ssBenefit' || p.hasPartner)).map(k => <p key={k} data-est={k} style={{ ...soft, margin: '8px 0 0', borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12 }}>{k === 'ssBenefit' ? 'Your' : 'Your partner\u2019s'} Social Security, {money(p[k])} a year, is our rough estimate. <button type="button" onClick={() => { window.cvAimAtExample([{ chapter: 4, key: k }]); if (goQuiz) goQuiz(); else if (window._coverNav) window._coverNav('quiz'); }} style={{ ...linkBtn, display: 'block' }}>Type the real one</button></p>)}
          <p style={{ ...soft, margin: '8px 0 0' }}>One thing isn&rsquo;t counted at all: a nursing home or other long-term care. It can cost a lot, so keep it in mind when you read your score.</p>
          {big.length ? <React.Fragment><h3 style={{ ...text, fontSize: 14, fontWeight: 600, margin: '18px 0 0' }}>{one ? 'The ones that matter most' : 'Biggest effect together'}</h3><div style={{ borderTop: `1px solid ${cs.ink}`, marginTop: 8 }}>{big.map(asmRow)}</div></React.Fragment> : <p style={{ ...soft, color: cs.ink }}><strong>None of them changes your score{one ? '' : ' together'} by 3 points or more.</strong></p>}
          <Fold title={big.length ? rest.length + ' more, with less effect' + (one ? '' : ' together') : 'See them all'}>{rest.map(asmRow)}
</Fold>
          <p style={{ ...soft, margin: '10px 0 0' }}>Part-time work, a one-time sum and the other extras count only once you add them.</p>
          <button type="button" onClick={every} style={linkBtn}>See every setting</button></section>
        {open && <Detail key={open} id={open} params={p} setParams={setParams} base={base} onClose={close} compact={compact} two={two} />}
      </div>
    );
  }

  // V20.13: one person's suggestions, all at once. "You need several changes" was as far as the page went, with the answer only on a laptop.
  // The plan is the one the phone's own try page would build, so the two can't differ. A couple's list has its own (two-scores.jsx).
  function AllTogether({ params, cards, base, compact }) {
    const X = window.PhoneTry, shell = useContext(window.CvPlan), n = cards.length, on = !!(X && X.planOf && n > 1);
    const plan = useMemo(() => (on ? X.planOf(params, cards.reduce((d, m) => X.add(d, m, params), {}), shell) : null), [params, on, cards.map(m => m.id).join()]);
    const score = useScores(plan ? [plan] : [], true, 0); if (!plan) return null;
    const s = score(plan), both = n === 2 ? 'Both' : 'All three';
    return (
      <div data-together="" role="status" style={{ ...text, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderTop: `2px solid ${cs.ink}`, padding: compact ? '12px 2px 0' : '14px 20px 0 2px' }}>
        <div><div style={{ fontFamily: cs.display, fontSize: 20, lineHeight: 1.2 }}>{both} together</div>
          <div style={{ ...soft, marginTop: 2 }}>{s === null ? 'Working it out\u2026' : s === false ? 'We couldn\u2019t work this one out here.' : base >= 90 ? 'Your plan is on track without them.' : s >= 90 ? 'That gets you past 90%, which is On Track.' : 'Even together they don\u2019t reach 90%, so you\u2019d need bigger steps too.'}</div></div>
        {typeof s === 'number' && <div style={{ flex: '0 0 auto', whiteSpace: 'nowrap' }}><span style={{ fontFamily: cs.display, fontSize: 32, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{s}%</span>{s !== base && <span style={{ fontSize: 15, fontWeight: 600, marginLeft: 6, color: s > base ? cs.sageInk : cs.clay }}>{s > base ? '+' + (s - base) : '\u2212' + (base - s)}</span>}</div>}
      </div>
    );
  }

  // V20.11: a couple's two scores on a detail's page, today and with the detail. Someone whose score this makes the lower one gets a line too.
  function PairScores({ two, base, now, left, same, head, plan, next }) {
    const T = window.TwoScores, lost = !!(left && left.failed), list = left && !lost ? T.sides(two, left) : [], short = (x) => T.label(x).replace('Your partner', 'Partner');
    // is: a score, false = couldn't be worked out, undefined = on its way, null = that death isn't tested in this version of the plan. was can be null too.
    const rows = [{ name: 'Together', was: base, is: same ? base : now === null ? undefined : now }].concat(list.length ? list.map(x => ({ who: x.who, name: short(x), was: x.was && x.was.score, is: x.is && x.is.score })) : [{ name: short(two.second), was: two.second.score, is: same ? two.second.score : lost ? false : undefined }]);
    const ready = rows.every(r => r.is !== undefined), why = (r, q) => T.untested ? 'Not tested. ' + T.untested(q, r.who) : 'Not tested, because the plan ends too soon';
    const num = { fontFamily: cs.display, fontSize: 36, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }, note = { ...text, fontSize: 14, lineHeight: 1.35, minHeight: 40 }, cell = { padding: '9px 14px' }, warm = { ...cell, borderLeft: `1px solid ${cs.ink}`, background: cs.paperWarm };
    const tell = (r) => r.name + ': ' + (r.is === false ? 'couldn\u2019t be worked out' : r.is === null ? 'not tested any more' : r.was === null ? r.is + '%, not tested before' : r.was === r.is ? 'still ' + r.was + '%' : r.was + '% to ' + r.is + '%');
    return (
      <div style={{ marginBottom: 26 }}><div role="status" style={srOnly}>{same ? '' : ready ? rows.map(tell).join('. ') + '.' : 'Working out both scores.'}</div>
        <div data-pair="" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', border: `1px solid ${cs.ink}` }}>
          <div style={{ ...cell, ...soft, fontSize: 13.5, paddingBottom: 0 }}>Your scores now</div><div style={{ ...warm, ...soft, fontSize: 13.5, paddingBottom: 0 }}>{head}</div>
          {rows.map(r => { const d = typeof r.is === 'number' && r.was !== null ? r.is - r.was : null; return <React.Fragment key={r.name}>
            <div style={cell}><div style={{ ...text, fontSize: 14, fontWeight: 600, minHeight: 21 }}>{r.name}</div>{r.was === null ? <div style={note}>{why(r, plan)}</div> : <div style={num}>{r.was}%</div>}</div>
            <div style={warm}><div style={{ ...text, fontSize: 14, fontWeight: 600, color: d > 0 ? cs.sageInk : d < 0 ? cs.clay : cs.ink70, minHeight: 21 }}>{d ? (d > 0 ? 'Up ' : 'Down ') + many(Math.abs(d), 'point') : !same && d === 0 ? 'No real change' : ''}</div>
              {r.is === undefined ? <div style={{ ...note, display: 'flex', alignItems: 'center' }}>Working it out&hellip;</div> : typeof r.is !== 'number' ? <div style={note}>{r.is === null ? why(r, next) : 'We couldn\u2019t work this one out here.'}</div> : <div style={num}>{r.is}%</div>}</div></React.Fragment>; })}
        </div></div>
    );
  }

  // One detail or one filled-in number, on its own page, with the score it would give before anything changes.
  function Detail({ id, params: p, setParams, base, onClose, compact, two }) {
    const plan = useContext(window.CvPlan), it = S.ITEMS[id], has = it.grp === 'more' && S.isOn(id, p), asm = it.grp === 'assume' , own = asm && S.isOwn(id, p), root = useRef(null);
    // c = only what this page has changed, laid over the plan as it is now. from = what "no change" means here.
    const [first] = useState(() => S.opening(id, p)), [c, setC] = useState(first), [mine, setMine] = useState([]), [busy, setBusy] = useState(false);
    const d = { ...p, ...c }, t = S.trying(id, p, c), from = has || asm ? S.trying(id, p, first) : p, same = S.same(t, from) || (it.grp === 'more' && !has && !S.isOn(id, t)), pair = two && two.second && window.TwoScores.sides ? window.TwoScores : null, live = useScores(same ? [] : [t], true, pair ? 1 : 0);
    const got = same ? base : live(t), now = got === false ? null : got, diff = now == null ? null : now - base, shut = useRef(onClose); shut.current = onClose;
    const fx = asm && same ? S.examples(id, p).filter(x => x.plan).map(x => ({ words: x.words, r: Pool.peek(x.plan) })).filter(x => x.r && !x.r.failed) : [];
    useEffect(() => { const h = root.current && root.current.querySelector('h1'); window.cvFocus(h);
      const esc = (e) => { if (e.key === 'Escape' && e.target.tagName !== 'INPUT') shut.current(); };         // on the page: after Enter in a box nothing here has the cursor
      document.addEventListener('keydown', esc); return () => { document.removeEventListener('keydown', esc); NE.clearRejection(); }; }, []);
    const set = (k, v) => { setMine(m => (m.includes(k) ? m : [...m, k])); setC(x => S.change(id, p, x, k, v)); };
    const keys = (e) => {
      if (e.key !== 'Tab') return;
      const all = [...root.current.querySelectorAll('button:not([disabled]),input')], a = all[0], z = all[all.length - 1];
      if (e.shiftKey ? document.activeElement === a || !root.current.contains(document.activeElement) || document.activeElement.tagName === 'H1' : document.activeElement === z) { e.preventDefault(); (e.shiftKey ? z : a).focus(); }
    };
    // Working out the whole Results page again takes a moment on a phone, so the button says so before it starts.
    const use = (patch, say) => { if (NE.takeRejection()) return; setBusy(true); setTimeout(() => { window.CompassIO._did = { before: p, marks: plan.marks, after: null, say, score: base, second: two && two.second, cases: two && two.cases }; setParams(q => ({ ...q, ...patch })); onClose(true); }, 40); };
    const name = '\u201c' + S.title(id, p) + '\u201d', col = (m) => (m > 0 ? cs.sageInk : cs.clay);
    return (
      <div onClick={(e) => { if (e.target === e.currentTarget && !compact) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 60, background: compact ? cs.paper : 'rgba(26,24,21,0.45)', display: 'flex', justifyContent: 'center', alignItems: compact ? 'stretch' : 'flex-start', padding: compact ? 0 : '5vh 24px' }}>
        <div ref={root} role="dialog" aria-modal="true" aria-label={S.title(id, p)} onKeyDown={keys} style={{ background: cs.paper, width: '100%', maxWidth: compact ? 'none' : 560, maxHeight: compact ? 'none' : '90vh', overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: compact ? '10px 20px 32px' : '14px 36px 34px', boxSizing: 'border-box', border: compact ? 'none' : `1px solid ${cs.ink}` }}>
          <button type="button" onClick={() => onClose()} style={linkBtn}>&larr; Back to my results</button>
          <h1 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 30, lineHeight: 1.1, margin: '10px 0 8px' }}>{S.title(id, p)}</h1>
          <p style={{ ...soft, fontSize: 15.5, margin: '0 0 20px' }}>{S.why(id, p)}</p>
          {pair ? <PairScores plan={p} next={t} two={two} base={base} now={got} left={same ? null : Pool.peek(t, 'left')} same={same} head={same ? (has || asm ? 'No change yet' : 'With this') : has || asm ? 'With this change' : 'With this added'} />
          : <div aria-live="polite" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: `1px solid ${cs.ink}`, marginBottom: 26 }}>
            <div style={{ padding: '12px 14px' }}><div style={{ ...soft, fontSize: 13.5 }}>{two ? 'Your score together now' : 'Your score now'}</div><div style={{ fontFamily: cs.display, fontSize: 44, lineHeight: 1.1 }}>{base}%</div></div>
            <div style={{ padding: '12px 14px', borderLeft: `1px solid ${cs.ink}`, background: cs.paperWarm }}><div style={{ ...soft, fontSize: 13.5 }}>{same ? (has || asm ? 'No change yet' : 'With this') : has || asm ? 'With this change' : 'With this added'}</div>
              {now == null ? <div style={{ ...text, fontSize: 15, minHeight: 48, display: 'flex', alignItems: 'center' }}>{got === false ? 'We couldn\u2019t work this one out here.' : <span>Working it out&hellip;</span>}</div> : <div style={{ fontFamily: cs.display, fontSize: 44, lineHeight: 1.1 }}>{now}%</div>}
              {diff ? <div style={{ ...text, fontSize: 14, fontWeight: 600, color: col(diff) }}>{diff > 0 ? 'Up' : 'Down'} {many(Math.abs(diff), 'point')}</div> : !same && diff === 0 ? <div style={{ ...soft }}>No real change</div> : null}</div>
          </div>}
          {pair && ['pensionLeft', 'spousePensionLeft'].some(k => typeof p[k] === 'number' && t[k] === null && window.MockEngine.goesOn(t, k === 'pensionLeft' ? 'user' : 'spouse')) && <p style={{ ...soft, borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12, margin: '-6px 0 24px' }}>You told us how much goes on to the one left. This changes the income that answer was about, so we&rsquo;d count half until you answer again.</p>}
          {fx.length > 0 && <p style={{ ...soft, borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12, margin: '-6px 0 24px' }}>{fx.map((x, n) => <span key={n} style={{ display: 'block' }}>{x.words}, your score{two ? ' together' : ''} would be {x.r.score}%.</span>)}</p>}
          {it.fields(d, p).filter(Boolean).map(f => f.t === 'pick' ? <PickBox key={f.k} f={f} value={f.now !== undefined ? f.now : d[f.k]} onChange={v => set(f.k, v)} />
            : <NumBox key={f.k} f={f} value={d[f.k]} onChange={v => set(f.k, v)} mark={!has && !asm && !mine.includes(f.k) && !(f.f === 'usd' && d[f.k] === 0)} onSame={!has && !asm && !mine.includes(f.k) ? () => set(f.k, d[f.k]) : undefined} />)}
          <div style={{ display: 'grid', gap: 10, marginTop: 4 }}>
            {!(has && !it.fields(d, p).length) && <button type="button" aria-disabled={same || busy} onClick={() => { if (!same && !busy) use(S.patchOf(from, t), (has || asm ? 'You changed ' : 'You added ') + name + '.'); }} style={{ ...bigBtn(true), opacity: same ? 0.4 : 1, cursor: same ? 'default' : 'pointer' }}>{busy ? 'Updating your score\u2026' : asm ? 'Use this' : has ? 'Save this change' : 'Add this to my plan'}</button>}
            {has ? <button type="button" disabled={busy} onClick={() => use(it.off, 'You took out ' + name + '.')} style={bigBtn(false)}>Take it out of my plan</button>
              : own ? <button type="button" disabled={busy} onClick={() => use(S.resetPatch(id, p), 'You put ' + name + ' back.')} style={bigBtn(false)}>Go back to Compass&rsquo;s usual number</button>
              : <button type="button" onClick={() => onClose()} style={bigBtn(false)}>{asm ? 'Keep it as it was' : 'Leave it out'}</button>}
          </div>
        </div>
      </div>
    );
  }

  // Under the score: what the last change did to it, with a way back. Kept in memory only, and only while it is still true.
  function DidNote({ params, setParams, results, compact, two }) {
    const plan = useContext(window.CvPlan), io = window.CompassIO, json = JSON.stringify(params), sample = plan.isSample;
    if (io._did && io._did.after === null && JSON.stringify(io._did.before) !== json) io._did.after = json;                         // the change has landed
    if (!sample && io._seen && io._seen.json !== json && !(io._did && io._did.after === json)) io._did = { before: io._seen.params, marks: io._seen.marks, after: json, say: 'You changed your numbers.', score: io._seen.score, second: io._seen.second, cases: io._seen.cases };
    if (!sample) io._seen = { json, params, marks: plan.marks, score: results.successRate, second: two && two.second, cases: two && two.cases };
    if (io._did && io._did.after === json && !io._did.landed) io._did.landed = plan.marks || [];      // what was answered by the time this was in the plan
    const did = !sample && io._did && io._did.after === json ? io._did : null; if (!did) return null;
    const a = did.score, b = results.successRate, yours = window.cvPair && window.cvPair(params) && window.cvPair(io._did.before) ? 'Your score together' : 'Your score', was = did.second, is = two && two.second;      // V20.10: and the second score, once it's known
    const T = window.TwoScores, said = did.say === 'You changed your numbers.' && T && T.said && T.said(did.before, params) || did.say;      // V20.11: an answer about what goes on is said in its own words
    return (
      <div data-did="" role="status" style={{ ...text, fontSize: compact ? 14.5 : 15, lineHeight: 1.5, background: cs.paperWarm, border: `1px solid ${cs.rule}`, padding: '10px 14px 4px', margin: compact ? '0 0 16px' : two ? '18px auto 14px' : '18px auto 0', maxWidth: compact ? 'none' : 460, textAlign: 'center' }}>
        {said} {a === b ? yours + ' is still ' + b + '%.' : <React.Fragment>{yours} went from {a}% to <strong>{b}%</strong>.</React.Fragment>}
        {was && is ? window.TwoScores.since ? ' ' + window.TwoScores.since(was, is, did.cases, two.cases) : '' : was && !two && T && T.ended && T.applies(did.before) && params.hasPartner && !T.applies(params) ? ' ' + T.ended(did.cases, []) : ''}
        <div><button type="button" onClick={() => {
          io._did = { before: params, marks: plan.marks, after: JSON.stringify(did.before), say: did.back ? 'It\u2019s back in.' : 'That\u2019s undone.', score: b, second: is, cases: two && two.cases, back: !did.back }; io._seen = null;
          // Whatever was answered since stays answered.
          io._restore = { marks: did.marks && plan.marks ? did.marks.concat(plan.marks.filter(k => !did.landed.includes(k) && !did.marks.includes(k))) : did.marks }; window.cvFocus(document.querySelector('[data-score]')); setParams(did.before); }} style={linkBtn}>{did.back ? 'Put it back' : 'Undo'}</button></div>
      </div>
    );
  }

  if (S.LEFT) window.PensionLeft = PensionLeft;             // an older short-start.js beside this file has no words for it: then nobody is asked
  Object.assign(window, { AllTogether, ShortNumbers, CoverNumbers, useNumbersView, ShortResults, ShortDidNote: DidNote });
})();
