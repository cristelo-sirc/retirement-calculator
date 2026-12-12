// F3f browser check: switch 01 -> 05 -> 01 fast while background checks are delayed.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const R=require('path').join(__dirname,'..','tests','fixtures','audit-v19.22')+'/'; // serve the repo on :8766 first
(async () => {
  const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport:{width:1440,height:1000} }); const pg = await ctx.newPage(); const errs=[];
  pg.on('pageerror', e=>errs.push(e.message));
  const p01=JSON.parse(require('fs').readFileSync(R+'01-staggered.json')).params;
  await pg.addInitScript(p => {
    if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('compassParams', JSON.stringify(p)); localStorage.setItem('compassParamsPreV20','{}'); sessionStorage.setItem('seeded','1'); }
    window.__delay = 0; window.__fail = 0;
    const iv = setInterval(() => { const ME = window.MockEngine; if (ME && ME.extrasAsync && !ME.__wrapped) { const orig = ME.extrasAsync; ME.__wrapped = true;
      ME.extrasAsync = (params, base, onDone) => orig(params, base, (ex) => { const d = window.__delay; if (window.__fail > 0) { window.__fail--; ex = null; } setTimeout(() => onDone(ex), d); }); clearInterval(iv); } }, 20);
  }, p01);
  await pg.goto('http://localhost:8766/index.html'); await pg.waitForTimeout(2500);
  await pg.getByText(/still right/).first().click();
  const safeTxt = () => pg.evaluate(() => { const els=[...document.querySelectorAll('div')].filter(d=>d.textContent.trim()==='Safe to spend'); const box=els[0]&&els[0].parentElement; return box?box.textContent:''; });
  const horizon = () => pg.evaluate(() => (document.body.innerText.match(/Ages \d+–\d+/)||[''])[0]);
  for (let i=0;i<40;i++){ await pg.waitForTimeout(500); if(/\$47k/.test(await safeTxt())) break; }
  console.log('01 confirmed:', await safeTxt());
  // delay background answers by 6s, then load 05 and come back to 01 before 05's answer lands
  await pg.evaluate(() => { window.__delay = 6000; });
  const load = async (f) => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.getByRole('button', { name: /Load ↑/ }).click()]); await fc.setFiles(R+f); };
  await load('05-retire-55.json');
  let bad=0, samples=[];
  const t0=Date.now(); while (Date.now()-t0<3000) { const h=await horizon(), s=await safeTxt(); samples.push(h+' | '+s.slice(0,40)); if (h==='Ages 54–100' && /\$47k/.test(s)) bad++; await pg.waitForTimeout(60); }
  await load('01-staggered.json');
  const t1=Date.now(); while (Date.now()-t1<9000) { const h=await horizon(), s=await safeTxt(); samples.push(h+' | '+s.slice(0,40)); if (h!=='Ages 54–100' && /\$132k/.test(s)) bad++; if (h==='Ages 54–100' && /\$47k/.test(s)) bad++; await pg.waitForTimeout(60); }
  console.log('01 final:', await safeTxt());
  // error then retry: first answer fails, retry succeeds
  await pg.evaluate(() => { window.__delay = 0; window.__fail = 1; });
  await load('05-retire-55.json'); await pg.waitForTimeout(12000); console.log('05 after one failure (retry):', await safeTxt());
  await pg.evaluate(() => { window.__fail = 2; }); await load('01-staggered.json'); await pg.waitForTimeout(8000); console.log('01 after two failures:', await safeTxt());
  console.log('stale/crossed figures seen:', bad, 'samples', samples.length, 'distinct', [...new Set(samples)].join(' || ').slice(0,600));
  console.log('errors', errs);
  await b.close();
})();
