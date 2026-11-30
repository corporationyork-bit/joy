/* gambar-patch.js - Joy Corp
   Mesin gambar utama: Hugging Face (token hf_...). Cadangan: Pollinations (jeda 50 detik).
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

  let lastPoll = 0;
  async function pollImage(prompt) {
    const wait = 50000 - (Date.now() - lastPoll);
    if (wait > 0) await sleep(wait);
    lastPoll = Date.now();
    const u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
      '?width=1280&height=853&nologo=true&seed=' + (Date.now() % 90000);
    const r = await fetch(u);
    if (!r.ok) throw new Error('Pollinations ' + r.status);
    const b = await r.blob();
    if (!b.type.startsWith('image/') || b.size < 20000) throw new Error('Gambar tidak valid');
    const bmp = await createImageBitmap(b);
    const ratio = bmp.width / bmp.height;
    if (Math.abs(ratio - 1.5) > 0.1) throw new Error('Gambar batas gratis (limit)');
    return toData(b);
  }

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
        try { img = await pollImage(prompt); } catch (e2) {}
      }
      if (img) p.imgs.push(img); else fail++;
      ref();
    }
    if (!p.imgs.length) throw new Error('Semua gambar gagal dibuat. Cek token Hugging Face di Settings lalu tekan Continue.');
    if (fail) p.err = fail + ' gambar gagal dibuat dan tidak disimpan.';
  };

  const origQC = localQualityCheck;
  window.localQualityCheck = function (p) {
    if (p.type === 'foto') {
      const total = (p.pr || []).length;
      const ok = (p.imgs || []).filter(u => /^data:image/.test(u)).length;
      if (!ok || ok < total) {
        return { ok: false, reason: `Image generation failed (${ok}/${total}). Do not sell.` };
      }
    }
    return origQC(p);
  };
})();
