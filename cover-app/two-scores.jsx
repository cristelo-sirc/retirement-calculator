// two-scores.jsx — V20.10: the second score on Results and Try Changes, and the changes that help, with what each does to both scores.
// One set of pieces for both layouts. Rules and words are in two-scores.js; nothing here is shown for one person.
(function () {
  const { useState, useEffect, useMemo, useRef } = React;
  const T = window.TwoScores, Pool = window.ScorePool, cs = window.cvStyles;
  // A browser can hold one old file for a moment during a release, and a download can fail. Then nothing here is defined, and both
  // layouts show one score and the list from before, as they do for one person.
  if (!T || !T.askAbout || !Pool || !Pool.kinds || !window.cvUsePoolTick || !window.MockEngine || !window.MockEngine.survivorAsync || !window.MockEngine.goesOn) return;
  const soft = { fontFamily: cs.body, fontSize: 14, lineHeight: 1.5, color: cs.ink70, textWrap: 'pretty' };
  const linkBtn = { background: 'none', border: 'none', padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: cs.body, fontSize: 14.5, fontWeight: 600, color: cs.ink, textDecoration: 'underline', textUnderlineOffset: 3, textAlign: 'left' };
  // The verdict colors, dark enough to read as words this size (the big one keeps Compass's own).
  const INK = { green: '#45644a', yellow: '#85591a', orange: '#96481f', red: '#93402f' };
  const up = INK.green, down = INK.red;
  const srOnly = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };
  const Head = ({ children }) => <h2 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 25, lineHeight: 1.15, margin: '0 0 6px' }}>{children}</h2>;

  // Both scores for a plan, filling in as they're worked out in the background. first = the plan's own score, already on screen
  // ({ score, exact, verdict, word }), or null to work that out here as well. Returns null for one person.
  function useTwoScores(params, first, opts) {
    opts = opts || {};
    const plan = useMemo(() => T.normOf(params), [params]), key = useMemo(() => JSON.stringify(plan), [plan]), who = useRef({}).current, on = T.applies(plan);
    window.cvUsePoolTick(on);
    const base = first || (on ? Pool.peek(plan) : null), r = on ? T.read(plan, base && !base.failed ? base : null, Pool.peek, opts) : null;
    const want = r ? (base ? r.want : [{ plan, kind: 'both' }].concat(r.want)) : [];
    // Asked for ahead of the details further down the page, and let go of when the plan changes.
    useEffect(() => { want.slice().reverse().forEach(w => Pool.want(w.plan, who, true, w.kind)); });
    useEffect(() => () => Pool.drop(who), [key]);
    return r;
  }
  const firstOf = (results) => ({ score: results.successRate, exact: results.successExact, verdict: results.verdict, word: results.verdictWord });

  // Right under the big score: whose score it is, when, its own verdict in its own color. c = null while it's being worked out, false if it can't be.
  function SecondScore({ c, compact, note }) {
    return (
      <div data-second="" role="group" aria-label={c ? T.spoken(c) : undefined} style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', alignItems: 'center', gap: 14, textAlign: 'left',
        border: `1px solid ${cs.ink}`, borderLeft: `6px solid ${c ? INK[c.verdict] : cs.ink20}`, background: cs.paperWarm, padding: compact ? '9px 14px 10px 12px' : '14px 20px 15px 18px', margin: compact ? '12px 0 10px' : '18px auto 12px', maxWidth: compact ? 'none' : 440, boxSizing: 'border-box' }}>
        <span role="status" style={srOnly}>{c ? T.spoken(c) : c === false ? 'The second score couldn\u2019t be worked out.' : 'Working out the second score.'}</span>
        <div>
          <div style={{ fontFamily: cs.body, fontSize: compact ? 15.5 : 17, fontWeight: 600, lineHeight: 1.25 }}>{T.label(c)}</div>
          <div style={{ ...soft, fontSize: compact ? 13.5 : 14.5, lineHeight: 1.35 }}>{T.when(c)}</div>
          {c && <div style={{ fontFamily: cs.display, fontSize: compact ? 22 : 27, lineHeight: 1.1, marginTop: 3, color: INK[c.verdict] }}>{c.word}.</div>}
          {note}
        </div>
        {c ? <div data-second-score="" style={{ fontFamily: cs.display, fontSize: compact ? 58 : 78, lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: cs.ink }}>{c.score}<span style={{ fontSize: '0.5em', color: cs.ink70 }}>%</span></div>
          : <div aria-hidden="true" style={{ ...soft, minHeight: compact ? 58 : 78, maxWidth: 120, display: 'flex', alignItems: 'center' }}>{c === false ? 'We couldn\u2019t work it out here.' : 'Working it out\u2026'}</div>}
      </div>
    );
  }
  // The second score, why it differs, and the way to what it counts.
  function SecondBlock({ two, params, compact, goQuiz, did }) {
    const [on, setOpen] = useState(null), open = on === params, c = two.second, back = useRef(null), years = c ? T.years(params, c) : '', asks = c ? T.askAbout(params, c, two.cases) : null;
    return (
      <div style={{ margin: compact ? '0 0 14px' : '0 auto', maxWidth: compact ? 'none' : 440 }}>
        <SecondScore c={c} compact={compact} />
        {did}
        {c && <p style={{ ...soft, margin: 0, textAlign: 'left' }}>{T.why(params, c, two.first, two.cases)}</p>}
        {c && two.half && <p style={{ ...soft, margin: '8px 0 0', textAlign: 'left', borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12 }}>{T.guess(params, c, two.cases)}</p>}
        {asks && window.PensionLeft && <div style={{ textAlign: 'left' }}><button type="button" onClick={() => { window.cvAimAtExample([{ chapter: 4, key: asks.key }]); if (goQuiz) goQuiz(); else window._coverNav('quiz'); }} style={linkBtn}>{asks.text}</button></div>}
        {years && <p style={{ ...soft, margin: '8px 0 0', textAlign: 'left', borderLeft: `3px solid ${cs.clay}`, paddingLeft: 12 }}>{years}</p>}
        {c && <div style={{ textAlign: 'left' }}><button ref={back} type="button" onClick={() => setOpen(params)} style={linkBtn}>What the second score counts</button></div>}
        {open && c && <About two={two} params={params} compact={compact} onClose={() => { setOpen(null); setTimeout(() => { if (back.current) back.current.focus({ preventScroll: true }); }, 0); }} />}
      </div>
    );
  }
  function About({ two, params, compact, onClose }) {
    const root = useRef(null), a = T.about(params, two), shut = useRef(onClose); shut.current = onClose;
    useEffect(() => { window.cvFocus(root.current && root.current.querySelector('h1')); const esc = (e) => { if (e.key === 'Escape') shut.current(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, []);
    const keys = (e) => {
      if (e.key !== 'Tab') return; const all = [...root.current.querySelectorAll('button')], f = all[0], z = all[all.length - 1], at = document.activeElement;
      if (e.shiftKey ? at === f || !all.includes(at) : at === z) { e.preventDefault(); (e.shiftKey ? z : f).focus(); }
    };
    const line = { borderTop: `1px solid ${cs.rule}`, padding: '11px 0' }, h2 = { fontFamily: cs.display, fontWeight: 400, fontSize: 20, lineHeight: 1.2, margin: '24px 0 6px' };
    return (
      <div onClick={(e) => { if (e.target === e.currentTarget && !compact) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 60, background: compact ? cs.paper : 'rgba(26,24,21,0.45)', display: 'flex', justifyContent: 'center', alignItems: compact ? 'stretch' : 'flex-start', padding: compact ? 0 : '5vh 24px', textAlign: 'left' }}>
        <div ref={root} role="dialog" aria-modal="true" aria-label="What the second score counts" onKeyDown={keys} style={{ background: cs.paper, color: cs.ink, width: '100%', maxWidth: compact ? 'none' : 560, maxHeight: compact ? 'none' : '90vh', overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: compact ? '10px 20px 32px' : '14px 36px 34px', boxSizing: 'border-box', border: compact ? 'none' : `1px solid ${cs.ink}` }}>
          <button type="button" onClick={onClose} style={linkBtn}>&larr; Back to my results</button>
          <h1 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 30, lineHeight: 1.1, margin: '10px 0 8px' }}>What the second score counts</h1>
          <p style={{ ...soft, fontSize: 15.5, margin: '0 0 16px' }}>It&rsquo;s the same plan with one difference: one of you dies, and the other has to make the money last. The age is only one we test. It isn&rsquo;t a prediction.</p>
          {a.cases.map((x, n) => <div key={n} style={{ ...line, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, borderBottom: n === a.cases.length - 1 ? `1px solid ${cs.rule}` : 'none' }}>
            <span><span style={{ display: 'block', fontFamily: cs.body, fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{x.title}</span><span style={{ ...soft, display: 'block' }}>{x.body}</span></span>
            <span style={{ textAlign: 'right', flex: '0 0 auto' }}><span style={{ display: 'block', fontFamily: cs.display, fontSize: 38, lineHeight: 1 }}>{x.score}%</span><span style={{ fontFamily: cs.body, fontSize: 13, fontWeight: 600, color: INK[x.verdict] }}>{x.word}</span></span></div>)}
          <p style={{ ...soft, margin: '12px 0 0' }}>{a.pick}</p>
          <h2 style={h2}>What it assumes</h2>
          {a.facts.map(f => <div key={f[0]} style={{ ...line, fontFamily: cs.body, fontSize: 15.5, lineHeight: 1.45 }}><strong style={{ display: 'block', fontWeight: 600 }}>{f[0]}</strong>{f[1]}</div>)}
          <h2 style={h2}>What it leaves out</h2><p style={{ ...soft, fontSize: 15.5, margin: 0 }}>{a.out}</p>
          <button type="button" onClick={onClose} style={{ width: '100%', minHeight: 50, marginTop: 24, background: cs.ink, color: cs.paper, border: `1px solid ${cs.ink}`, fontFamily: cs.body, fontSize: 15.5, fontWeight: 600, cursor: 'pointer' }}>Back to my results</button>
        </div>
      </div>
    );
  }

  // What each change does to both scores. onTry(move): the laptop's way to Try Changes. trying: the phone's, where each one opens on a page of its
  // own (phone-try.jsx, V20.12). With neither, nothing here looks like a button.
  function TwoMoves(props) {
    const { two } = props;
    return <div style={{ position: 'relative' }}><span role="status" style={srOnly}>{two.second !== null && two.moves ? 'The changes that would help are ready.' : 'Working out which changes would help.'}</span><Moves {...props} /></div>;
  }
  function Moves({ two, compact, onTry, trying, title, all }) {
    if (!two.second) return two.second === false ? <div><Head>What would help</Head><p style={{ ...soft, margin: 0 }}>We couldn&rsquo;t work out the second score here, so there&rsquo;s nothing to compare. Reload the page to try again.</p></div> : <Waiting two={two} />;
    if (!two.moves) return <Waiting two={two} />;
    const t = T.movesTitle(two);
    const Pair = ({ m }) => <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', marginTop: 9 }}>{[['Together', m.both, m.d1], [T.label(m.second).replace('Your partner', 'Partner'), m.second, T.change(m, two)]].map(([name, s, d], n) =>
      <span key={name} style={{ display: 'block', ...(n ? { borderLeft: `1px solid ${cs.rule}`, paddingLeft: 16 } : {}) }}><span style={{ ...soft, display: 'block', lineHeight: 1.3 }}>{name}</span>
        <span style={{ fontFamily: cs.display, fontSize: 32, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums', color: cs.ink }}>{s.score}%</span>
        <span style={{ fontFamily: cs.body, fontSize: 15, fontWeight: 600, marginLeft: 8, whiteSpace: 'nowrap', color: d > 0 ? up : d < 0 ? down : cs.ink70 }}>{d > 0 ? '+' + d : d < 0 ? '\u2212' + -d : d === 0 ? 'same' : ''}</span></span>)}</span>;
    const say = (text) => text ? <span style={{ ...soft, display: 'block', margin: '9px 0 0', borderLeft: `3px solid ${cs.clay}`, paddingLeft: 11 }}>{text}</span> : null;
    const row = { borderTop: `1px solid ${cs.rule}`, padding: '13px 0 15px' }, name = { fontFamily: cs.display, fontSize: 20, lineHeight: 1.2 };
    return (
      <div>
        <Head>{title || t.title}</Head>
        <p style={{ ...soft, fontSize: 15, margin: 0 }}>{t.lead}</p>
        {trying && !t.none && <window.TryHint t={trying} />}
        {!t.none && <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0 }}>
          {two.moves.map(m => trying ? <li key={m.id} style={{ marginBottom: 10 }}><window.TryCard t={trying} m={m}><Pair m={m} />{say(T.trade(m, two))}{say(T.turned(m, two))}</window.TryCard></li> : <li key={m.id} style={row}><div style={name}>{m.title}</div><div style={soft}>{m.detail}</div><Pair m={m} />{say(T.trade(m, two))}{say(T.turned(m, two))}
            {onTry && <button type="button" onClick={() => onTry(m)} aria-label={'Try this on Try Changes: ' + m.title} style={{ ...linkBtn, marginTop: 2 }}>Try this on Try Changes &rarr;</button>}</li>)}
          {all && two.moves.length > 1 && <li style={row}><div style={name}>{two.moves.length === 2 ? 'Both' : 'All three'} together</div>{two.all ? <><Pair m={two.all} />{say(T.turned(two.all, two))}</> : <div style={{ ...soft, marginTop: 6 }}>{two.all === false ? 'We couldn\u2019t work this one out here.' : 'Working it out\u2026'}</div>}</li>}</ul>}
        {two.lost && <p style={{ ...soft, margin: '10px 0 0' }}>One change couldn&rsquo;t be worked out here, so it isn&rsquo;t listed.</p>}
      </div>
    );
  }
  function Waiting({ two }) {
    const at = two.of ? two.done / two.of * 100 : 0;
    return <div aria-hidden="true"><Head>What would help</Head><p style={{ ...soft, fontSize: 15, margin: 0 }}>{two.of ? `Trying changes on both scores: ${two.done} of ${two.of}` : 'Working out both scores first\u2026'}</p>
      <div style={{ height: 4, background: 'rgba(26,24,21,0.12)', marginTop: 10 }}><div style={{ height: 4, width: at + '%', background: cs.sage }} /></div></div>;
  }

  Object.assign(window, { cvNoteInside: true, useTwoScores, cvFirstOf: firstOf, SecondScore, SecondBlock, TwoMoves, cvSecondInk: INK });
})();
