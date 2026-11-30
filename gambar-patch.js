/* gambar-patch.js - Joy Corp
   Mesin gambar: hanya Hugging Face (token hf_...). Pollinations dihapus.
   Gambar gagal tidak disimpan dan QC otomatis menolak produk. */
(function () {
  const HF_MODELS = [
    'black-forest-labs/FLUX.1-schnell',
    'stabilityai/stable-diffusion-3-medium-diffusers'
  ];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const hfKey = () => {
    const k = S.keys.find(x => x.key && x.key.startsWith('hf_'));
    return k ? k.key : '';
  };
  const toData = b => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(b);
  });

  async function hfImage(prompt) {
    const key = hfKey();
    if (!key) throw new Error('Token Hugging Face (hf_...) belum ditambahkan');
    let last = '';
    for (const m of HF_MODELS) {
      try {
        const r = await fetch('https://router.huggingface.co/hf-inference/models/' + m, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ inputs: prompt })
        });
        const ct = r.headers.get('content-type') || '';
        if (r.ok && ct.startsWith('image/')) {
          const b = await r.blob();
          if (b.size > 20000) return toData(b);
        }
        last = m + ': ' + r.status;
      } catch (err) {
        last = m + ': ' + err.message;
      }
    }
    throw new Error(last);
  }

  // Pindah otomatis ke API lain kalau satu API kena batas / habis kuota / gagal
  const origAi = ai;
  const isLimit = m => /rate limit|quota|exceed|429|402|resource.?exhausted|too many|credit|limit/i.test(m);
  window.ai = async function (...a) {
    let lastErr;
    for (let round = 0; round < 3; round++) {
      const now = Date.now();
      const ready = S.keys.filter(k => k.key && !(k.cool > now));
      ready.sort((x, y) => (y.on ? 1 : 0) - (x.on ? 1 : 0) || (prov(x) === 'hf') - (prov(y) === 'hf'));
      if (!ready.length) {
        const next = Math.min(...S.keys.map(k => k.cool || 0));
        const w = Math.min(Math.max(next - now, 2000), 70000);
        notify('Semua API sedang penuh, menunggu ' + Math.ceil(w / 1000) + ' detik...');
        await sleep(w);
        continue;
      }
      for (const k of ready) {
        S.keys.forEach(x => { x.on = x === k ? 1 : 0; });
        try {
          return await origAi(...a);
        } catch (err) {
          lastErr = err;
          const msg = String(err.message || err);
          const m = /try again in ([\d.]+)\s*(ms|s)/i.exec(msg);
          const w = m ? (m[2].toLowerCase() === 'ms' ? +m[1] : +m[1] * 1000) + 1500 : (isLimit(msg) ? 60000 : 600000);
          k.cool = Date.now() + w;
          save();
          notify('API ' + prov(k).toUpperCase() + ' penuh/gagal, pindah ke API lain...');
        }
      }
    }
    throw lastErr || new Error('Semua API gagal.');
  };

  const origMake = make;
  window.make = async function (p) {
    if (p.type !== 'foto') return origMake(p);
    const n = Math.min(Math.max(+p.qty || 1, 1), 12);
    const ctx = `Title: ${p.title}\nPrice: $${p.price}\nGoal: ${p.why}\n${p.note ? 'Revision note: ' + p.note : ''}`;
    const raw = await ai(
      `${ctx}\nSOP: ${S.sf || SF}\nCreate ${n} distinct stock photo prompts (no real people faces, no text, no brand logos), a 2-sentence English buyer-benefit description, and 15 English keywords. Reply JSON only: {"prompts":["..."],"desc":"...","keywords":["..."]}`,
      'You create clean commercial visual prompts.',
      1100
    );
    const j = parseJsonSafe(raw);
    const pr = (Array.isArray(j.prompts) ? j.prompts : []).map(String).slice(0, n);
    p.pr = pr.length ? pr : [`${p.title} clean studio composition, natural light, no text`];
    p.desc = String(j.desc || `${p.title} helps creators and businesses save time with ready-to-use visual assets.`);
    p.kw = Array.isArray(j.keywords) ? j.keywords.map(String).slice(0, 20) : ['digital asset', 'clean'];
    p.imgs = [];
    let fail = 0;
    for (let i = 0; i < p.pr.length; i++) {
      notify('Membuat gambar ' + (i + 1) + ' dari ' + p.pr.length + '...');
      const prompt = p.pr[i] + ', clean composition, no text, no logo, no watermark';
      let img = '';
      try {
        img = await hfImage(prompt);
      } catch (e1) {
        p.lastErr = String(e1.message || e1);
      }
      if (img) p.imgs.push(img); else fail++;
      ref();
    }
    if (!p.imgs.length) throw new Error('Semua gambar gagal dibuat (' + (p.lastErr || '') + '). Cek token Hugging Face dan izin Inference Providers, lalu tekan Continue.');
    if (fail) p.err = fail + ' gambar gagal dibuat dan tidak disimpan.';
  };

  const origQC = localQualityCheck;
  window.localQualityCheck = function (p) {
    if (p.type === 'foto') {
      const total = (p.pr || []).length;
      const ok = (p.imgs || []).filter(u => /^data:image/.test(u) && !/pollinations/i.test(u)).length;
      if (!ok || ok < total) {
        return { ok: false, reason: `Image generation failed (${ok}/${total}). Do not sell.` };
      }
    }
    return origQC(p);
  };
})();
