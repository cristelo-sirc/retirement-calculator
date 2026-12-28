// phone-try.jsx — V20.12: trying a suggested change on a phone. Tap one, see your saved plan beside the change on a page of its own, then keep
// or undo it. One rule throughout: cream is the saved plan, dark is something being tried. Rules and words are in phone-try.js.
(function () {
  const { useState, useEffect, useRef, useMemo, useContext } = React;
  const X = window.PhoneTry, T = window.TwoScores, Pool = window.ScorePool, cs = window.cvStyles;
  // A browser can hold one old file for a moment during a release, and a download can fail. Then nothing here is defined, and the phone shows its
  // suggestions as plain lines, as it did in V20.11.
  if (!X || !T || !T.sides || !Pool || !Pool.kinds || !window.useTwoScores || !window.cvTriedNow || !window.cvTriedKeep || !window.cvUsePoolTick || !window.MockEngine) return;
  const DARK = cs.ink, CREAM = cs.paper, DIM = 'rgba(246,242,234,0.82)', UP = '#b5d6b4', DOWN = '#f3b8a8';
  const srOnly = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };
  const link = (color) => ({ background: 'none', border: 'none', padding: 0, minHeight: 44, cursor: 'pointer', fontFamily: cs.body, fontSize: 14.5, fontWeight: 600, color: color || cs.ink, textDecoration: 'underline', textUnderlineOffset: 3, textAlign: 'left' });
  const btn = (fill) => ({ minHeight: 48, padding: '0 8px', whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: cs.body, fontSize: 15.5, fontWeight: 600, borderRadius: 0, border: `1px solid ${cs.ink}`, background: fill ? cs.ink : 'transparent', color: fill ? cs.paper : cs.ink });
  const keepWord = (n) => n === 1 ? 'Keep in my plan' : n === 2 ? 'Keep both' : 'Keep all ' + n;
  const undoWord = (n) => n === 1 ? 'Undo' : n === 2 ? 'Undo both' : 'Undo all';
  // Tab stays on a page that covers the rest.
  const trap = (root) => (e) => {
    if (e.key !== 'Tab' || !root.current) return;
    const all = [...root.current.querySelectorAll('button')], a = all[0], z = all[all.length - 1], at = document.activeElement;
    if (e.shiftKey ? at === a || !all.includes(at) : at === z) { e.preventDefault(); (e.shiftKey ? z : a).focus(); }
  };

  // Everything the phone knows about what's being tried. kept / setKept = index.html's record. null for the sample plan: none of it is theirs to keep.
  function usePhoneTry({ params, setParams, kept, setKept }) {
    const plan = useContext(window.CvPlan), own = useState(null), record = setKept ? kept : own[0], store = setKept || own[1];
    const [open, setOpen] = useState(false), [gone, setGone] = useState(null), [flash, setFlash] = useState(''), [busy, setBusy] = useState(false), [hold, setHold] = useState(null), [kept1, setKept1] = useState(null);
    const dials = useMemo(() => window.cvTriedNow(record, params), [record, params]), ids = X.ids(dials), last = useRef(null), keeping = useRef(false), card = useRef(null), from = useRef(null), now = useRef(params), came = (window.CompassIO || {})._arrived || 0, [edited, setEdited] = useState(false), had = kept1 && kept1.came === came && kept1.on === window.cvTriedOn(params) ? kept1.dials : null;      // had: what the last Keep did, for "another 10%"
    now.current = params;
    useEffect(() => { if (!flash) return undefined; const t = setTimeout(() => setFlash(''), 4000); return () => clearTimeout(t); }, [flash]);
    // The plan changed under something being tried: its own number, or all of it (a file, another tab). The change goes, and the page says so.
    useEffect(() => {
      const was = last.current; last.current = { params, dials, came }; if (!ids.length) from.current = null;      // from: the plan as it was when they started trying
      if (!was || was.params === params) return;
      const lost = {}; X.ids(was.dials).filter(id => !ids.includes(id)).forEach(id => X.GROUP[id].forEach(k => { if (was.dials[k] !== undefined) lost[k] = was.dials[k]; }));
      if (keeping.current) { keeping.current = false; return; }
      // Two numbers can be changed before anyone looks at Results, so both are named. A different plan brings no old message with it.
      const other = came !== was.came, same = !other && window.cvTriedOn(was.params) === window.cvTriedOn(params), list = X.named(was.params, lost, had);
      if (list.length || other) setGone(old => !list.length ? null : { same: same && (!old || old.same), list: (old && !other ? old.list : []).concat(list) });
      if (ids.length && !other) { from.current = from.current || JSON.stringify(was.params); setEdited(JSON.stringify(params) !== from.current); }
      if (!ids.length && Object.keys(lost).length && (open || hold)) { setOpen(false); setHold(null); setTimeout(() => window.cvFocus(document.querySelector('[data-gone]')), 60); }
    }, [params, dials]);
    if (!plan || plan.isSample) return null;
    const set = (f) => { store(was => window.cvTriedKeep(f(window.cvTriedNow(was, params)), params, was)); };
    const title = (id, d) => X.words(id, params, d || dials, X.again(id, params, had)).title, undone = () => setFlash('Undone. Your saved plan hasn\u2019t changed.');
    return {
      params, plan, dials, ids, open, edited, gone: gone && X.gone(gone.list, gone.same), flash, busy, hold: ids.length > 0 && hold, title,
      words: (m) => X.words(m.id, params, X.patchOf(m, params), X.again(m.id, params, had)),
      isOn: (m) => X.isOn(dials, m, params),
      add: (m) => {
        // The receipt of an earlier Undo stays, since its button is the only way back. "That's undone" would soon read as if it were about this try.
        const io = window.CompassIO; if (io && io._did && io._did.back !== undefined) io._did.say = io._did.back ? 'Your earlier change is undone.' : 'Your earlier change is back in.';
        setGone(null); setFlash(''); if (!ids.length) setEdited(false); set(d => X.add(d, m, params)); },
      remove: (id) => set(d => X.without(d, id)),      // the page stays, so one change can be swapped for another
      clear: () => { store(null); setOpen(false); undone(); back(); },
      show: (m) => { card.current = m || null; setOpen(true); },
      close: () => { setOpen(false); back(); },
      dismiss: () => setGone(null),
      // go = what they tapped, done once the try is undone. Closing the question puts them back on it.
      block: (go, id) => setHold({ go, back: () => { const at = document.querySelector(`[data-item="${id}"]`); if (at) at.focus({ preventScroll: true }); } }),
      unblock: (how) => { const h = hold; setHold(null); if (how === 'undo') { store(null); undone(); if (h) h.go(); } else if (!how && h) setTimeout(h.back, 0); },
      // Working out the whole Results page again takes a moment on a phone, so the button says so before it starts (as a detail's does).
      keep: (two, first) => {
        const patch = X.toStore(params, dials), names = X.quote(ids.map(id => title(id)));
        setBusy(true);
        setTimeout(() => {
          if (now.current !== params) { setBusy(false); return; }                      // another tab's plan arrived in between: this one was never meant for it
          window.CompassIO._did = { before: params, marks: plan.marks, after: null, say: 'You kept ' + names + '.', score: first.score, second: two && two.second, cases: two && two.cases };
          keeping.current = true; setKept1({ on: window.cvTriedOn(params), came, dials: { ...had, ...X.steps(params, dials) } }); store(null); setGone(null);
          // Asked again at the very moment it's stored: a plan taken from another tab may not be on screen yet.
          setParams(q => { if (q === params) return { ...q, ...patch }; window.CompassIO._did = null; keeping.current = false; return q; }); setOpen(false); setBusy(false);
          setTimeout(() => { const did = document.querySelector('[data-did]') || document.querySelector('[data-score]'); if (did) { (document.querySelector('[data-top]') || did).scrollIntoView({ block: 'start' }); window.cvFocus(did); } }, 80);
        }, 40);
      }
    };
    // Back on Results, the reader lands on the suggestion they came from.
    function back() { const id = card.current; setTimeout(() => { const el = (id && document.querySelector(`[data-try="${id}"]`)) || document.querySelector('[data-moves]'); if (!el) return; if (el.dataset.moves !== undefined) el.scrollIntoView({ block: 'start' }); (el.dataset.moves !== undefined ? window.cvFocus : (x) => x.focus({ preventScroll: true }))(el); }, 60); }
  }

  // ---- on Results ---------------------------------------------------------------------------
  // A suggestion. children = its scores, as each layout has always drawn them.
  function TryCard({ t, m, children }) {
    const on = t.isOn(m), any = t.ids.length > 0, w = t.words(m), who = useRef({}).current, plan = useMemo(() => X.planOf(t.params, X.patchOf(m, t.params), t.plan), [t.params, JSON.stringify(X.patchOf(m, t.params))]);
    // Worked out ahead, so the first tap answers at once.
    useEffect(() => { Pool.want(plan, who); return () => Pool.drop(who); }, [plan]);
    return (
      <button type="button" data-try={m.id} onClick={() => { if (!on) t.add(m); t.show(m.id); }} style={{ display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', color: cs.ink, fontFamily: cs.body, padding: '13px 15px 0', borderRadius: 0,
        border: `1px solid ${cs.ink}`, boxShadow: on ? `inset 0 0 0 2px ${cs.ink}` : 'none', background: cs.paperWarm }}>
        <span style={{ display: 'block', fontFamily: cs.display, fontSize: 20, lineHeight: 1.2 }}>{w.title}</span>
        <span style={{ display: 'block', fontSize: 14, lineHeight: 1.5, color: cs.ink70, textWrap: 'pretty' }}>{w.detail}</span>
        {children}
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44, margin: '10px -15px 0', padding: '0 15px', borderTop: `1px solid ${on ? cs.ink : cs.rule}`, background: on ? DARK : 'transparent', color: on ? CREAM : cs.ink, fontSize: 15, fontWeight: 600 }}>
          <span>{on ? '\u2713 Trying this' : any ? 'Try this too' : 'Try this'}</span>
          <span aria-hidden={!on} style={{ fontWeight: on ? 400 : 600, textDecoration: on ? 'underline' : 'none', textUnderlineOffset: 3 }}>{on ? 'See it' : '\u2192'}</span></span>
      </button>
    );
  }
  // Under the heading of the list.
  function TryHint({ t }) {
    return <p style={{ fontFamily: cs.body, fontSize: 14, lineHeight: 1.5, color: cs.ink70, margin: '6px 0 12px' }}>{t.ids.length ? 'The numbers on each card are for that change by itself.' : 'Tap one to try it. Your plan stays as it is until you say to keep it.'}</p>;
  }
  // Where Save and Load are, while something is being tried, so nobody has to wonder whether Save would keep it. Nothing on the page moves.
  function TryTop({ t, children }) {
    const on = !!t && t.ids.length > 0;
    return <div data-top="" style={{ position: 'relative' }}><div style={{ visibility: on ? 'hidden' : 'visible' }}>{children}</div>
      {on && <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', display: 'grid', alignContent: 'center', textAlign: 'center', padding: '4px 10px', border: `1px solid ${cs.ink}`, fontFamily: cs.body, fontSize: 14, lineHeight: 1.35 }}><span><strong style={{ fontWeight: 600 }}>Your saved plan,</strong> without what you&rsquo;re trying</span></div>}</div>;
  }
  function TryGone({ t }) {
    if (!t || !t.gone) return null;
    return <div role="status" data-gone="" style={{ fontFamily: cs.body, fontSize: 14.5, lineHeight: 1.5, background: cs.paperWarm, border: `1px solid ${cs.rule}`, padding: '10px 14px 4px', marginBottom: 16 }}>{t.gone}<div><button type="button" onClick={t.dismiss} style={{ ...link(), minWidth: 44 }}>OK</button></div></div>;
  }
  // Under the two tabs, on both of them, for as long as something is being tried.
  function TryStrip({ t, tab, onBack }) {
    const n = t ? t.ids.length : 0; if (!n) return null;
    return (
      <div data-strip="" style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: DARK, color: CREAM, fontFamily: cs.body, fontSize: 14, lineHeight: 1.35, padding: '4px 20px' }}>
        <span>{tab === 'quiz' ? <><strong style={{ fontWeight: 600 }}>Edits here go into your saved plan.</strong> You&rsquo;re still trying {X.many(n)} on Results.</> : <><strong style={{ fontWeight: 600 }}>Trying {X.many(n)}.</strong> Not in your plan yet.</>}</span>
        <button type="button" onClick={() => { if (window.NumericEntry && tab === 'quiz' && window.NumericEntry.takeRejection()) return; onBack(); t.show(); }} style={{ ...link(CREAM), flex: '0 0 auto', minHeight: 48 }}>{tab === 'quiz' ? 'Go back' : n === 1 ? 'See it' : 'See them'}</button>
      </div>
    );
  }
  // One line at the foot of the page, for a moment.
  function TryFlash({ t }) {
    return <div role="status" style={{ flex: '0 0 auto' }}>{t && t.flash && !t.ids.length ? <div data-flash="" style={{ background: DARK, color: CREAM, fontFamily: cs.body, fontSize: 15, lineHeight: 1.4, padding: '13px 20px calc(13px + env(safe-area-inset-bottom, 0px))' }}>{t.flash}</div> : null}</div>;
  }
  // An optional detail is worked out on the saved plan and added to it. Mixed with a try, nobody could tell what Undo would undo, so the try is settled first.
  function TryHold({ t }) {
    const root = useRef(null), on = !!(t && t.hold), n = t ? t.ids.length : 0, shut = useRef(null); shut.current = t && (() => t.unblock());
    useEffect(() => { if (!on) return undefined; window.cvFocus(root.current && root.current.querySelector('h2')); const esc = (e) => { if (e.key === 'Escape') shut.current(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, [on]);
    if (!on) return null;
    return (
      <div data-hold-try="" onClick={() => t.unblock()} style={{ position: 'fixed', inset: 0, zIndex: 65, background: 'rgba(26,24,21,0.5)', display: 'flex', alignItems: 'flex-end' }}>
        <div ref={root} role="dialog" aria-modal="true" aria-label="Finish what you're trying first" onKeyDown={trap(root)} onClick={(e) => e.stopPropagation()} style={{ width: '100%', boxSizing: 'border-box', background: cs.paper, color: cs.ink, fontFamily: cs.body, padding: '20px 20px calc(16px + env(safe-area-inset-bottom, 0px))' }}>
          <h2 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 24, lineHeight: 1.15, margin: '0 0 8px' }}>Finish what you&rsquo;re trying first</h2>
          <p style={{ fontSize: 15, lineHeight: 1.5, color: cs.ink70, margin: '0 0 14px' }}>You&rsquo;re trying {X.many(n)}. The details are worked out on your saved plan, so keep or undo {n === 1 ? 'that' : 'those'} before you open one.</p>
          <div style={{ display: 'grid', gap: 10 }}>
            <button type="button" onClick={() => { t.unblock('see'); t.show(); }} style={btn(true)}>See what I&rsquo;m trying</button>
            <button type="button" onClick={() => t.unblock('undo')} style={btn(false)}>{undoWord(n)} and open it</button>
            <button type="button" onClick={() => t.unblock()} style={{ ...btn(false), border: 'none', textDecoration: 'underline', textUnderlineOffset: 3 }}>Not now</button></div>
        </div>
      </div>
    );
  }

  // ---- the page of its own ------------------------------------------------------------------
  // offered = the suggestions on Results now. two = both scores of a couple, or null. first = the saved plan's score.
  function TryPage(props) { return props.t && props.t.open ? <Page {...props} /> : null; }
  function Page({ t, two, first, offered }) {
    const { params, dials, ids, plan: shell } = t, key = JSON.stringify(dials), n = ids.length, none0 = n === 0, root = useRef(null), who = useRef({}).current, shut = useRef(t.close); shut.current = t.close;
    const plan = useMemo(() => X.planOf(params, dials, shell), [params, key]), pair = !!(two && two.on && two.second !== false), alone = (pair || !two) && T.applies(plan), solo = useMemo(() => ({ ...params, hasPartner: false }), [params]);      // useTwoScores answers null for one person, and asks for nothing
    // A couple's go through useTwoScores, like every other pair on the page; one person's straight to the pool.
    const mine = window.useTwoScores(alone ? plan : solo, null, { list: false });
    window.cvUsePoolTick(true);
    useEffect(() => { if (!alone) Pool.want(plan, who, true); return () => Pool.drop(who); }, [plan, alone]);
    const left = !alone ? [] : !mine || mine.second === null ? null : mine.second === false ? { failed: true } : mine.cases;
    const s = X.result(first, two, Pool.peek(plan), left), ready = !s.wait && !s.failed;
    // The scores without the newest change, if something else on the page has asked for them already.
    const newest = ids[n - 1], less = n > 1 ? X.planOf(params, X.without(dials, newest), shell) : null;
    const note = [s.note, less ? X.extra(t.title(newest), n - 1, s, Pool.peek(less), Pool.peek(less, 'left'), pair && alone) : ''].filter(Boolean).join(' ');
    const guess = ready && !none0 && s.second && pair && two.second ? T.guessed(plan, [two.second, s.second]) : '';
    useEffect(() => { window.cvFocus(root.current && root.current.querySelector('h1')); const esc = (e) => { if (e.key === 'Escape') shut.current(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, []);
    // With every switch off the page stays, for as long as there is one to turn on.
    const stay = n > 0 || offered.length > 0; useEffect(() => { if (!stay) shut.current(); }, [stay]);
    // A switch that isn't one of the suggestions goes away when it's turned off, and takes the focus with it.
    useEffect(() => { if (document.activeElement === document.body) window.cvFocus(root.current && root.current.querySelector('h1')); }, [n]);
    const rows = offered.map(m => ({ id: m.id, on: t.isOn(m), words: t.words(m), m })).concat(ids.filter(id => !offered.some(m => m.id === id && t.isOn(m))).map(id => ({ id, on: true, words: X.words(id, params, dials) })));
    const cell = { padding: '6px 12px 7px' }, name = { fontSize: 13.5, lineHeight: 1.3 }, big = { fontFamily: cs.display, fontSize: 36, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }, word = { fontFamily: cs.display, fontSize: 17, lineHeight: 1.2 }, none = { fontSize: 14.5, lineHeight: 1.35, minHeight: 62, display: 'flex', alignItems: 'center' };
    const diff = (r) => { if (!r.was || !r.is) return null; const d = r.is.score - r.was.score; return <span style={{ fontFamily: cs.body, fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', marginLeft: 6, color: d > 0 ? UP : d < 0 ? DOWN : DIM }}>{d > 0 ? '+' + d : d < 0 ? '\u2212' + -d : 'same'}</span>; };
    return (
      <div ref={root} data-trying="" role="dialog" aria-modal="true" aria-label="Trying a change" onKeyDown={trap(root)} style={{ position: 'fixed', inset: 0, zIndex: 60, background: cs.paper, color: cs.ink, fontFamily: cs.body, display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
        <span role="status" style={srOnly}>{none0 ? 'Nothing is on right now.' : X.said(s)}</span>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '10px 20px 24px' }}>
          <button type="button" data-back="" onClick={t.close} style={link()}>&larr; Back to my results</button>
          <h1 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 27, lineHeight: 1.1, margin: '4px 0 6px' }}>{n === 1 ? t.title(ids[0]) : none0 ? 'Nothing is on right now' : 'Trying ' + X.many(n)}</h1>
          <p style={{ fontSize: 15, lineHeight: 1.5, color: cs.ink70, margin: '0 0 10px' }}>{none0 ? 'Turn a change on to see what it would do.' : t.gone ? t.gone + ' Nothing is saved until you tap Keep.' : t.edited ? 'You changed your numbers since you started, so your saved plan is different now. What you\u2019re trying isn\u2019t saved until you tap Keep.' : 'Nothing is saved until you tap Keep.'}</p>
          <div data-scores="" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', border: `1px solid ${cs.ink}` }}>
            <div style={{ padding: '9px 12px', fontSize: 14, fontWeight: 600, borderBottom: `1px solid ${cs.rule}` }}>Your saved plan</div>
            <div style={{ padding: '9px 12px', fontSize: 14, fontWeight: 600, background: DARK, color: CREAM, borderBottom: '1px solid rgba(246,242,234,0.3)' }}>{n > 1 ? 'With these ' + n : none0 ? 'With a change' : 'With this'}</div>
            {s.rows.map((r, i) => <React.Fragment key={r.name}>
              <div style={{ ...cell, borderTop: i ? `1px solid ${cs.rule}` : 'none' }}>{r.name && <div style={{ ...name, color: cs.ink70 }}>{r.name}</div>}{r.was ? <><div style={big}>{r.was.score}%</div><div style={word}>{r.was.word}.</div></> : <div style={none}>Not tested</div>}</div>
              <div style={{ ...cell, background: DARK, color: CREAM, borderTop: i ? '1px solid rgba(246,242,234,0.3)' : 'none' }}>{r.name && <div style={{ ...name, color: DIM }}>{r.name}</div>}
                {none0 ? <div style={none}>&ndash;</div> : r.is ? <><div style={big}>{r.is.score}%{diff(r)}</div><div style={word}>{r.is.word}.</div></> : <div style={none}>{r.is === false ? 'Not tested any more' : s.failed ? 'We couldn\u2019t work this out here.' : 'Working it out\u2026'}</div>}</div></React.Fragment>)}
          </div>
          {ready && !none0 && note && <p data-note="" style={{ fontSize: 14.5, lineHeight: 1.5, margin: '12px 0 0', borderLeft: `3px solid ${cs.clay}`, paddingLeft: 11 }}>{note}</p>}
          {guess && <p style={{ fontSize: 14, lineHeight: 1.5, color: cs.ink70, margin: '10px 0 0' }}>These count on half of {guess} going on.</p>}
          <h2 style={{ fontFamily: cs.display, fontWeight: 400, fontSize: 21, lineHeight: 1.2, margin: '16px 0 2px' }}>{rows.length > 1 ? 'Turn changes on or off' : 'What you\u2019re trying'}</h2>
          <div>{rows.map(r => <button key={r.id + r.words.title + r.words.detail} type="button" role="switch" aria-checked={r.on} data-switch={r.id} onClick={() => { if (t.busy) return; if (r.on) t.remove(r.id); else t.add(r.m); }} style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: 14, textAlign: 'left', background: 'transparent', border: 'none', borderTop: `1px solid ${cs.rule}`, padding: '12px 0', minHeight: 56, cursor: 'pointer', color: cs.ink, fontFamily: cs.body }}>
            <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{r.words.title}</span><span style={{ display: 'block', fontSize: 14, lineHeight: 1.4, color: cs.ink70 }}>{r.words.detail}</span></span>
            <span aria-hidden="true" style={{ width: 48, height: 28, borderRadius: 99, background: r.on ? DARK : '#1a18157a', position: 'relative', flex: '0 0 auto' }}><span style={{ position: 'absolute', top: 2, left: r.on ? 22 : 2, width: 24, height: 24, borderRadius: '50%', background: cs.paper, transition: 'left 160ms' }} /></span>
          </button>)}</div>
        </div>
        <div style={{ flex: '0 0 auto', borderTop: `1px solid ${cs.ink}`, background: cs.paper, padding: '10px 20px calc(12px + env(safe-area-inset-bottom, 0px))', display: 'grid', gridTemplateColumns: none0 ? '1fr' : 'minmax(0,1.6fr) minmax(0,1fr)', gap: 10 }}>
          {none0 ? <button type="button" onClick={t.close} style={btn(false)}>Back to my results</button> : <><button type="button" data-keep="" aria-disabled={!ready || t.busy} onClick={() => { if (ready && !t.busy) t.keep(two, first); }} style={{ ...btn(true), opacity: ready ? 1 : 0.5 }}>{t.busy ? 'Updating\u2026' : keepWord(n)}</button>
          <button type="button" data-undo="" onClick={() => { if (!t.busy) t.clear(); }} style={btn(false)}>{undoWord(n)}</button></>}
        </div>
      </div>
    );
  }

  Object.assign(window, { usePhoneTry, TryCard, TryHint, TryTop, TryGone, TryStrip, TryFlash, TryHold, TryPage });
})();
