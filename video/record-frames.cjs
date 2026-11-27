const { record } = require('/tmp/record-frames.cjs');
(async () => {
  const n = await record({
    url: 'https://klar-hybrid-ai.vercel.app/',
    outDir: 'work/frames',
    fps: 8,
    setup: async (pg) => {
      await pg.evaluate(() => localStorage.removeItem('klar.entries.v1'));
      await pg.reload({ waitUntil: 'networkidle0' });
    },
    script: async (pg, cap, sleep) => {
      await cap('Live app at klar-hybrid-ai.vercel.app — a private-first ledger. AI where it belongs.');
      await sleep(3500);
      const captureBtn = await pg.$('button[data-view="capture"]');
      if (captureBtn) await captureBtn.click();
      await sleep(800);
      await cap('Type a messy payment note. Klar extracts vendor, amount, date and category for review.');
      await sleep(800);
      const note = await pg.$('#note');
      if (note) await note.type('Canva Pro annual, 1.499.000 IDR, paid 12 Nov 2026', { delay: 28 });
      await sleep(600);
      await cap('On this recorder Gemini Nano is unavailable, so the read uses the cloud fallback — and the badge will say so.');
      await pg.click('#read');
      // Wait for the review form (fields are no longer auto-saved)
      for (let i = 0; i < 24; i++) {
        const ready = await pg.evaluate(() => document.body.innerText.includes('Review this entry') || document.querySelector('#save-entry'));
        if (ready) break;
        await sleep(500);
      }
      await sleep(1500);
      await cap('Cloud fallback demonstrated in this recording. On-device inference was not shown. Review the fields, then save.');
      const save = await pg.$('#save-entry');
      if (save) await save.click();
      await sleep(2500);
      await cap('The saved ledger stays in the browser. The badge shows Cloud fallback, not on-device.');
      await sleep(3500);
      const insights = await pg.$('button[data-view="insights"]');
      if (insights) await insights.click();
      await sleep(800);
      await cap('Insights are computed from local entries. Amounts are not written to Firestore.');
      await sleep(3500);
    },
  });
  console.log('frames', n);
})();
