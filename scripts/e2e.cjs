const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.env.BASE || 'http://localhost:4173/';
const LANG = process.env.LANG_ || 'en';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
const OUT = process.env.OUT || '/tmp/shots2';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, geolocation: { latitude: 9.0, longitude: 38.78 }, permissions: ['geolocation'] });
  await ctx.addInitScript((l) => { if (!localStorage.getItem('egeza-lang')) localStorage.setItem('egeza-lang', JSON.stringify({ state: { lang: l }, version: 0 })); }, LANG);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const leftovers = new Set();
  const scan = async () => {
    if (LANG === 'en') return;
    const texts = await p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const s = n.textContent.trim(); if (s && n.parentElement.offsetParent !== null) out.push(s); } document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(e => out.push(e.placeholder)); return out; });
    const allow = /Luna|Solomon|Abel|Girma|Hanna|Bekele|Yonas|Alemu|Meron|ETB|telebirr|CBE Birr|Chapa|Egeza|Addis|Bole|Piassa|Kazanchis|Sarbet|CMC|Merkato|Atlas|Medhanialem|HQ|GPS|SMS|APK|Share|Add to Home Screen|English|Afaan Oromoo|^EN$|^OM$/;
    for (const s of texts) if (/[A-Za-z]{3,}/.test(s.replace(/\{[^}]*\}/g, '')) && !allow.test(s)) leftovers.add(s.slice(0, 80));
  };
  const shot = async n => { await p.waitForTimeout(350); await scan(); await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: !!process.env.FULL }); };
  const tr = async (en) => (await p.evaluate(([en]) => en, [en]));
  // Overflow check
  const overflow = async (n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o > 1) errs.push(`horizontal overflow ${o}px on ${n}`); };
  await p.goto(BASE); await shot('01-welcome'); await overflow('welcome');
  await p.locator('.option').first().click(); await shot('02-explore'); await overflow('explore');
  await p.goto(BASE + '#/post'); await p.waitForTimeout(300); await p.locator('.option').first().click();
  await p.fill('input.input', 'Wash windows of 3 rooms'); await shot('03-post1'); await overflow('post1');
  await p.locator('.sticky-actions .btn.primary').click(); await shot('03b-post2'); await p.locator('.sticky-actions .btn.primary').click();
  await p.locator('.chips .chip, .row .chip').nth(1).click(); await shot('04-post3'); await overflow('post3');
  await p.locator('.sticky-actions .btn.primary').click(); await p.waitForTimeout(1600); await shot('05-posted');
  await p.goto(BASE + '#/task/task_shelves'); await shot('06-task-offers'); await overflow('task');
  await p.locator('.card .btn.primary.sm').first().click(); await shot('07-accepted');
  await p.goto(BASE + '#/task/task_laptop'); await shot('08-review');
  const sw = async (id) => { await p.evaluate((id) => { const s = JSON.parse(localStorage['egeza-v2']); s.state.meId = id; localStorage['egeza-v2'] = JSON.stringify(s); }, id); await p.reload(); await p.waitForTimeout(300); };
  await p.goto(BASE + '#/task/task_clean'); await sw('u_hanna');
  await p.locator('.sticky-actions .btn.primary').click();
  await p.setInputFiles('input[type=file]', 'public/icons/icon-512.png');
  await p.fill('.sheet textarea', 'Cleaned all rooms, kitchen and windows.');
  await p.locator('.sheet .option').click(); await p.waitForTimeout(800); await shot('09-complete-sheet');
  await p.locator('.sheet .btn.primary').click(); await shot('10-pending');
  await sw('u_luna'); await p.locator('.sticky-actions .btn.danger').first().click();
  await p.locator('.sheet .option').nth(1).click(); await p.fill('.sheet textarea', 'Windows still have streaks and the balcony was skipped.');
  await p.locator('.sheet .btn.danger').click(); await shot('11-dispute-t1'); await overflow('dispute');
  await p.locator('.btn.outline.sm').first().click(); await p.locator('.chip').nth(2).click();
  await p.fill('.composer input.input', 'Can we split since the balcony was not done?'); await p.keyboard.press('Enter'); await shot('12-dispute-t2');
  await sw('u_hanna'); await p.locator('.card .btn.primary.sm').first().click(); await shot('13-resolved');
  for (const [n, r] of [['14-wallet', 'wallet'], ['15-my', 'my'], ['16-inbox', 'inbox'], ['17-chat', 'chat/task_clean'], ['18-account', 'me'], ['19-notifications', 'notifications'], ['20-profile', 'user/u_abel']]) { await p.goto(BASE + '#/' + r); await shot(n); await overflow(n); }
  // Access control in the UI
  await sw('u_abel'); await p.goto(BASE + '#/chat/task_clean'); await p.waitForTimeout(300);
  if (await p.locator('.composer').count()) errs.push('outsider can open private chat');
  await p.goto(BASE + '#/support'); await p.waitForTimeout(300); if (await p.locator('a[href^="#/dispute/"]').count()) errs.push('non-support sees support desk');
  await sw('u_support'); await p.goto(BASE + '#/support'); await shot('21-support');
  console.log('ERRORS', JSON.stringify(errs));
  if (LANG !== 'en') console.log('UNTRANSLATED', JSON.stringify([...leftovers], null, 0));
  await b.close();
})().catch(e => { console.error('CRASH', e.message.split('\n')[0]); process.exit(1); });
