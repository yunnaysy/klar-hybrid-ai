const p = require('/tmp/pp/node_modules/puppeteer-core');
const css = `*{box-sizing:border-box}body{margin:0;width:1280px;height:720px;background:#F7F6F3;color:#1C1917;font:20px/1.5 "Instrument Sans",ui-sans-serif,system-ui,sans-serif;position:relative;overflow:hidden}
.bg i{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55}
.bg i:nth-child(1){width:420px;height:420px;left:-100px;top:60px;background:#e5e7eb}
.bg i:nth-child(2){width:380px;height:380px;right:-80px;top:0;background:#dbe3ec}
.bg i:nth-child(3){width:420px;height:420px;left:40%;top:420px;background:#eceff3}
.wrap{position:relative;padding:64px 80px}
.pill{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:6px 16px;border:1px solid rgba(28,25,23,.12);border-radius:999px;background:rgba(255,255,255,.7)}
h1{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:64px;line-height:1.05;letter-spacing:-.03em;margin:22px 0 18px}
h2{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:42px;letter-spacing:-.02em;margin:18px 0 22px}
p.l{font-size:24px;color:#44403c;max-width:920px;margin:0 0 10px}
.glass{background:rgba(255,255,255,.7);border:1px solid rgba(28,25,23,.1);border-radius:28px;box-shadow:0 18px 40px -24px rgba(28,25,23,.3);padding:26px 30px}
ul{margin:0;padding-left:26px}li{margin:10px 0;font-size:22px;color:#292524}`;
const wrap = (inner) => `<style>${css}</style><link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;600&family=Instrument+Serif&display=swap" rel="stylesheet"><div class=bg><i></i><i></i><i></i></div><div class=wrap>${inner}</div>`;
const cards = {
  '01-title': wrap(`<span class=pill>#BuildHybridAI 2026 · Best Web / Chrome</span><h1>Klar</h1><p class=l>A private-first ledger. AI where it belongs.<br>Your saved ledger stays in the browser. Extraction is on-device when Gemini Nano is available, otherwise the cloud fallback.</p>`),
  '02-why': wrap(`<span class=pill>Why hybrid</span><h2>A ledger, not a chatbot</h2><div class=glass><ul><li>Review vendor, amount, date and category before saving.</li><li>Firebase AI Logic prefers Gemini Nano on Chrome, then a cloud Gemini model.</li><li>Every extraction shows the real inference source.</li></ul></div>`),
  '03-honest': wrap(`<span class=pill>What this recording is</span><h2>A live capture on this machine</h2><div class=glass><ul><li>This is a screen recording of klar-hybrid-ai.vercel.app.</li><li>On this Linux recorder, Gemini Nano is not available (enterprise policy), so this recording demonstrates the cloud fallback only.</li><li>On-device inference was not demonstrated here, and a cloud result is never labelled on-device.</li></ul></div>`),
  '04-end': wrap(`<span class=pill>Links</span><h1>Klar</h1><p class=l><b>Live app:</b> klar-hybrid-ai.vercel.app</p><p class=l><b>Code:</b> github.com/yunnaysy/klar-hybrid-ai (Apache-2.0)</p><p class=l style="color:#78716c;font-size:20px;margin-top:26px">#BuildHybridAI 2026 · Firebase AI Logic hybrid inference</p>`),
};
(async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1280, height: 720 });
  for (const [k, v] of Object.entries(cards)) {
    await pg.setContent(v, { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 400));
    await pg.screenshot({ path: `work/card-${k}.png` });
  }
  await b.close();
})();
