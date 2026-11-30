/* produksi-baru.js — rombak Produksi (24 kotak) + SOP di Settings.
   Pasang di index.html SETELAH gambar-patch.js:
   <script src="./produksi-baru.js"></script> */
(function () {
  const PT = [
    ['ebook', '📘', 'E-book / PDF'],
    ['template', '📑', 'Template'],
    ['kursus', '🎓', 'Kursus & Video'],
    ['software', '📱', 'Aplikasi & Software'],
    ['desain', '🎨', 'Desain Grafis'],
    ['stok', '🎬', 'Musik, Foto & Video Stock'],
    ['akun', '🔑', 'Akun & Langganan'],
    ['jasa', '🛠️', 'Jasa Digital'],
    ['ai', '🧠', 'Konten AI'],
    ['game', '🎮', 'Game & Item Game'],
    ['website', '🌐', 'Website & Domain'],
    ['audio', '🎧', 'Audio'],
    ['webinar', '🎥', 'Webinar & Workshop'],
    ['konsultasi', '💬', 'Konsultasi Online'],
    ['newsletter', '📰', 'Newsletter Berbayar'],
    ['voucher', '🎟️', 'Dropship Digital'],
    ['mockup', '🖼️', 'Mockup & Aset UI'],
    ['chatbot', '🤖', 'Chatbot & Otomatisasi'],
    ['nft', '🪙', 'NFT & Aset Kripto'],
    ['lisensi', '📜', 'Lisensi Konten'],
    ['data', '🗂️', 'Database & Data'],
    ['kode', '💻', 'Kode & Script'],
    ['foto', '📷', 'Foto & Ilustrasi']
  ];
  const SA = 'Premium: 3 random products, each deep and complete with 8+ practical sections, real examples and ready-to-use parts, priced as premium, QC score min 8.5/10, no filler, no placeholders.';

  // Jenis produk -> 23
  Object.keys(T).forEach(k => delete T[k]);
  PT.forEach(x => { T[x[0]] = x[2]; });

  // CSS
  const st = document.createElement('style');
  st.textContent = `
    .pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
    .pb{flex-direction:column;gap:2px;padding:8px 3px;background:var(--n2);border:1px solid var(--l);color:var(--t);border-radius:10px;font-size:11px;line-height:1.2;text-align:center;min-height:68px}
    .pb span{font-size:22px;line-height:1.1}
    .pb.star{background:linear-gradient(160deg,var(--o),#b85e10);border-color:var(--o);color:#fff;font-weight:700}
  `;
  document.head.appendChild(st);

  // Section Produksi
  $('#v-prod').innerHTML = `
    <h2>Production</h2>
    <small>Pilih satu jenis produk, isi qty dan keinginanmu, lalu Start Request.</small>
    <div class="pgrid" id="pgrid" style="margin-top:8px"></div>
    <div id="plist"></div>
  `;

  // Settings: hapus SOP Foto, ganti SOP Digital + SOP Premium
  const cards = () => [...document.querySelectorAll('#v-atur > .c')];
  const byHead = t => cards().find(c => (c.querySelector('b.h')?.textContent || '').startsWith(t));
  byHead('Photo Product SOP')?.remove();
  const dig = byHead('Digital Product SOP');
  const holder = document.createElement('div');
  holder.innerHTML = `
    <div class="c">
      <b class="h">SOP Produksi Premium (3 Produk Acak)</b>
      <textarea id="sa" rows="5" readonly></textarea>
      <small class="mu">Dipakai kotak ⭐ Produksi 3 Premium. Ubah lewat Modes → Edit SOP.</small>
    </div>`;
  if (dig) { dig.replaceWith(...holder.children); }
  else { document.querySelector('#v-atur')?.append(...holder.children); }
  const ghostD = document.createElement('textarea');
  ghostD.id = 'sd'; ghostD.hidden = true; document.body.appendChild(ghostD);
  const ghost = document.createElement('textarea');
  ghost.id = 'sf'; ghost.hidden = true; document.body.appendChild(ghost);

  // Tombol Edit SOP di Modes
  const tsp = document.createElement('button');
  tsp.className = 'g'; tsp.id = 'tsp'; tsp.onclick = () => window.togSop();
  const mrow = $('#tpf')?.parentElement;
  if (mrow) {
    mrow.append(tsp);
    mrow.style.display = 'grid';
    mrow.style.gridTemplateColumns = '1fr 1fr';
    mrow.style.gap = '8px';
    mrow.querySelectorAll('button').forEach(b => { b.style.width = '100%'; b.style.fontSize = '12px'; });
  }

  function sopSync() {
    const on = !!S.sopEdit;
    const sa = $('#sa');
    if (sa) { sa.value = S.sa || SA; sa.readOnly = !on; }
    const b = $('#tsp');
    if (b) b.textContent = 'Edit SOP: ' + (on ? '● ON' : '○ OFF');
  }
  const _rAtur = rAtur;
  rAtur = function () { _rAtur(); sopSync(); };

  window.togSop = function () {
    if (S.sopEdit) {
      S.sa = $('#sa').value;
      S.sopEdit = false;
      save(); rAtur(); notify('SOP tersimpan.');
    } else {
      S.sopEdit = true;
      save(); rAtur(); notify('Mode edit SOP aktif. Matikan untuk menyimpan.');
    }
  };

  // Render Produksi
  rProd = function () {
    $('#pgrid').innerHTML =
      `<button class="pb star" onclick="autoThree()"><span>⭐</span>Produksi 3 Premium Acak</button>` +
      PT.map(x => `<button class="pb" onclick="openReq('${x[0]}')"><span>${x[1]}</span>${e(x[2])}</button>`).join('');
    const l = S.products.filter(p => p.status === 'proses');
    $('#plist').innerHTML = l.length
      ? l.map(p => `
        <div class="c">
          <b class="h">${e(p.title || 'Structuring buyer solution...')}</b>
          <small>${e(T[p.type] || p.type)} · qty ${p.qty} · ${p.prem ? '⭐ premium' : 'request'}</small>
          <div class="bar"><i style="width:${((p.st + (p.busy ? 0.5 : 0)) / 4) * 100}%"></i></div>
          <small>Stage: ${e(ST[Math.min(p.st, 3)])}${p.busy ? ' (running)' : ' · ready to resume'}</small>
          ${p.err ? `<div class="er">${e(p.err)}</div>` : ''}
          <div class="row">
            ${p.busy ? '' : `<button onclick="run('${p.id}')">Continue</button>`}
            <button class="d" onclick="rm('${p.id}')">Delete</button>
          </div>
        </div>`).join('')
      : '<p class="mu">No active production items in queue.</p>';
  };

  const defSop = k => (k === 'foto' ? SF + ' ' : '') + T[k] +
    ': real buyer solutions, clear structure, no empty placeholders, concise English buyer-benefit description, QC score min 7/10.';
  const getSop = k => (S.sops && S.sops[k]) || defSop(k);
  window.saveTypeSop = function (k, v) { if (!S.sopEdit) return; S.sops = S.sops || {}; S.sops[k] = v; save(); };

  window.openReq = function (k) {
    const x = PT.find(a => a[0] === k);
    if (!x) return;
    const m = $('#modal');
    m.hidden = false;
    m.innerHTML = `
      <div class="c">
        <div class="row" style="justify-content:space-between">
          <b class="h">${x[1]} ${e(x[2])}</b>
          <button class="g" onclick="$('#modal').hidden=true">Close</button>
        </div>
        <small>Qty (jumlah isi produk, 1–12)</small>
        <input id="mq" type="number" min="1" max="12" value="4">
        <small>SOP produk ini ${S.sopEdit ? '(mode edit aktif, otomatis tersimpan)' : '(terkunci; ubah di Settings → Modes → Edit SOP)'}</small>
        <textarea id="ms" rows="4" ${S.sopEdit ? '' : 'disabled style="opacity:.8"'} oninput="saveTypeSop('${k}',this.value)">${e(getSop(k))}</textarea>
        <small>Mau dibuat seperti apa?</small>
        <textarea id="mw" rows="4" placeholder="Contoh: untuk pemula, tema bisnis kopi, gaya sederhana"></textarea>
        <button onclick="startReq('${k}')">Start Request</button>
      </div>`;
  };

  window.startReq = function (k) {
    const p = newP(k, '', +$('#mq').value || 4, 0);
    p.note = $('#mw').value.trim();
    S.products.unshift(p);
    $('#modal').hidden = true;
    save(); rProd(); run(p.id);
  };

  window.autoThree = async function () {
    if (!keyOf()) { notify('Add an API key in Settings to run AI production.', true); return; }
    const pool = PT.map(x => x[0]).sort(() => Math.random() - 0.5).slice(0, 3);
    const ps = pool.map(t => {
      const p = newP(t, '', 6, 0);
      p.prem = 1;
      S.products.unshift(p);
      return p;
    });
    save(); rProd();
    notify('Memproduksi 3 produk premium...');
    for (const p of ps) await run(p.id);
  };

  // make(): SOP digital otomatis untuk semua + brief + premium
  make = async function (p) {
    const n = Math.min(Math.max(+p.qty || 1, 1), 12);
    const ctx = `Title: ${p.title}\nProduct type: ${T[p.type]}\nPrice: $${p.price}\nGoal: ${p.why}\n` +
      `${p.note ? 'Buyer brief / revision note: ' + p.note + '\n' : ''}` +
      `${p.prem ? 'PREMIUM SOP: ' + (S.sa || SA) + '\n' : ''}`;
    const sop = getSop(p.type);
    if (p.type === 'foto') {
      const raw = await ai(
        `${ctx}\nSOP: ${sop}\nCreate ${n} distinct stock photo/illustration prompts (no real people faces, no text, no brand logos), a 2-sentence English buyer-benefit description, and 15 English keywords. Reply JSON only: {"prompts":["..."],"desc":"...","keywords":["..."]}`,
        'You create clean commercial visual prompts.', 1100);
      const j = parseJsonSafe(raw);
      const pr = (Array.isArray(j.prompts) ? j.prompts : []).map(String).slice(0, n);
      p.pr = pr.length ? pr : [`${p.title} clean studio composition, natural light, no text`];
      p.imgs = p.pr.map((x, idx) =>
        `https://image.pollinations.ai/prompt/${encodeURIComponent(x + ', clean composition, no text, no logo, no watermark')}?width=1600&height=1066&nologo=true&seed=${(Date.now() % 90000) + idx * 131}`);
      p.desc = String(j.desc || `${p.title} helps creators and businesses save time with ready-to-use visual assets.`);
      p.kw = Array.isArray(j.keywords) ? j.keywords.map(String).slice(0, 20) : ['digital asset', 'workflow', 'clean'];
    } else {
      const parts = p.prem ? Math.max(8, n) : Math.min(n, 8);
      p.content = await ai(
        `${ctx}\nSOP: ${sop}\nWrite a complete, ready-to-sell "${T[p.type]}" product with ${parts} practical parts, in clear Markdown. Include scripts, outlines, checklists, or sample files as fits this product type. Focus on solving buyer problems fast. No fluff, no placeholders.`,
        'You create practical, high-utility digital products.', p.prem ? 3000 : 2200);
      const d = await ai(
        `Write a 2-sentence English product description explaining how "${p.title}" helps buyers achieve their goal. Plain text only.\n${(p.content || '').slice(0, 800)}`,
        'Be clear and concise.', 180);
      p.desc = d.trim() || `${p.title} provides actionable structure to help buyers reach their goal faster.`;
    }
  };

  // run(): sama seperti aslinya + brief + premium
  run = async function (id) {
    const p = S.products.find(x => x.id === id);
    if (!p || p.busy) return;
    p.busy = 1; p.err = ''; ref();
    try {
      if (p.st < 1) {
        const existing = S.products.map(x => x.title).filter(Boolean).slice(0, 10).join('; ');
        const raw = await ai(
          `Create 1 high-value "${T[p.type]}" concept for global buyers that solves a real problem and helps them achieve a clear goal. ${p.title ? 'Topic: ' + p.title : 'Avoid: ' + existing}.` +
          `${p.note ? ' Buyer brief (may be Indonesian): ' + p.note + '.' : ''}${p.prem ? ' PREMIUM: ' + (S.sa || SA) : ''}` +
          ` Reply JSON only: {"title":"concise English title","research":"3 bullet points: buyer pain, goal achieved, market edge","price":14.99,"why":"1 short sentence on pricing value"}`,
          'You are a pragmatic product strategist.', 700);
        const j = parseJsonSafe(raw);
        p.title = String(p.title || j.title || 'Practical Buyer Solution Kit').slice(0, 80);
        p.research = flat(j.research) || '- Solves practical buyer needs with a clear workflow.';
        p.price = Math.max(3, Math.min(199, +j.price || (p.prem ? 29.99 : 14.99)));
        p.why = String(j.why || 'Price reflects practical buyer value and time saved.');
        p.st = 1; ref();
      }
      if (p.st < 2) { await make(p); p.st = 2; ref(); }
      if (p.st < 3) {
        const loc = localQualityCheck(p);
        const sample = p.type === 'foto'
          ? `Prompts: ${(p.pr || []).slice(0, 4).join(' | ')}`
          : `Excerpt:\n${(p.content || '').slice(0, 1800)}`;
        const qRaw = await ai(
          `Evaluate buyer usefulness & readiness for "${p.title}" (${T[p.type]}). Local check: ${loc.reason}.\n${sample}\nReply JSON only: {"score":8.5,"issues":"concise feedback in English"}`,
          'You are a concise QA reviewer.', 350);
        const q = parseJsonSafe(qRaw);
        const score = Math.max(1, Math.min(10, +q.score || (loc.ok ? 8 : 6)));
        p.qc = { s: score, t: String(q.issues || loc.reason) };
        p.st = 4;
        p.status = score >= (p.prem ? 8.5 : 7) && loc.ok ? 'review' : 'revisi';
      }
    } catch (err) {
      p.err = err.message;
    } finally {
      p.busy = 0; ref();
    }
  };

  // Reset Data (pastikan selalu ada, tanpa dobel)
  const resetHTML = `<div class="c"><b class="h">Reset Data</b>
    <small>Hapus semua produk, pesanan, saldo, dan chat. API key, PIN, dan koneksi marketplace tetap tersimpan. Ekspor cadangan dulu jika perlu.</small>
    <button class="d" onclick="resetJoyData()">Reset Data</button></div>`;
  function ensureReset() {
    const all = cards().filter(c => (c.querySelector('b.h')?.textContent || '').trim() === 'Reset Data');
    all.slice(1).forEach(c => c.remove());
    if (!all.length) {
      const d = document.createElement('div');
      d.innerHTML = resetHTML;
      const t = byHead('Device Storage');
      if (t) t.before(d.firstElementChild); else $('#v-atur').append(d.firstElementChild);
    }
  }
  window.resetJoyData = function () {
    if (!confirm('Hapus semua produk, pesanan, saldo, dan chat?')) return;
    S.products = []; S.orders = []; S.saldo = 0; S.chat = []; S.seeded = true;
    save(); rAtur(); notify('Data direset.');
  };
  ensureReset();
  const _rAtur2 = rAtur;
  rAtur = function () { _rAtur2(); ensureReset(); };

  // Katalog: filter jadi dropdown "Model"
  const _rPub = rPub;
  rPub = function () {
    _rPub();
    const box = $('#pt');
    if (!box) return;
    box.innerHTML = `<select id="ptsel" onchange="pty=this.value;rPub()">` +
      `<option value="">Model (Semua)</option>` +
      PT.map(x => `<option value="${x[0]}">${x[1]} ${e(x[2])}</option>`).join('') + `</select>`;
    $('#ptsel').value = pty;
  };

  sopSync();
})();
