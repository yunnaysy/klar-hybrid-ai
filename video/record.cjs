const p = require('/tmp/pp/node_modules/puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1280, height: 720 });
  await pg.goto('https://klar-hybrid-ai.vercel.app/', { waitUntil: 'networkidle0', timeout: 60000 });
  await sleep(800);
  // Fresh ledger for a clean demo
  await pg.evaluate(() => localStorage.removeItem('klar.entries.v1'));
  await pg.reload({ waitUntil: 'networkidle0' });
  await sleep(600);
  await pg.addStyleTag({ content: '#capbar{position:fixed;z-index:99;left:50%;bottom:18px;transform:translateX(-50%);max-width:1100px;background:rgba(28,25,23,.92);color:#fff;padding:12px 26px;border-radius:999px;font:600 18px/1.4 "Instrument Sans",system-ui,sans-serif;text-align:center;pointer-events:none}' });
  const cap = async (t) => {
    await pg.evaluate((t) => {
      let c = document.getElementById('capbar');
      if (!c) { c = document.createElement('div'); c.id = 'capbar'; document.body.append(c); }
      c.textContent = t;
    }, t);
  };
  const rec = await pg.screencast({ path: 'work/live.mp4', fps: 25 });
  await cap('Live app at klar-hybrid-ai.vercel.app — a privacy-first ledger for freelancers');
  await sleep(4000);
  const captureBtn = await pg.$('button[data-view="capture"]');
  if (captureBtn) await captureBtn.click();
  await sleep(1000);
  await cap('Type a messy payment note. Klar will extract the vendor, amount, date and category.');
  await sleep(1500);
  const note = await pg.$('#note');
  if (note) await note.type('Canva Pro annual, 1.499.000 IDR, paid 12 Nov 2026', { delay: 28 });
  await sleep(800);
  await cap('On this recorder Gemini Nano is unavailable, so the read uses the cloud fallback — and the badge will say so.');
  await pg.click('#read');
  await sleep(10000);
  await cap('The entry is saved in the browser only. The badge shows Cloud fallback, not on-device.');
  await sleep(4500);
  const insights = await pg.$('button[data-view="insights"]');
  if (insights) await insights.click();
  await sleep(800);
  await cap('Insights stay on this device. Amounts are not written to Firestore.');
  await sleep(4000);
  await rec.stop();
  await b.close();
})();
