/* JOY CORPORATION - fitur tambahan (index.html asli tidak diubah)
   1) 3 jenis produk baru  2) Quick Production 1 tap per jenis  3) Reset Data di Settings */
function joyTambahan() {
  try {
    const NEW = {
      printable: ['Printables & Planners', 'a printable planner and worksheet pack: 6 pages laid out with tables, checkboxes and fill-in lines, ready to print'],
      prompt: ['AI Prompt Pack', 'a pack of 30 copy-paste AI prompts grouped into 5 categories, each with a one-line usage tip'],
      sosmed: ['Social Media Pack', 'a 30-day social media content calendar with a hook, caption and hashtags for each day']
    };
    Object.entries(NEW).forEach(([k, v]) => { T[k] = v[0]; });
    $('#rk').innerHTML = Object.entries(T).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');

    // Isi produk untuk 3 jenis baru
    const _make = make;
    window.make = async function (p) {
      if (!NEW[p.type]) return _make(p);
      p.content = await ai(
        `Title: ${p.title}\nPrice: $${p.price}\nGoal: ${p.why}\n${p.niche ? 'Audience: ' + p.niche + '\n' : ''}${p.note ? 'Revision note: ' + p.note + '\n' : ''}SOP: ${S.sd || SD}\nWrite ${NEW[p.type][1]} in clear Markdown. Focus on solving buyer problems and achieving results fast. Avoid fluff and avoid placeholders.`,
        'You create practical, high-utility digital products.',
        3000
      );
      const d = await ai(
        `Write a 2-sentence English product description explaining how "${p.title}" helps buyers achieve their goal. Plain text only.\n${(p.content || '').slice(0, 800)}`,
        'Be clear and concise.',
        180
      );
      p.desc = d.trim() || `${p.title} provides actionable structure to help buyers reach their goal faster.`;
    };

    // Riset konsep dengan target pembeli (niche) dari Quick Production
    const _run = run;
    window.run = async function (id) {
      const p = P(id);
      if (p && !p.busy && p.niche && p.st < 1 && !p.title) {
        p.busy = 1; p.err = ''; ref();
        try {
          const ex = S.products.map(x => x.title).filter(Boolean).slice(0, 10).join('; ');
          const raw = await ai(
            `Create 1 high-value "${T[p.type]}" concept for ${p.niche} that solves a real problem and helps them achieve a clear goal. Avoid: ${ex}. Reply JSON only: {"title":"concise English title","research":"3 bullet points: buyer pain, goal achieved, market edge","price":14.99,"why":"1 short sentence on pricing value"}`,
            'You are a pragmatic product strategist.',
            700
          );
          const j = parseJsonSafe(raw);
          p.title = String(j.title || 'Practical Buyer Solution Kit').slice(0, 80);
          p.research = flat(j.research) || '- Solves practical buyer needs with a clear workflow.';
          p.price = Math.max(3, Math.min(199, +j.price || 14.99));
          p.why = String(j.why || 'Price reflects practical buyer value and time saved.');
          p.st = 1;
        } catch (err) { p.err = err.message; }
        p.busy = 0; ref();
        if (p.st < 1) return;
      }
      return _run(id);
    };

    // Pesan "All 4 unique types" mengikuti jumlah jenis sekarang
    const _notify = notify;
    window.notify = (m, bad) => _notify(String(m).replace('All 4 unique', 'All ' + Object.keys(T).length + ' unique'), bad);

    // Kartu Quick Production di tab Production
    const NICHES = [
      ['Bebas (AI memilih)', ''], ['Freelancer', 'freelancers'],
      ['Penjual online / UMKM', 'online sellers and small businesses'],
      ['Guru & pengajar', 'teachers and educators'], ['Mahasiswa', 'university students'],
      ['Ibu rumah tangga', 'stay-at-home parents'], ['Kreator konten', 'content creators'],
      ['Pemilik kafe / restoran', 'cafe and restaurant owners'], ['Pemula bisnis', 'beginner entrepreneurs']
    ];
    const card = document.createElement('div');
    card.className = 'c';
    card.innerHTML = `<b class="h">Quick Production (1 Tap)</b>
      <small>Pilih target pembeli, lalu tekan satu jenis produk. Prompt dibuat otomatis, hasilnya masuk ke Assets untuk Anda periksa.</small>
      <select id="qn">${NICHES.map(n => `<option value="${e(n[1])}">${e(n[0])}</option>`).join('')}</select>
      <div class="row"><small>Qty (foto/template):</small><input id="qq" type="number" min="1" max="12" value="4" style="flex:0 1 80px"></div>
      <div class="row" id="qb">${Object.entries(T).map(([k, v]) => `<button data-q="${k}">${e(v)}</button>`).join('')}</div>
      <button class="g" id="qa">Produce 1 of Every Type</button>`;
    $('#v-prod .c').after(card);

    const mkQ = t => {
      if (!keyOf()) { notify('Add an API key in Settings to run AI production.', true); return null; }
      const p = newP(t, '', +$('#qq').value || 4, 0);
      p.niche = $('#qn').value;
      S.products.unshift(p); save(); rProd();
      return p;
    };
    card.addEventListener('click', async ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.q) { const p = mkQ(b.dataset.q); if (p) run(p.id); }
      else if (b.id === 'qa') {
        for (const t of Object.keys(T)) { const p = mkQ(t); if (!p) return; await run(p.id); }
      }
    });

    // Reset Data di Settings (ikut punya titik tampil/sembunyi seperti kartu lain)
    const rc = document.createElement('div');
    rc.className = 'c';
    rc.innerHTML = `<b class="h">Reset Data</b>
      <small>Hapus semua produk, pesanan, saldo, dan chat. API key, PIN, dan koneksi marketplace tetap tersimpan. Ekspor cadangan dulu jika perlu.</small>
      <button class="d" id="rsd">Reset Data</button>`;
    const place = () => {
      if (rc.isConnected) return;
      const m = [...document.querySelectorAll('#v-atur .c b.h')].find(h => h.textContent.trim() === 'Modes');
      if (m && m.closest('.c')) m.closest('.c').after(rc); else $('#v-atur').append(rc);
    };
    place();
    const _rAtur = rAtur;
    window.rAtur = function () { place(); return _rAtur.apply(this, arguments); };
    $('#rsd').onclick = () => {
      if (!confirm('Hapus SEMUA data (produk, pesanan, saldo, chat)? API key, PIN, dan koneksi marketplace tetap tersimpan. Tidak bisa dibatalkan.')) return;
      if (!confirm('Yakin? Tekan OK sekali lagi untuk menghapus.')) return;
      S.products = []; S.orders = []; S.saldo = 0; S.chat = []; S.errs = []; S.seeded = true;
      save(); rAtur(); notify('Data direset. API key dan PIN tetap tersimpan.');
    };
    if (typeof dots === 'function') dots();
  } catch (err) { console.error('tambahan.js', err); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', joyTambahan);
else joyTambahan();
