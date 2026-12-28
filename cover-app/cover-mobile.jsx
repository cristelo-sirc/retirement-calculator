// cover-mobile.jsx — 07 · Cover · Mobile
// Phone view of the magazine-cover concept. Two screens:
//   • Results    — the hero success number, verdict, paycheck, and the moves.
//   • Input Data — V19.15: the 8-chapter wizard (design_handoff_input_chapters),
//                  single-column, with a CONTENTS bottom sheet instead of the
//                  desktop chapter rail, a sticky Back/Save/Next footer, and NO
//                  score shown anywhere during entry (no masthead chip, no
//                  result card — the number appears only on Results).
// V20.2 header: wordmark (+ Save while entering numbers), then the "My numbers" / "Results" tabs shared with
// desktop. Replaces V19.15's "Step 1 / Step 2" row.
// V19.4 (mobile-parity decision, Option B): mobile deliberately stays this two-screen
// companion — Try Changes and Charts are desktop-only, disclosed in CoverView copy.
// Reuses window.cvStyles / window.FIELD_INFO / window.InfoTip / window.MockEngine /
// window.CV_CHAPTERS. Loaded after compass-cover.jsx + cover-inputs.jsx.

(function () {
  const cm = window.cvStyles;
  const ME = window.MockEngine;
  const { InfoTip, FIELD_INFO } = window;
  // Questionnaire values stay exact after entry; compact rounding belongs on summary screens.
  const money = v => ME.formatCurrency(v);

  // V19.8: matches desktop cvKicker's contrast/size fix.
  const mKick = { fontFamily: cm.body, fontSize: 11.5, letterSpacing: '0.16em',
    textTransform: 'uppercase', color: cm.ink70 };

  // ── Field primitives (full-width, 44px touch targets per the V19.15 handoff) ──
  function FieldHead({ field, label, ex }) {
    const info = field && FIELD_INFO[field];
    return (
      <div style={{ marginBottom: 7 }}>
        <div className="cv-tiny-wrap" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: cm.body, fontSize: 12, letterSpacing: '0.1em',
            textTransform: 'uppercase', color: cm.ink70 }}>{label}</span>
          {info && <InfoTip field={field} label={label} theme={cm} />}
          <window.ExampleTag k={ex} />
        </div>
        {info && <div style={{ fontSize: 12, lineHeight: 1.4, color: cm.ink70, marginTop: 3,
          textWrap: 'pretty' }}>{info.help}</div>}
      </div>
    );
  }

  // V19.15: 42px → 44px circles (handoff's minimum touch target).
  const mStepBtn = { width: 44, height: 44, borderRadius: '50%', border: `1px solid ${cm.ink20}`,
    background: 'transparent', color: cm.ink, fontSize: 22, lineHeight: 1, display: 'flex',
    alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flex: '0 0 auto', fontFamily: cm.body };

  // V19.22 (F9): `note` is a linked-settings conflict from PlanRefresh.findConflicts, shown under the box.
  // V20.3: `ex`, `hint` and `ask` as on desktop (CField).
  function MStep({ field, label, value, onChange, min = 0, max = 9999999, step = 1, precision, format, suffix, note, hint, ask, ex, belowMin, aboveMax, extra }) {
    const plan = React.useContext(window.CvPlan);
    const example = !!(ex && plan && plan.isExample(ex));
    return (
      <div data-ex={ex} data-box="" style={{ marginBottom: 22 }}>
        <FieldHead field={field} label={label} ex={ex} />
        <window.NumericStepper label={label} belowMin={belowMin} aboveMax={aboveMax} value={value} onChange={onChange} min={min} max={max}
          onSame={example ? () => plan.confirm(ex) : undefined}
          step={step} precision={precision} suffix={suffix} format={format} buttonStyle={mStepBtn}
          rowStyle={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            borderBottom: `1px solid ${cm.ink}`, paddingBottom: 8 }}
          inputStyle={{ width: '100%', minWidth: 0, margin: '0 10px', padding: '3px 4px', border: 'none',
            borderRadius: 2, textAlign: 'center', fontFamily: cm.display, fontSize: 28, color: example ? cm.ink50 : cm.ink,
            fontVariantNumeric: 'tabular-nums', cursor: 'text' }}
          errorStyle={{ marginTop: 7, color: cm.clay, fontSize: 11, lineHeight: 1.35 }} />
        {note && <div role="note" style={{ marginTop: 8, borderLeft: `2px solid ${cm.clay}`, paddingLeft: 9,
          color: cm.ink, fontSize: 13, lineHeight: 1.45 }}>{note}</div>}
        <window.BoxAsk ask={ask} />
        <window.BoxHint text={hint} />
        {extra}
      </div>
    );
  }

  function MToggle({ field, label, value, onChange, hint }) {
    return (
      <div style={{ marginBottom: 22 }}>
        <FieldHead field={field} label={label} />
        {/* V19.15: pill 46×26 → 48×28 (handoff touch-target spec), row ≥44px tall. */}
        <button onClick={() => onChange(!value)} aria-label={label} aria-pressed={value} style={{ display: 'flex', alignItems: 'center', gap: 12,
          background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, minHeight: 44 }}>
          <span style={{ width: 48, height: 28, borderRadius: 99, background: value ? cm.sage : cm.ink20,
            position: 'relative', transition: 'background 180ms', flex: '0 0 auto' }}>
            <span style={{ position: 'absolute', top: 2, left: value ? 22 : 2, width: 24, height: 24,
              borderRadius: '50%', background: cm.paper, transition: 'left 180ms' }} />
          </span>
          <span style={{ fontFamily: cm.display, fontSize: 19, color: cm.ink }}>{value ? 'On' : 'Off'}</span>
        </button>
        <window.BoxHint text={hint} />
      </div>
    );
  }

  function MSelect({ field, label, value, onChange, options, note }) {
    return (
      <div style={{ marginBottom: 22 }}>
        <FieldHead field={field} label={label} />
        {/* V19.14 (Release 3, item 6): caret sits right next to the value — one control. */}
        <div style={{ display: 'flex', alignItems: 'center', borderBottom: `1px solid ${cm.ink}`, paddingBottom: 8, minHeight: 44 }}>
          <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} style={{
            flex: '0 1 auto', minWidth: 0, fontFamily: cm.display, fontSize: 20, color: cm.ink,
            background: 'transparent', border: 'none', outline: 'none', cursor: 'pointer',
            WebkitAppearance: 'none', appearance: 'none', padding: '4px 0' }}>
            {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
          <span aria-hidden="true" style={{ marginLeft: 8, pointerEvents: 'none',
            fontSize: 12, color: cm.ink50 }}>▾</span>
        </div>
        {note && <div role="note" style={{ marginTop: 8, borderLeft: `2px solid ${cm.clay}`, paddingLeft: 9,
          color: cm.ink, fontSize: 13, lineHeight: 1.45 }}>{note}</div>}
      </div>
    );
  }

  function MSegment({ value, onChange }) {
    const opts = [{ v: false, label: 'Just me' }, { v: true, label: 'Me + partner' }];
    return (
      <div style={{ display: 'flex', border: `1px solid ${cm.ink}` }}>
        {opts.map((o, i) => (
          <button key={String(o.v)} onClick={() => onChange(o.v)} style={{ flex: 1, fontFamily: cm.body,
            fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', minHeight: 44,
            cursor: 'pointer', border: 'none', fontWeight: 600, borderLeft: i ? `1px solid ${cm.ink}` : 'none',
            background: value === o.v ? cm.ink : 'transparent', color: value === o.v ? cm.paper : cm.ink70 }}>
            {o.label}</button>
        ))}
      </div>
    );
  }

  // Sub-group: serif header with a hairline rule above (V19.15 restyle, matching
  // desktop CSub). role="group" + aria-labelledby keeps the accessible group name
  // (V19.12 fix) through the restyle.
  function MSub({ title, children }) {
    const headingId = React.useId();
    return (
      <div role="group" aria-labelledby={headingId} style={{ marginBottom: 26 }}>
        <div id={headingId} style={{ fontFamily: cm.display, fontSize: 19, color: cm.ink,
          borderTop: `1px solid ${cm.rule}`, paddingTop: 12, marginBottom: 16 }}>{title}</div>
        {children}
      </div>
    );
  }

  // ── Paycheck mini-bar ─────────────────────────────────────────────────────
  function MPaycheck({ paycheck, uses }) {
    const total = window.cvPaid(paycheck) || 1;
    const segs = [
      { key: 'ss', label: 'Social Security', val: paycheck.ss, bg: cm.sage, fg: cm.paper },
      { key: 'pension', label: 'Pension & other', val: paycheck.pension, bg: cm.amber, fg: cm.paper },
      { key: 'wages', label: 'Wages', val: paycheck.wages, bg: cm.clay, fg: cm.paper },
      { key: 'port', label: 'From savings', val: paycheck.portfolio, bg: cm.paperWarm, fg: cm.ink },
      { key: 'windfall', label: 'Windfall', val: paycheck.windfall, bg: cm.rust || cm.clay, fg: cm.paper },   // V20.2
    ].filter(s => s.val > 0.5);
    return (
      <div>
        <div style={{ display: 'flex', height: 46, border: `1px solid ${cm.ink}` }}>
          {segs.map((s, i) => (
            <div key={s.key} style={{ width: `${(s.val / total) * 100}%`, background: s.bg, color: s.fg,
              borderLeft: i ? `1px solid ${cm.ink}` : 'none', display: 'flex', alignItems: 'center',
              flexWrap: 'wrap', fontFamily: cm.display, fontSize: 14, overflow: 'hidden', whiteSpace: 'nowrap' }}>
              <window.CvBarAmount text={ME.formatCurrency(s.val)} pad={9} /></div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 8, fontSize: 10,
          letterSpacing: '0.06em', textTransform: 'uppercase', color: cm.ink70 }}>
          {segs.map(s => <span key={s.key}>{s.label} {ME.formatCurrency(s.val)} &middot; {Math.round((s.val / total) * 100)}%</span>)}
        </div>
        {uses && <div style={{ fontSize: 11.5, color: cm.ink70, marginTop: 7, lineHeight: 1.4 }}>{uses}</div>}
        {paycheck.fullyRetired === false && (
          <div style={{ fontSize: 11.5, color: cm.clay, marginTop: 7, lineHeight: 1.4,
            border: `1px solid ${cm.clay}`, background: cm.claySoft, padding: '7px 10px' }}>
            One of you is still working at the plan’s end, so this still includes wages — extend the
            plan horizon past both retirement ages to see your bills once you&rsquo;ve both stopped.
          </div>
        )}
      </div>
    );
  }

  // ── V19.7: plan-at-a-glance + outcomes (shares cvGlanceFacts / cvOutcomes with desktop) ──
  function MGlance({ params, results }) {
    const facts = window.cvGlanceFacts(params, results);
    return (
      <section style={{ marginBottom: 26 }}>
        <div style={{ ...mKick, marginBottom: 12 }}>Your plan at a glance</div>
        <div>
          {facts.map((f, i) => (
            <div key={f.label} className="cv-tiny-wrap" style={{ display: 'flex', justifyContent: 'space-between',
              alignItems: 'baseline', gap: 14, padding: '9px 0',
              borderBottom: i < facts.length - 1 ? `1px solid ${cm.rule}` : 'none' }}>
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <div style={{ fontFamily: cm.body, fontSize: 12, letterSpacing: '0.08em',
                  textTransform: 'uppercase', color: cm.ink70 }}>{f.label}</div>
                {f.sub && <div style={{ fontSize: 12, color: cm.ink70, marginTop: 1, textWrap: 'pretty' }}>{f.sub}</div>}
              </div>
              <div style={{ fontFamily: cm.display, fontSize: 17, lineHeight: 1.2, textAlign: 'right',
                color: cm.ink, flex: '0 0 auto' }}>{f.value}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  function MOutcomes({ results }) {
    const o = window.cvOutcomes(results);
    return (
      <section style={{ marginBottom: 26 }}>
        <div style={{ ...mKick, marginBottom: 12 }}>How it could play out</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {o.cards.map(c => (
            <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', gap: 14, border: `1px solid ${cm.ink}`, background: cm.paperWarm,
              padding: '12px 14px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: cm.body, fontSize: 11.5, letterSpacing: '0.08em',
                  textTransform: 'uppercase', color: cm.ink70 }}>{c.label} · {c.tag}</div>
                <div style={{ fontSize: 11.5, color: cm.ink70, marginTop: 3, textWrap: 'pretty' }}>{c.body}</div>
              </div>
              <div style={{ fontFamily: cm.display, fontSize: 26, color: cm.ink, lineHeight: 1,
                flex: '0 0 auto' }}>{c.value}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12.5, lineHeight: 1.55, color: cm.ink70, marginTop: 12, textWrap: 'pretty' }}>
          {o.longevityLine} {o.riskLine}
        </p>
        {/* V19.9 (A4): disclose these are nominal future dollars. */}
        <p style={{ fontSize: 11.5, lineHeight: 1.5, color: cm.ink70, marginTop: 8, fontStyle: 'italic', textWrap: 'pretty' }}>
          {o.basisNote}
        </p>
      </section>
    );
  }

  // ── Results view ──────────────────────────────────────────────────────────
  function CoverView({ results, vc, partner, dirty, goQuiz, params, setParams, retireWarnings, trying }) {
    const plan = React.useContext(window.CvPlan);   // V20.3
    // V19.3: exact move deltas at the FULL path count, from the same computeMoves
    // source the desktop Results cards and Try Changes bars read.
    // V20.10: a couple sees two scores, and changes ranked by both (two-scores.jsx). computeMoves is for everyone else.
    const two = window.useTwoScores ? window.useTwoScores(params, window.cvFirstOf(results), { all: true }) : null, pair = !!(two && two.on), listed = pair && two.second !== false;   // no second score: the list from before
    const did = window.ShortDidNote && !(trying && trying.ids.length) && <window.ShortDidNote params={params} setParams={setParams} results={results} compact two={pair ? two : null} />;      // V20.11: right under the scores it's about
    const moves = React.useMemo(() => (listed ? { moves: [] } : ME.computeMoves(params, results.successRate)), [params, results, listed]);
    const story = window.cvPaycheckStory(params, results.paycheck);   // V20.2: shared wording
    // V19.13 (Release 2a): >=1-point rule — matches desktop's cvQualifyingMoves exactly.
    const moveCards = window.cvQualifyingMoves ? window.cvQualifyingMoves(moves.moves).slice(0, 3)
      : moves.moves.filter(l => l.delta >= 1).sort((a, b) => b.delta - a.delta).slice(0, 3);
    return (
      <div style={{ padding: '22px 20px 28px' }}>
        {/* RC1: compact Save / Load at the top replaces the large saved-plan box */}
        <div style={{ marginBottom: 18 }}>
          {trying ? <window.TryTop t={trying}><window.CoverSaveCompact params={params} setParams={setParams} compact /></window.TryTop> : <window.CoverSaveCompact params={params} setParams={setParams} compact />}
        </div>
        {trying && <window.TryGone t={trying} />}
        <div style={{ textAlign: 'center', paddingBottom: 22, marginBottom: 22,
          borderBottom: `1px solid ${cm.rule}` }}>
          {!dirty && (
            <div style={{ display: 'inline-block', marginBottom: 12, padding: '4px 10px',
              border: `1px solid ${cm.clay}`, color: cm.clay, background: cm.claySoft,
              fontFamily: cm.body, fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              Sample · not your numbers yet</div>
          )}
          <window.CoverExamplesNote compact above onFill={goQuiz} />
          <div style={{ ...mKick, marginBottom: 4, display: 'inline-flex', alignItems: 'center', gap: 5,
            justifyContent: 'center' }}>
            {window.cvChanceLabel ? window.cvChanceLabel(params) : 'Chance of never running out'}
            {window.InfoTip && window.CV_CHANCE_TOOLTIP && <window.InfoTip text={window.cvChanceTooltip ? window.cvChanceTooltip(params) : window.CV_CHANCE_TOOLTIP} label="how the score counts" theme={cm} />}
          </div>
          {pair && <div style={{ fontSize: 14, lineHeight: 1.35, color: cm.ink70, marginBottom: 8 }}>Together, {window.TwoScores.span(params)}</div>}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
            <span data-score="" style={{ pointerEvents: 'none', fontFamily: cm.display, fontSize: pair ? 'min(132px, 36vw)' : 'min(150px, 42vw)', lineHeight: 0.84, color: cm.ink,
              letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', transition: 'color 300ms' }}>{results.successRate}</span>
            <span style={{ fontFamily: cm.display, fontSize: 30, color: cm.ink50, marginTop: 14 }}>%</span>
          </div>
          <div style={{ width: 130, height: 4, background: vc, margin: pair ? '4px auto 8px' : '6px auto 12px', transition: 'background 300ms' }} />
          <div style={{ fontFamily: cm.display, fontSize: pair ? 32 : 38, color: vc, lineHeight: 1, marginBottom: 10,
            transition: 'color 300ms' }}>{results.verdictWord}.</div>
          {window.CoverMeaning && <window.CoverMeaning results={results} compact />}
          {pair && <window.SecondBlock two={two} params={params} compact goQuiz={goQuiz} did={did} />}
          {window.cvDangerLine && window.cvDangerLine(results) && (
            <p style={{ fontSize: 14, lineHeight: 1.5, color: cm.ink70, margin: '0 auto 12px', maxWidth: 320 }}>
              {pair && <strong style={{ color: cm.ink, fontWeight: 600 }}>Together: </strong>}{window.cvDangerLine(results)}</p>
          )}
          {window.cvGuardrailLine && window.cvGuardrailLine(results) && (
            <p style={{ fontSize: 13, lineHeight: 1.5, color: cm.ink70, margin: '0 auto 12px', maxWidth: 300 }}>
              {window.cvGuardrailLine(results)}</p>
          )}
          {!(pair && window.cvNoteInside) && did}
          <window.CoverExamplesNote compact onFill={goQuiz} />
          <window.CoverHealthOpenNote params={params} compact onFill={goQuiz} />
          {window.CoverHelpNote && <window.CoverHelpNote results={results} compact onFill={goQuiz} />}
          {!(trying && trying.ids.length) && <window.CoverChangedNote params={params} setParams={setParams} compact />}
          {window.CoverScoreAlert && <window.CoverScoreAlert results={results} compact />}
          {window.CoverRetireNote && <window.CoverRetireNote warnings={retireWarnings} compact />}
          {window.CoverConflictNote && <window.CoverConflictNote params={params} compact onFill={goQuiz} />}
          {window.CoverScoreDetails && <window.CoverScoreDetails results={results} compact />}
          <p style={{ fontSize: 14, lineHeight: 1.55, color: cm.ink70, margin: '0 auto', maxWidth: 300,
            textWrap: 'pretty' }}>{dirty ? window.cvBlurb(plan, results, two) : 'These are example numbers, not yours yet. Enter your data and this fills in with your real plan.'}</p>
          {!dirty && (
            <button onClick={goQuiz} style={{ marginTop: 16, padding: '13px 22px', background: cm.ink,
              color: cm.paper, border: 'none', cursor: 'pointer', fontFamily: cm.body, fontSize: 11.5,
              letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 600 }}>
              Enter your data →</button>
          )}
        </div>

        {/* V20.12: right under the score, where a couple's are. They sat at the foot of the page before. */}
        {!listed && <section data-moves="" style={{ paddingBottom: 26, marginBottom: 24, borderBottom: `1px solid ${cm.rule}` }}>
          {/* V19.13 (Release 2a): dynamic count + honest empty state, matching desktop. */}
          <div style={{ ...mKick, marginBottom: 12 }}>
            {moveCards.length > 0
              ? (window.cvMovesTeaserTitle ? window.cvMovesTeaserTitle(moveCards.length) : 'Moves that buy better odds')
              : window.cvNoMoves(results.successRate).kicker}
          </div>
          {moveCards.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {trying && <div style={{ margin: '-10px 0 -8px' }}><window.TryHint t={trying} /></div>}
              {moveCards.map(l => trying ? (
                <window.TryCard key={l.id} t={trying} m={l}>
                  <span style={{ display: 'block', marginTop: 6 }}><span style={{ fontFamily: cm.display, fontSize: 32, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>{l.rate}%</span>{' '}<span style={{ fontSize: 15, fontWeight: 600, marginLeft: 4, color: window.cvSecondInk.green }}>+{l.delta}<span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}> points</span></span></span>
                </window.TryCard>
              ) : (
                <div key={l.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: 14, border: `1px solid ${cm.ink}`, background: cm.paperWarm, padding: '13px 15px' }}>
                  <div>
                    <div style={{ fontFamily: cm.display, fontSize: 17, lineHeight: 1.15 }}>{l.title}</div>
                    <div style={{ fontSize: 11.5, color: cm.ink70, marginTop: 2 }}>{l.detail}</div>
                  </div>
                  <div style={{ textAlign: 'right', flex: '0 0 auto' }}>
                    <div style={{ fontFamily: cm.display, fontSize: 26, color: cm.sage, lineHeight: 1 }}>+{l.delta}</div>
                    <div style={{ ...mKick, fontSize: 10 }}>{l.delta === 1 ? 'point' : 'points'}</div>
                  </div>
                </div>
              ))}
              {window.AllTogether && <window.AllTogether params={params} cards={moveCards} base={results.successRate} compact />}
            </div>
          ) : (
            <p style={{ fontSize: 13, lineHeight: 1.55, color: cm.ink70, textWrap: 'pretty' }}>
              {window.cvNoMoves(results.successRate).message}
            </p>
          )}
        </section>}
        {listed && <section data-moves="" style={{ paddingBottom: 26, marginBottom: 24, borderBottom: `1px solid ${cm.rule}` }}><window.TwoMoves two={two} compact trying={trying} all /></section>}
        {/* V20.7: details worth adding, by points, and what Compass filled in */}
        {window.ShortResults && <window.ShortResults params={params} setParams={setParams} results={results} compact goQuiz={goQuiz} two={pair ? two : null} onHold={trying && trying.ids.length ? trying.block : null} />}

        <MGlance params={params} results={results} />

        <section style={{ marginBottom: 26 }}>
          <div style={{ ...mKick, marginBottom: 10 }}>Who pays your bills</div>
          <p style={{ fontFamily: cm.display, fontSize: 19, lineHeight: 1.4, margin: '0 0 14px', color: cm.ink }}>
            {story.headline}
            <span style={{ display: 'block', fontFamily: cm.body, fontSize: 12.5, color: cm.ink70, marginTop: 6, lineHeight: 1.45 }}>{story.dollars}</span>
            {(window.cvPaycheckNote && window.cvPaycheckNote(params, results.paycheck.atAge))
              ? <span style={{ display: 'block', fontFamily: cm.body, fontSize: 12.5, color: cm.ink70,
                  marginTop: 6, lineHeight: 1.45 }}>{window.cvPaycheckNote(params, results.paycheck.atAge)}</span>
              : null}
          </p>
          <MPaycheck paycheck={window.cvInToday ? window.cvInToday(results.paycheck) : results.paycheck} uses={story.uses} />
          <p style={{ fontSize: 12.5, lineHeight: 1.55, color: cm.ink70, margin: '10px 0 0', textWrap: 'pretty' }}>{story.story}</p>
        </section>

        <MOutcomes results={results} />
        <window.CoverHealthCosts params={params} compact onFill={goQuiz} />
        <window.CoverWhatIf results={results} compact />

        {/* V19.4: mobile stays a two-screen companion — disclose what lives on desktop. */}
        <section style={{ marginTop: 26, paddingTop: 20, borderTop: `1px solid ${cm.rule}` }}>
          <p style={{ fontSize: 12, lineHeight: 1.55, color: cm.ink70, textWrap: 'pretty' }}>
            This phone view covers your results and your inputs. Two more screens live on a
            bigger screen: <strong style={{ color: cm.ink }}>Try Changes</strong>, where you can
            {trying ? ' move each dial by any amount' : ' test your own moves before committing to them'}, and <strong style={{ color: cm.ink }}>
            Charts</strong>, with the balance projection and year-by-year numbers.
          </p>
        </section>
        {trying && <window.TryPage t={trying} two={pair ? two : null} first={window.cvFirstOf(results)} offered={!listed ? moveCards : two.moves && !window.TwoScores.movesTitle(two).none ? two.moves : []} />}
        {trying && <window.TryHold t={trying} />}
      </div>
    );
  }

  // ── V19.15: the chapter wizard (Input Data) ───────────────────────────────
  // Same sessionStorage keys as desktop cover-inputs.jsx, so crossing the 769px
  // breakpoint keeps the reader on the same chapter.
  const CHAPTER_KEY = 'compassChapter';
  const VISITED_KEY = 'compassChaptersVisited';
  const CHAPTERS = () => window.CV_CHAPTERS || [];
  function loadChapter() {
    try { const n = parseInt(sessionStorage.getItem(CHAPTER_KEY), 10);
      if (n >= 0 && n < CHAPTERS().length) return n; } catch (e) {}
    return 0;
  }
  function loadVisited() {
    try { const v = JSON.parse(sessionStorage.getItem(VISITED_KEY) || '[]');
      if (Array.isArray(v)) return v.filter(n => Number.isInteger(n) && n >= 0 && n < CHAPTERS().length); } catch (e) {}
    return [];
  }
  function storeChapter(n, visited) {
    try { sessionStorage.setItem(CHAPTER_KEY, String(n));
      sessionStorage.setItem(VISITED_KEY, JSON.stringify(visited)); } catch (e) {}
  }

  function WizardView({ params, update, setParams, partner, hideReturning, adjustNote, onFinish, resultsReady, onShort }) {
    const chapters = CHAPTERS();
    // V19.22 (F9): settings that contradict each other, shown under the box to fix.
    const conflicts = window.PlanRefresh.findConflicts(params);
    const noteFor = k => window.PlanRefresh.conflictNote(conflicts, k);
    // V20.2: see cover-inputs.jsx.
    const lastAge = window.PlanRefresh.planEndAge(params);   // V20.3: see cover-inputs.jsx
    const partnerLastAge = Math.max(params.endAge, window.PlanRefresh.partnerAgeAtEnd(params));
    const [chapter, setChapter] = React.useState(loadChapter);
    const [visited, setVisited] = React.useState(loadVisited);
    const [sheet, setSheet] = React.useState(false);
    const scrollRef = React.useRef(null);

    const goTo = (i) => {
    if (window.NumericEntry.takeRejection()) return;   // V20.3: let them read why the number wasn't kept
      const next = Math.max(0, Math.min(chapters.length - 1, i));
      setVisited(prev => {
        const v = prev.includes(chapter) ? prev : [...prev, chapter];
        storeChapter(next, v);
        return v;
      });
      setChapter(next);
      setSheet(false);
    };
    // Scroll position resets to top on chapter change (handoff spec).
    React.useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [chapter]);
    window.useAimedBox(scrollRef);   // V20.3
    const plan = React.useContext(window.CvPlan);

    const finish = () => {
    if (window.NumericEntry.takeRejection()) return;   // V20.3: let them read why the number wasn't kept
      setVisited(prev => {
        const v = prev.includes(chapter) ? prev : [...prev, chapter];
        storeChapter(chapter, v);
        return v;
      });
      if (window._coverNav) window._coverNav('cover');
      // V19.20 (F3): the phone shell keeps its OWN record of the visible tab (set from
      // initialTab only at mount), so _coverNav alone changed the shell's screen but left this
      // tab on the wizard — the finish button did nothing. _coverNav still runs: it also clears
      // adjustNote / freshStart.
      if (onFinish) onFinish();
    };

    const ch = chapters[chapter];
    const last = chapter === chapters.length - 1;

    return (
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Progress bar */}
        <div style={{ height: 3, background: 'rgba(26,24,21,0.12)', flex: '0 0 auto' }}>
          <div style={{ height: 3, background: cm.ink,
            width: `${((chapter + 1) / chapters.length * 100).toFixed(1)}%`, transition: 'width 300ms' }} />
        </div>
        {/* Chapter bar — CONTENTS trigger opens the bottom sheet */}
        <button onClick={() => setSheet(true)} style={{ display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', padding: '0 20px', minHeight: 44, background: cm.paperWarm,
          border: 'none', borderBottom: `1px solid ${cm.rule}`, cursor: 'pointer', flex: '0 0 auto',
          fontFamily: cm.body, width: '100%' }}>
          <span style={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase',
            color: cm.ink70 }}>Chapter {chapter + 1} of {chapters.length}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10,
            letterSpacing: '0.14em', textTransform: 'uppercase', color: cm.ink, fontWeight: 600 }}>
            Contents <span style={{ fontSize: 9 }}>▾</span></span>
        </button>

        {/* Chapter body */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '24px 20px 16px', minHeight: 0 }}>
          {adjustNote && adjustNote.length > 0 && (
            <div style={{ marginBottom: 20, padding: '10px 12px', border: `1px solid ${cm.amber}`,
              background: cm.amberSoft, color: cm.ink, fontFamily: cm.body, fontSize: 12.5, lineHeight: 1.5 }}>
              {window.cvAdjustMessage(adjustNote)}
            </div>
          )}
          {!hideReturning && chapter === 0 && (
            <div style={{ marginBottom: 22 }}>
              <window.CoverSaveLoadCallout params={params} setParams={setParams}
                prompt="Returning? Load your saved plan instead of re-entering." primary="load" compact />
            </div>
          )}

          <h1 style={{ fontFamily: cm.display, fontSize: 30, lineHeight: 1.08, letterSpacing: '-0.01em',
            margin: '0 0 8px' }}>{ch.title}</h1>
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: cm.ink70, margin: '0 0 16px',
            textWrap: 'pretty' }}>{ch.blurb}</p>
          <div style={{ background: cm.paperWarm, border: `1px solid ${cm.rule}`, padding: '12px 16px',
            marginBottom: 26 }}>
            <div style={{ fontFamily: cm.body, fontSize: 10, letterSpacing: '0.18em',
              textTransform: 'uppercase', color: cm.ink70, marginBottom: 6 }}>Why we ask</div>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: cm.ink, textWrap: 'pretty' }}>{ch.why}</div>
          </div>

          {/* V19.17: shared privacy line (window.CV_PRIVACY_NOTE from cover-inputs.jsx) */}
          {chapter === 0 && (
            <p style={{ fontSize: 12.5, lineHeight: 1.55, color: cm.ink70,
              margin: '-12px 0 24px' }}>{window.CV_PRIVACY_NOTE}</p>
          )}

          {chapter === 0 && (
            <div style={{ marginBottom: 26 }}>
              <div style={{ fontFamily: cm.body, fontSize: 11, letterSpacing: '0.18em',
                textTransform: 'uppercase', color: cm.ink70, marginBottom: 10 }}>This plan is for</div>
              <MSegment value={partner} onChange={v => update('hasPartner', v)} />
              <div style={{ fontSize: 12, color: cm.ink70, marginTop: 8 }}>Partner fields appear in the chapters where they belong.</div>
            </div>
          )}

          {chapter === 0 && <window.ExampleLegend />}
          {/* ── Chapter 1 · The people (flat) ── */}
          {chapter === 0 && (<React.Fragment>
            <MStep ex="currentAge" field="currentAge" label="Your age" value={params.currentAge} onChange={v => update('currentAge', v)} min={20} max={85} />
            <MStep ex="retireAge" belowMin="Already retired? Compass can’t model that yet." field="retireAge" label="You retire at" value={params.retireAge} onChange={v => update('retireAge', v)} note={noteFor('retireAge')} min={params.currentAge + 1} max={80} />
            <MStep field="endAge" label="Plan to age" value={params.endAge} onChange={v => update('endAge', v)} min={params.retireAge + 1} max={110} />
            {partner && <MStep ex="spouseAge" field="spouseAge" label="Partner's age" value={params.spouseAge} onChange={v => update('spouseAge', v)} min={20} max={85} />}
            {partner && <MStep ex="spouseRetireAge" belowMin="Already retired? Use their age the year you retire." field="spouseRetireAge" label="Partner retires at" value={params.spouseRetireAge} onChange={v => update('spouseRetireAge', v)} note={noteFor('spouseRetireAge')} min={params.spouseAge + 1} max={80} />}
            {partner && params.spouseAge < params.currentAge && <MToggle field="coverPartner" label={'Cover your partner to ' + params.endAge + ' too'} value={params.coverPartner} onChange={v => update('coverPartner', v)}
              hint={params.coverPartner ? 'The plan runs until you\u2019re ' + lastAge + ' and your partner is ' + params.endAge + '.' : 'The plan ends when your partner is ' + window.PlanRefresh.partnerAgeAtEnd(params) + '.'} />}
          </React.Fragment>)}

          {/* ── Chapter 2 · What you've saved ── */}
          {chapter === 1 && (<React.Fragment>
            <MSub title="Accounts">
              <MStep ex="userPreTax" field="preTax" label={partner ? 'Your pre-tax (401k/IRA)' : 'Pre-tax (401k/IRA)'} value={params.userPreTax} step={10000} min={0} max={20000000} onChange={v => update('userPreTax', v)} format={money} />
              <MStep ex="userRoth" field="roth" label={partner ? 'Your Roth' : 'Roth'} value={params.userRoth} step={10000} min={0} max={20000000} onChange={v => update('userRoth', v)} format={money} />
              <MStep ex="taxable" field="taxable" label={partner ? 'Taxable (joint)' : 'Taxable'} value={params.taxable} step={10000} min={0} max={20000000} onChange={v => update('taxable', v)} format={money} />
              {partner && <MStep ex="spousePreTax" field="spousePreTax" label="Partner's pre-tax" value={params.spousePreTax} step={10000} min={0} max={20000000} onChange={v => update('spousePreTax', v)} format={money} />}
              {partner && <MStep ex="spouseRoth" field="spouseRoth" label="Partner's Roth" value={params.spouseRoth} step={10000} min={0} max={20000000} onChange={v => update('spouseRoth', v)} format={money} />}
            </MSub>
            {/* V20.0 (S4): Rule of 55, shown only to someone retiring at 54-59 with pre-tax savings. */}
            {((window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'user')) || (window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'spouse'))) && (
              <MSub title="Before 59&frac12;">
                {window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'user') && <MSelect field="rule55" label={partner ? 'Your employer plan, penalty-free after you leave?' : 'Employer plan, penalty-free after you leave?'} value={params.rule55} onChange={v => update('rule55', v)}
                  options={[{ v: 'all', label: 'Yes, all my pre-tax savings is in that plan' }, { v: 'part', label: 'Yes, part of it' }, { v: 'no', label: 'No' }, { v: 'unsure', label: 'I\u2019m not sure' }]} />}
                {window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'user') && params.rule55 === 'part' && <MStep field="rule55Amount" label="Amount in that plan" value={params.rule55Amount} step={10000} min={0} max={Math.max(0, params.userPreTax)} onChange={v => update('rule55Amount', v)} format={money} />}
                {window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'spouse') && <MSelect field="rule55" label="Partner's employer plan, penalty-free after leaving?" value={params.spouseRule55} onChange={v => update('spouseRule55', v)}
                  options={[{ v: 'all', label: 'Yes, all my pre-tax savings is in that plan' }, { v: 'part', label: 'Yes, part of it' }, { v: 'no', label: 'No' }, { v: 'unsure', label: 'I\u2019m not sure' }]} />}
                {window.MockEngine.rule55Relevant && window.MockEngine.rule55Relevant(params, 'spouse') && params.spouseRule55 === 'part' && <MStep field="rule55Amount" label="Amount in partner's plan" value={params.spouseRule55Amount} step={10000} min={0} max={Math.max(0, params.spousePreTax)} onChange={v => update('spouseRule55Amount', v)} format={money} />}
              </MSub>
            )}
            <MSub title="One-time windfall">
              <MToggle field="windfall" label="One-time windfall" value={params.enableWindfall} onChange={v => update('enableWindfall', v)} />
              {params.enableWindfall && <MStep field="windfallAmount" label="Amount" value={params.windfallAmount} step={10000} min={0} max={5000000} onChange={v => update('windfallAmount', v)} format={money} />}
              {params.enableWindfall && <MStep field="windfallAge" label="At age" value={params.windfallAge} min={params.currentAge} max={lastAge - 1} onChange={v => update('windfallAge', v)} note={noteFor('windfallAge')} />}
            </MSub>
          </React.Fragment>)}

          {/* ── Chapter 3 · Salary & contributions ── */}
          {chapter === 2 && (<React.Fragment>
            <MSub title="You">
              <MStep ex="salary" field="salary" label={partner ? 'Your salary' : 'Salary'} value={params.salary} step={5000} min={0} max={1000000} onChange={v => update('salary', v)} ask={window.cvAskMonthlyPay(params, 'salary', v => update('salary', v))} note={!(params.salary > 0) ? noteFor('retireAge') : undefined} format={money} />
              {params.salary > 0 && <MToggle field="jobNoSS" label="This job doesn't pay into Social Security" value={params.jobNoSS} onChange={v => update('jobNoSS', v)} />}
              <MStep field="salaryGrowth" label={partner ? 'Your expected annual pay increase' : 'Expected annual pay increase'} value={params.salaryGrowth} step={0.1} min={0} max={10} onChange={v => update('salaryGrowth', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MStep ex="savingsRate" field="savingsRate" label="Your contribution rate" value={params.savingsRate} min={0} max={60} precision={2} onChange={v => update('savingsRate', v)} suffix="%" />
              {params.currentAge >= 50 && <MStep field="priorYearWages" label="Your prior-year W-2 wages" value={params.priorYearWages} step={5000} min={0} max={1000000} onChange={v => update('priorYearWages', v)} format={money} />}
              <MStep field="employerContributionRate" label="Your employer adds" value={params.employerContributionRate} min={0} max={60} precision={2} onChange={v => update('employerContributionRate', v)} suffix="%" />
              <MSelect field="savingsDest" label="Your contributions go to" value={params.savingsDest} onChange={v => update('savingsDest', v)}
                options={[{ v: 'pretax', label: 'Pre-tax (401k/IRA)' }, { v: 'roth', label: 'Roth' }, { v: 'split', label: 'Split 50/50' }]} />
              {params.employerContributionRate > 0 && <MSelect field="employerContributionDest" label="Your employer contributions go to" value={params.employerContributionDest} onChange={v => update('employerContributionDest', v)}
                options={[{ v: 'pretax', label: 'Pre-tax (traditional)' }, { v: 'roth', label: 'Roth' }]} />}
            </MSub>
            {partner && (
              <MSub title="Your partner">
                <MStep ex="spouseSalary" field="spouseSalary" label="Partner's salary" value={params.spouseSalary} step={5000} min={0} max={1000000} onChange={v => update('spouseSalary', v)} ask={window.cvAskMonthlyPay(params, 'spouseSalary', v => update('spouseSalary', v))} note={!(params.spouseSalary > 0) ? noteFor('spouseRetireAge') : undefined} format={money} />
                {params.spouseSalary > 0 && <MToggle field="jobNoSS" label="Partner's job doesn't pay into Social Security" value={params.spouseJobNoSS} onChange={v => update('spouseJobNoSS', v)} />}
                <MStep field="spouseSalaryGrowth" label="Partner's expected annual pay increase" value={params.spouseSalaryGrowth} step={0.1} min={0} max={10} onChange={v => update('spouseSalaryGrowth', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
                <MStep ex="spouseSavingsRate" field="spouseSavingsRate" label="Partner's contribution rate" value={params.spouseSavingsRate} min={0} max={60} precision={2} onChange={v => update('spouseSavingsRate', v)} suffix="%" />
                {params.spouseAge >= 50 && <MStep field="spousePriorYearWages" label="Partner's prior-year W-2 wages" value={params.spousePriorYearWages} step={5000} min={0} max={1000000} onChange={v => update('spousePriorYearWages', v)} format={money} />}
                <MStep field="spouseEmployerContributionRate" label="Partner's employer adds" value={params.spouseEmployerContributionRate} min={0} max={60} precision={2} onChange={v => update('spouseEmployerContributionRate', v)} suffix="%" />
                <MSelect field="spouseSavingsDest" label="Partner's contributions go to" value={params.spouseSavingsDest} onChange={v => update('spouseSavingsDest', v)}
                  options={[{ v: 'pretax', label: 'Pre-tax (401k/IRA)' }, { v: 'roth', label: 'Roth' }, { v: 'split', label: 'Split 50/50' }]} />
                {params.spouseEmployerContributionRate > 0 && <MSelect field="spouseEmployerContributionDest" label="Partner's employer contributions go to" value={params.spouseEmployerContributionDest} onChange={v => update('spouseEmployerContributionDest', v)}
                  options={[{ v: 'pretax', label: 'Pre-tax (traditional)' }, { v: 'roth', label: 'Roth' }]} />}
              </MSub>
            )}
          </React.Fragment>)}

          {/* ── Chapter 4 · Spending ── */}
          {chapter === 3 && (<React.Fragment>
            <MSub title="Everyday spending">
              <MStep ex="spending" field="spending" label="Other spending / yr" value={params.spending} step={5000} min={10000} max={250000} onChange={v => update('spending', v)} format={money} ask={window.cvAskMonthlyYear(params, 'spending', 500, v => update('spending', v))} />
            </MSub>
            <MSub title="Healthcare">
              {/* V20.5: a cost for each person (retire-ui.jsx HealthCosts). The two boxes are for a plan that hasn’t answered yet. */}
              <window.HealthCosts params={params} setParams={setParams} compact boxes={<React.Fragment>
                {window.MockEngine.healthCosts(params).early.length > 0 && <MStep field="healthcare" label="Healthcare / yr to 65" value={params.healthcare} step={1000} min={0} max={60000} onChange={v => update('healthcare', v)} format={money} extra={<window.HealthKeep value={params.healthcare} two={partner} />} />}
                <MStep ex="healthcare65" field="healthcare65" label="Healthcare / yr from 65" value={params.healthcare65} step={1000} min={0} max={60000} onChange={v => update('healthcare65', v)} format={money}
                  note={window.cvHealth65Note(params.healthcare65)} extra={<window.HealthNeeds value={params.healthcare65} onUse={v => update('healthcare65', v)} />} />
              </React.Fragment>} />
            </MSub>
            <MSub title="Later-life changes">
              <MToggle field="spendingReduction" label="Spend less later in life" value={params.enableSpendingReduction} onChange={v => update('enableSpendingReduction', v)} />
              {params.enableSpendingReduction && <MStep field="spendingReductionAge" label="Slow-down age" value={params.spendingReductionAge} min={params.retireAge} max={lastAge} onChange={v => update('spendingReductionAge', v)} note={noteFor('spendingReductionAge')} />}
              {params.enableSpendingReduction && <MStep field="spendingReductionPercent" label="Cut spending by" value={params.spendingReductionPercent} min={0} max={60} onChange={v => update('spendingReductionPercent', v)} suffix="%" />}
            </MSub>
            <MSub title="Legacy goal & inflation">
              <MStep field="legacyGoal" label="Legacy goal" value={params.legacyGoal} step={25000} min={0} max={3000000} onChange={v => update('legacyGoal', v)} format={money} />
              <MStep field="inflation" label="Inflation" value={params.inflation} step={0.1} min={0} max={8} onChange={v => update('inflation', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
            </MSub>
          </React.Fragment>)}

          {/* ── Chapter 5 · Guaranteed income ── */}
          {chapter === 4 && (<React.Fragment>
            <MSub title="Social Security">
              <MStep ex="ssBenefit" field="ssBenefit" label={partner ? 'Your SS / yr (at 67)' : 'SS / yr (at 67)'} value={params.ssBenefit} step={1000} min={0} max={80000} onChange={v => update('ssBenefit', v)} format={v => '$' + v.toLocaleString()}
                  ask={window.cvAskMonthlySS(params, 'ssBenefit', v => update('ssBenefit', v))} hint={window.cvTopUpHint(params, 'ssBenefit')} />
              <MStep ex="ssClaimAge" field="ssClaimAge" label="You claim SS at" value={params.ssClaimAge} min={62} max={70} onChange={v => update('ssClaimAge', v)} />
              {partner && <MStep ex="spouseSS" field="spouseSS" label="Partner's SS / yr" value={params.spouseSS} step={1000} min={0} max={80000} onChange={v => update('spouseSS', v)} format={v => '$' + v.toLocaleString()}
                  ask={window.cvAskMonthlySS(params, 'spouseSS', v => update('spouseSS', v))} hint={window.cvTopUpHint(params, 'spouseSS')} />}
              {partner && <MStep ex="spouseClaimAge" field="spouseClaimAge" label="Partner claims at" value={params.spouseClaimAge} min={62} max={70} onChange={v => update('spouseClaimAge', v)} />}
            </MSub>
            <MSub title="Your pension">
              <MStep ex="pension" field="pension" label="Your pension / yr" value={params.pension} step={1000} min={0} max={200000} onChange={v => update('pension', v)} format={v => '$' + v.toLocaleString()} ask={window.cvAskMonthlyPension(params, 'pension', v => update('pension', v))} hint={window.PlanRefresh.pensionHint(params.pension, params, 'pension')} />
              {params.pension > 0 && <MStep ex="pensionStartAge" field="pensionStartAge" label="Your pension starts at" value={params.pensionStartAge} min={50} max={75} onChange={v => update('pensionStartAge', v)} hint={window.PlanRefresh.earlyPensionNote(params, 'user')} />}
              {params.pension > 0 && <MToggle field="pensionCOLA" label="Your pension has COLA" value={params.enablePensionCOLA} onChange={v => update('enablePensionCOLA', v)} />}
              {params.pension > 0 && window.PensionLeft && <window.PensionLeft params={params} mate={0} onChange={v => update('pensionLeft', v)} wide />}
            </MSub>
            {partner && (
              <MSub title="Partner's pension">
                <MStep ex="spousePension" field="spousePension" label="Partner's pension / yr" value={params.spousePension} step={1000} min={0} max={200000} onChange={v => update('spousePension', v)} format={v => '$' + v.toLocaleString()} ask={window.cvAskMonthlyPension(params, 'spousePension', v => update('spousePension', v))} hint={window.PlanRefresh.pensionHint(params.spousePension, params, 'spousePension')} />
                {params.spousePension > 0 && <MStep ex="spousePensionStartAge" field="spousePensionStartAge" label="Partner's pension starts at" value={params.spousePensionStartAge} min={50} max={75} onChange={v => update('spousePensionStartAge', v)} hint={window.PlanRefresh.earlyPensionNote(params, 'spouse')} />}
                {params.spousePension > 0 && <MToggle field="pensionCOLA" label="Partner's pension has COLA" value={params.enableSpousePensionCOLA} onChange={v => update('enableSpousePensionCOLA', v)} />}
                {params.spousePension > 0 && window.PensionLeft && <window.PensionLeft params={params} mate={1} onChange={v => update('spousePensionLeft', v)} wide />}
              </MSub>
            )}
            <MSub title="Part-time / other income">
              <MToggle field="partTime" label={partner ? 'Your part-time / other income' : 'Part-time / other income'} value={params.enablePartTime} onChange={v => update('enablePartTime', v)} />
              {params.enablePartTime && <MStep field="partTimeIncome" label="Your amount / yr" value={params.partTimeIncome} step={1000} min={0} max={200000} onChange={v => update('partTimeIncome', v)} format={v => '$' + v.toLocaleString()} />}
              {params.enablePartTime && params.partTimeIncome > 0 && <MSelect field="partTimeType" label="What kind of income?" value={params.partTimeType} onChange={v => update('partTimeType', v)}
                options={[{ v: 'work', label: 'Work pay (job, consulting)' }, { v: 'other', label: 'Pension, annuity or rental' }]} />}
              {params.enablePartTime && <MStep field="partTimeStartAge" label="From your age" value={params.partTimeStartAge} min={params.currentAge} max={lastAge} onChange={v => update('partTimeStartAge', v)} />}
              {params.enablePartTime && <MStep field="partTimeEndAge" label="To your age" value={params.partTimeEndAge} min={params.partTimeStartAge} max={lastAge} onChange={v => update('partTimeEndAge', v)} note={noteFor('partTimeEndAge')} hint={window.cvLifelongHint(params)} />}
              {!(params.pension > 0) && window.PensionLeft && <window.PensionLeft params={params} mate={0} onChange={v => update('pensionLeft', v)} wide />}
            </MSub>
            {partner && (
              <MSub title="Partner's part-time income">
                <MToggle field="partTime" label="Partner's part-time income" value={params.spouseEnablePartTime} onChange={v => update('spouseEnablePartTime', v)} />
                {params.spouseEnablePartTime && <MStep field="partTimeIncome" label="Partner's amount / yr" value={params.spousePartTimeIncome} step={1000} min={0} max={200000} onChange={v => update('spousePartTimeIncome', v)} format={v => '$' + v.toLocaleString()} />}
                {params.spouseEnablePartTime && params.spousePartTimeIncome > 0 && <MSelect field="partTimeType" label="What kind of income?" value={params.spousePartTimeType} onChange={v => update('spousePartTimeType', v)}
                  options={[{ v: 'work', label: 'Work pay (job, consulting)' }, { v: 'other', label: 'Pension, annuity or rental' }]} />}
                {params.spouseEnablePartTime && <MStep field="partTimeStartAge" label="From partner's age" value={params.spousePartTimeStartAge} min={params.spouseAge} max={partnerLastAge} onChange={v => update('spousePartTimeStartAge', v)} />}
                {params.spouseEnablePartTime && <MStep field="partTimeEndAge" label="To partner's age" value={params.spousePartTimeEndAge} min={params.spousePartTimeStartAge} max={partnerLastAge} onChange={v => update('spousePartTimeEndAge', v)} note={noteFor('spousePartTimeEndAge')} />}
                {!(params.spousePension > 0) && window.PensionLeft && <window.PensionLeft params={params} mate={1} onChange={v => update('spousePensionLeft', v)} wide />}
              </MSub>
            )}
          </React.Fragment>)}

          {/* ── Chapter 6 · Your home (flat) ── */}
          {chapter === 5 && (<React.Fragment>
            <MSelect field="housingType" label="Own or rent" value={params.housingType} onChange={v => update('housingType', v)}
              options={[{ v: 'own', label: 'Own your home' }, { v: 'rent', label: 'Rent' }]} />
            {params.housingType === 'own' && <MStep ex="mortgagePayment" field="mortgagePayment" label="House payment / mo" value={params.mortgagePayment} step={250} min={0} max={20000} onChange={v => update('mortgagePayment', v)} aboveMax="For a yearly payment, divide it by 12." ask={window.cvAskYearlyPayment(params, v => update('mortgagePayment', v))} format={v => '$' + v.toLocaleString()} />}
            {params.housingType === 'own' && params.mortgagePayment > 0 && <MSelect field="paymentIncludes" label="Does it include property tax and insurance?" value={params.paymentIncludes} onChange={v => update('paymentIncludes', v)} note={noteFor('paymentIncludes')} options={window.CV_PAYMENT_OPTIONS} />}
            {params.housingType === 'own' && params.mortgagePayment > 0 && <MStep ex="mortgageLastAge" field="mortgageLastAge" label="Mortgage paid off at" value={params.mortgageLastAge} min={params.currentAge} max={lastAge} onChange={v => update('mortgageLastAge', v)} note={noteFor('mortgageLastAge')} />}
            {params.housingType === 'own' && <MStep ex="propertyTax" field="propertyTax" label="Tax + home insurance / yr" value={params.propertyTax} step={500} min={0} max={60000} onChange={v => update('propertyTax', v)} note={noteFor('propertyTax') || window.PlanRefresh.homeCostNote(params.propertyTax) || undefined} hint={window.cvHousingHint(params)} ask={window.cvAskZeroHome(params)} format={v => '$' + v.toLocaleString()} />}
            {params.housingType === 'rent' && <MStep ex="monthlyRent" field="monthlyRent" label="Rent / mo" value={params.monthlyRent} step={250} min={0} max={20000} onChange={v => update('monthlyRent', v)} format={v => '$' + v.toLocaleString()} aboveMax="For a yearly rent, divide it by 12."
                  ask={window.cvAskYearlyRent(params, v => update('monthlyRent', v))} />}
          </React.Fragment>)}

          {/* ── Chapter 7 · Investments ── */}
          {chapter === 6 && (<React.Fragment>
            <MSub title="Mix today">
              <MStep field="stockAllocation" label="Stocks now" value={params.stockAllocation} min={0} max={100} onChange={v => update('stockAllocation', v)} suffix="%" />
            </MSub>
            <MSub title="Glide path">
              <MToggle field="glidePath" label="Glide path" value={params.enableGlidePath} onChange={v => update('enableGlidePath', v)} />
              {params.enableGlidePath && <MStep field="glidePathEndStock" label="Stocks by end" value={params.glidePathEndStock} min={0} max={100} onChange={v => update('glidePathEndStock', v)} suffix="%" />}
            </MSub>
            <MSub title="Roth conversions">
              <MToggle field="rothConversion" label="Roth conversions" value={params.enableRothConversion} onChange={v => update('enableRothConversion', v)} />
              {params.enableRothConversion && <MStep field="rothConversionAmount" label="Amount / yr" value={params.rothConversionAmount} step={5000} min={0} max={500000} onChange={v => update('rothConversionAmount', v)} format={v => '$' + v.toLocaleString()} />}
              {params.enableRothConversion && <MStep field="rothConversionStartAge" label="From age" value={params.rothConversionStartAge} min={params.currentAge} max={lastAge} onChange={v => update('rothConversionStartAge', v)} />}
              {params.enableRothConversion && <MStep field="rothConversionEndAge" label="To age" value={params.rothConversionEndAge} min={params.rothConversionStartAge} max={lastAge} onChange={v => update('rothConversionEndAge', v)} note={noteFor('rothConversionEndAge')} />}
            </MSub>
          </React.Fragment>)}

          {/* ── Chapter 8 · Fine-tuning ── */}
          {chapter === 7 && (<React.Fragment>
            <MSub title="Tax & residence">
              <MStep ex="stateTaxRate" field="stateTaxRate" label="State tax rate" value={params.stateTaxRate} step={0.5} precision={2} min={0} max={14} onChange={v => update('stateTaxRate', Math.round(v * 100) / 100)} format={window.cvTaxRate} suffix="%" />
              <MStep field="taxableGainRatio" label="Taxable account gain %" value={params.taxableGainRatio} step={5} min={0} max={100} onChange={v => update('taxableGainRatio', v)} suffix="%" />
              <MStep field="bracketGrowth" label="Tax bracket growth" value={params.bracketGrowth} step={0.1} min={0} max={5} onChange={v => update('bracketGrowth', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MToggle field="tcjaSunset" label="Assume higher future tax rates" value={params.enableTCJASunset} onChange={v => update('enableTCJASunset', v)} />
            </MSub>
            <MSub title="Market assumptions">
              <MStep field="healthcareInflation" label="Healthcare inflation" value={params.healthcareInflation} step={0.5} min={0} max={12} onChange={v => update('healthcareInflation', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MStep field="stockReturn" label="Stock return" value={params.stockReturn} step={0.1} min={3} max={12} onChange={v => update('stockReturn', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MStep field="bondReturn" label="Bond return" value={params.bondReturn} step={0.1} min={1} max={7} onChange={v => update('bondReturn', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MStep field="stockVol" label="Stock volatility" value={params.stockVol} min={8} max={30} onChange={v => update('stockVol', v)} suffix="%" />
              <MStep field="bondVol" label="Bond volatility" value={params.bondVol} step={0.5} min={1} max={15} onChange={v => update('bondVol', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />
              <MStep field="numPaths" label="Number of simulations" value={params.numPaths} step={500} min={500} max={10000} onChange={v => update('numPaths', v)} format={v => v.toLocaleString()} />
            </MSub>
            <MSub title="Strategy">
              <MToggle field="guardrails" label="Spending guardrails" value={params.enableGuardrails} onChange={v => update('enableGuardrails', v)} />
              {params.enableGuardrails && <MStep field="guardrailCeiling" label="Ceiling (cut above)" value={params.guardrailCeiling} step={0.5} min={1} max={12} onChange={v => update('guardrailCeiling', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" />}
              {params.enableGuardrails && <MStep field="guardrailFloor" label="Win back trims below" value={params.guardrailFloor} step={0.5} min={1} max={12} onChange={v => update('guardrailFloor', Math.round(v * 10) / 10)} format={v => v.toFixed(1)} suffix="%" note={noteFor('guardrailFloor')} />}
              {params.enableGuardrails && <MStep field="guardrailAdjustment" label="Adjustment size" value={params.guardrailAdjustment} step={1} min={1} max={30} onChange={v => update('guardrailAdjustment', v)} suffix="%" />}
              {params.enableGuardrails && <MStep field="guardrailMinSpending" label="Never cut spending below" value={params.guardrailMinSpending} step={5} min={50} max={100} onChange={v => update('guardrailMinSpending', v)} suffix="%" />}
            </MSub>
          </React.Fragment>)}

          {ch.note && (
            <div style={{ fontSize: 12, lineHeight: 1.5, color: cm.ink70, marginBottom: 16,
              textWrap: 'pretty' }}>{ch.note}</div>
          )}
        </div>

        {/* Sticky footer */}
        <div style={{ borderTop: `1px solid ${cm.rule}`, padding: '12px 20px 20px', flex: '0 0 auto',
          background: cm.paper }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button type="button" onClick={() => goTo(chapter - 1)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: cm.body,
                fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: cm.ink70,
                padding: 0, minHeight: 44, flex: '0 0 auto',
                visibility: chapter === 0 ? 'hidden' : 'visible' }}>← Back</button>
            {/* V20.2: once a plan has been finished, Results is one tap from any chapter. Save is in the header. */}
            {/* V20.4: on a much-enlarged page it steps aside (index.html); the Results tab above does the same. */}
            {resultsReady && !last && <button type="button" onClick={finish} className="cv-roomy"
              style={{ flex: '1 1 0', minHeight: 48, padding: '0 10px', background: 'transparent', color: cm.ink,
                border: `1px solid ${cm.ink}`, cursor: 'pointer', fontFamily: cm.body, fontSize: 11,
                letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, whiteSpace: 'nowrap' }}>See results</button>}
            <button type="button" onClick={() => (last ? finish() : goTo(chapter + 1))}
              style={{ flex: '1 1 0', minHeight: 48, padding: '0 10px', background: cm.ink, color: cm.paper,
                border: 'none', cursor: 'pointer', fontFamily: cm.body, fontSize: 11,
                letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600 }}>
              {last ? 'See your results →' : resultsReady ? 'Next →' : <span>Next<span className="cv-roomy">: {chapters[chapter + 1].title}</span> →</span>}</button>
          </div>
        </div>

        {/* Contents bottom sheet */}
        {sheet && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 40, display: 'flex',
            flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div onClick={() => setSheet(false)} style={{ position: 'absolute', inset: 0,
              background: 'rgba(26,24,21,0.4)' }} />
            <div style={{ position: 'relative', background: cm.paper, borderTop: `1px solid ${cm.ink}`,
              maxHeight: '78%', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px 10px', flex: '0 0 auto' }}>
                <span style={{ fontFamily: cm.body, fontSize: 11, letterSpacing: '0.18em',
                  textTransform: 'uppercase', color: cm.ink70 }}>Chapters</span>
                <button onClick={() => setSheet(false)} style={{ background: 'transparent', border: 'none',
                  cursor: 'pointer', fontFamily: cm.body, fontSize: 11, letterSpacing: '0.12em',
                  textTransform: 'uppercase', color: cm.ink, fontWeight: 600, minHeight: 44,
                  padding: '0 4px' }}>Close ✕</button>
              </div>
              <div style={{ overflowY: 'auto', paddingBottom: 20 }}>
                {chapters.map((c, i) => {
                  const current = i === chapter;
                  const seen = visited.includes(i) && !current, toGo = seen ? window.cvChapterLeft(plan, i) : 0, done = seen && !toGo;   // V20.3
                  return (
                    <button key={c.title} onClick={() => goTo(i)}
                      aria-current={current ? 'step' : undefined}
                      style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%',
                        minHeight: 48, padding: '0 20px', background: current ? cm.paperWarm : 'transparent',
                        border: 'none', borderLeft: `3px solid ${current ? cm.ink : 'transparent'}`,
                        cursor: 'pointer', textAlign: 'left', fontFamily: cm.body }}>
                      <span style={{ fontFamily: cm.display, fontSize: 14, width: 20, flex: '0 0 auto',
                        color: done ? cm.sageInk : cm.ink50 }}>{done ? '✓' : String(i + 1).padStart(2, '0')}</span>
                      <span style={{ fontFamily: cm.display, fontSize: 18,
                        color: current ? cm.ink : cm.ink70 }}>{c.title}</span>
                      {toGo > 0 && <span style={{ marginLeft: 'auto', fontSize: 13, color: cm.clay, whiteSpace: 'nowrap' }}>{toGo} left</span>}
                    </button>
                  );
                })}
                {/* V20.7: back to the five short steps. Same plan, same answers. */}
                {onShort && <button type="button" onClick={() => onShort(chapter)} style={{ margin: '6px 20px 0', padding: 0, minHeight: 44, background: 'none', border: 'none', cursor: 'pointer',
                  fontFamily: cm.body, fontSize: 15, fontWeight: 600, color: cm.ink, textDecoration: 'underline', textUnderlineOffset: 3 }}>See the short version</button>}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // V20.7: My numbers on the phone: the short path or the eight chapters (short-start.jsx).
  function MNumbers(props) {
    const [view, swap] = window.useNumbersView(props.params);
    return view === 'short'
      ? <window.ShortNumbers params={props.params} setParams={props.setParams} compact onFinish={props.onFinish} resultsReady={props.resultsReady} adjustNote={props.adjustNote} freshStart={props.hideReturning} onEvery={(i) => swap('all', i)} />
      : <WizardView {...props} onShort={(i) => swap('short', i)} />;
  }

  // ── Shell ─────────────────────────────────────────────────────────────────
  function CoverMobile(props) {
    props = props || {};
    const [tab, setTab] = React.useState(props.initialTab || 'cover');
    // V19.1: suppress the "Returning? Load your saved plan" callout only for the one
    // visit right after Welcome → "Start a new plan" (props.freshStart).
    const [suppressReturning, setSuppressReturning] = React.useState(!!props.freshStart);
    React.useEffect(() => { if (tab !== 'quiz' && suppressReturning) setSuppressReturning(false); }, [tab]);
    // V19.9 (A6): report the active tab up to the shared shell `screen` so crossing the
    // desktop/mobile breakpoint keeps the same screen.
    React.useEffect(() => { if (props.onTabChange) props.onTabChange(tab); }, [tab]);
    const [localParams, setLocalParams] = React.useState(ME.DEFAULTS); const params = props.params || localParams; const setParams = props.setParams || setLocalParams;
    // V19.15: results are computed only for the Results screen — the wizard never shows
    // a score (that's the point of the redesign), so entry keystrokes skip the simulation.
    const baseResults = React.useMemo(() => (tab === 'cover' ? ME.compute(params) : null), [tab, params]);
    const results = window.useResultsExtras(params, baseResults);   // V20.0 (S6): background checks fill in
    const update = (k, v) => setParams(p => ({ ...p, [k]: v }));
    const vc = results ? (results.verdict === 'green' ? cm.sage : results.verdict === 'yellow' ? cm.amber
      : results.verdict === 'orange' ? cm.rust : cm.clay) : cm.ink;
    const trying = window.usePhoneTry ? window.usePhoneTry({ params, setParams, kept: props.tried, setKept: props.onTry }) : null;   // V20.12: a suggestion being tried (phone-try.jsx)
    const partner = params.hasPartner;
    const dirty = JSON.stringify(params) !== JSON.stringify(ME.DEFAULTS);

    return (
      <div style={{ width: '100%', height: '100%', background: cm.paper, color: cm.ink,
        fontFamily: cm.body, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* V20.2: the same two names and the same outlined switch as desktop (window.CoverTabs), full width and
            44px tall. The old "Step 1 / Step 2" row was 10px text that read as a caption. */}
        <header style={{ padding: '8px 20px 12px', borderBottom: `1px solid ${cm.ink}`, flex: '0 0 auto' }}>
          <div className="cv-tiny-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px 12px', minHeight: 44, marginBottom: 4 }}>
            <div style={{ fontFamily: cm.display, fontSize: 22, lineHeight: 1 }}>Compass</div>
            {tab === 'quiz'
              ? <window.CoverSaveCompact params={params} setParams={setParams} compact saveOnly />
              : <span style={{ fontFamily: cm.body, fontSize: 9, letterSpacing: '0.14em',
                  textTransform: 'uppercase', color: cm.ink70 }}>No. 6 · January 2027</span>}
          </div>
          <window.CoverTabs tabs={window.CV_TABS.slice(0, 2)} active={tab} onSelect={setTab} stretch />
        </header>
        {trying && <window.TryStrip t={trying} tab={tab} onBack={() => setTab('cover')} />}

        {tab === 'cover'
          ? <main style={{ flex: 1, position: 'relative', overflowY: 'auto', overflowX: 'hidden' }}>
              <CoverView results={results} vc={vc} partner={partner} dirty={dirty}
                goQuiz={() => setTab('quiz')} params={params} setParams={setParams}
                retireWarnings={props.retireWarnings} trying={trying} />
            </main>
          : <MNumbers params={params} update={update} setParams={setParams} partner={partner}
              hideReturning={suppressReturning} adjustNote={props.adjustNote} resultsReady={props.resultsReady}
              onFinish={() => setTab('cover')} />}
        {trying && <window.TryFlash t={trying} />}
      </div>
    );
  }

  window.CoverMobile = CoverMobile;
})();
