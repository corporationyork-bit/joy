/* gambar-patch.js - Joy Corp
   Mesin gambar: Pollinations (gratis, jeda 50 detik). Hugging Face dipakai lebih dulu HANYA kalau token hf_ ada.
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

  let hfCool = 0;
  async function hfImage(prompt) {
    const key = hfKey();
    if (!key) throw new Error('Tidak ada token Hugging Face');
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
        if (r.status === 402 || r.status === 429) {
          hfCool = Date.now() + 30 * 60000;
          notify('Kuota Hugging Face habis, pindah ke Pollinations...');
          break;
        }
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
    // Harga: hilangkan contoh 14.99 dari prompt supaya AI memilih harga sendiri
    if (typeof a[0] === 'string' && a[0].includes('"price":14.99')) {
      a[0] = a[0]
        .replace(/"price":14\.99/g, '"price":0')
        .replace('3 bullet points: buyer pain, goal achieved, market edge', '4 bullet points: buyer pain, goal achieved, market edge, and price benchmark (typical USD price range of 3 similar products sold on Gumroad or Etsy)')
        .replace('Reply JSON only:', 'Set the price from the price benchmark in your research: slightly below the typical range because the store is new, between 5.00 and 15.00 (vary per product; never 0 and never 14.99). Say in "why" which benchmark you used. Reply JSON only:');
    }
    if (typeof a[0] === 'string') {
      a[0] = a[0]
        .replace('Evaluate buyer usefulness & readiness for', 'STRICT review (be harsh: give 8 or higher only if premium, complete, specific, no filler or repetition, and it truly matches its title) of')
        .replace('Avoid fluff and avoid placeholders.', 'Make it PREMIUM: specific, detailed and complete, with concrete examples and ready-to-use parts. No filler, no repetition, no placeholders.');
    }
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

  // Pollinations (gratis): 1 gambar tiap 50 detik, gambar "limit" otomatis ditolak
  let lastPoll = 0;
  function isLimitCard(bmp) {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const x = c.getContext('2d');
    x.drawImage(bmp, 0, 0, 32, 32);
    const d = x.getImageData(0, 22, 32, 10).data;
    let n = 0, r = 0, g = 0, b = 0, sq = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]; g += d[i + 1]; b += d[i + 2];
      const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
      sq += l * l; n++;
    }
    r /= n; g /= n; b /= n;
    const lum = (r + g + b) / 3;
    const sd = Math.sqrt(Math.max(0, sq / n - lum * lum));
    return lum > 210 && r - b > 12 && sd < 35;
  }
  async function pollImage(prompt) {
    const wait = 50000 - (Date.now() - lastPoll);
    if (wait > 0) {
      notify('Menunggu ' + Math.ceil(wait / 1000) + ' detik (batas gambar gratis)...');
      await sleep(wait);
    }
    lastPoll = Date.now();
    const u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
      '?width=1280&height=853&nologo=true&seed=' + (Date.now() % 90000);
    const r = await fetch(u);
    if (!r.ok) throw new Error('Pollinations ' + r.status);
    const b = await r.blob();
    if (!b.type.startsWith('image/') || b.size < 20000) throw new Error('Gambar tidak valid');
    const bmp = await createImageBitmap(b);
    if (Math.abs(bmp.width / bmp.height - 1.5) > 0.1 || isLimitCard(bmp)) {
      throw new Error('Gambar batas gratis (limit), ditolak');
    }
    return toData(b);
  }

  // Aturan: riset > harga > produksi > QC ketat > cek akhir harga & isi > baru masuk Assets
  async function finalGate(p) {
    const sample = p.type === 'foto'
      ? `${(p.imgs || []).length} images generated. Prompts: ${(p.pr || []).join(' | ')}`
      : `Length: ${(p.content || '').length} characters.\nExcerpt:\n${(p.content || '').slice(0, 2500)}`;
    const raw = await ai(
      `FINAL CHECK before listing. Product: "${p.title}" (${T[p.type] || p.type}), price $${p.price}.\nPrice reasoning: ${p.why}\nResearch: ${p.research}\nStore description: ${p.desc}\n${sample}\nCheck: (1) the price is fair for what is delivered and consistent with the research price benchmark; (2) the content really matches the title and description (no overpromising, real amount of content); (3) premium quality. Reply JSON only: {"price_ok":true,"content_ok":true,"fair_price":9.99,"issues":"short English feedback"}`,
      'You are a strict final QA and pricing auditor.',
      400
    );
    return parseJsonSafe(raw);
  }

  const origRun = run;
  window.run = async function (id) {
    await origRun(id);
    const p = S.products.find(x => x.id === id);
    if (!p || p.busy || !(p.status === 'review' || p.status === 'revisi')) return;
    let reason = '';
    let hold = false;
    const score = +(p.qc && p.qc.s) || 0;
    if (p.status === 'revisi' || score < 8) {
      reason = 'QC: ' + ((p.qc && p.qc.t) || 'score too low');
    } else {
      try {
        notify('Pengecekan akhir harga dan isi...');
        const g = await finalGate(p);
        if (g.content_ok === false) {
          reason = 'Content does not match: ' + (g.issues || '');
        } else if (g.price_ok === false && +g.fair_price > 0) {
          p.price = Math.min(15, Math.max(5, +g.fair_price));
          p.why = 'Price adjusted at final check: ' + (g.issues || '');
        }
      } catch (err) {
        reason = 'Final check failed: ' + err.message;
        hold = true;
      }
    }
    if (reason) {
      p.tries = (p.tries || 0) + 1;
      p.note = 'Fix these issues: ' + reason;
      p.status = 'proses';
      p.st = hold ? 2 : 1;
      p.err = 'Belum masuk Assets (ditolak): ' + reason;
      ref();
      if (p.tries < 3 && !hold) return window.run(id);
      return;
    }
    p.err = '';
    ref();
    notify('Lolos semua pengecekan. Masuk Assets untuk diperiksa owner.');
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
      const engines = hfKey() && Date.now() > hfCool ? [hfImage, pollImage] : [pollImage];
      for (const eng of engines) {
        try {
          img = await eng(prompt);
          if (img) break;
        } catch (e1) {
          p.lastErr = String(e1.message || e1);
        }
      }
      if (img) p.imgs.push(img); else fail++;
      ref();
    }
    if (!p.imgs.length) throw new Error('Semua gambar gagal dibuat (' + (p.lastErr || '') + '). Tunggu sebentar lalu tekan Continue.');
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
