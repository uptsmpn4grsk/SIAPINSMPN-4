/* =====================================================================
 * app.js — Kerangka aplikasi (sidebar, header, nav HP), layar login /
 * akses ditolak / verifikasi, tema gelap, pencarian global, lencana berkala,
 * prefetch, dan pemasangan PWA. Dijalankan terakhir.
 * ===================================================================== */
'use strict';

/* =========================== TEMA =========================== */
var Tema = {
  ambil: function () { try { return localStorage.getItem('siapin_tema') || ''; } catch (e) { return ''; } },
  gelap: function () { var t = this.ambil(); return t ? t === 'gelap' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); },
  terapkan: function () {
    var g = this.gelap(); document.documentElement.setAttribute('data-tema', g ? 'gelap' : 'terang');
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', g ? '#141C30' : '#0055C9');
  },
  tukar: function () { try { localStorage.setItem('siapin_tema', this.gelap() ? 'terang' : 'gelap'); } catch (e) { } this.terapkan(); }
};
Tema.terapkan();

/* =========================== ILUSTRASI GEDUNG (garis) =========================== */
function ilustrasiGedung(lebar) {
  return '<svg width="' + (lebar || 260) + '" viewBox="0 0 280 170" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true">' +
    '<ellipse cx="140" cy="160" rx="132" ry="7" fill="currentColor" opacity=".08" stroke="none"/>' +
    '<path d="M44 40 140 8l96 32" /><path d="M52 40h176"/><circle cx="140" cy="27" r="6"/>' +
    '<rect x="62" y="40" width="156" height="114" rx="2"/><path d="M80 40v114M98 40v114M182 40v114M200 40v114"/>' +
    '<path d="M118 154v-48a22 22 0 0 1 44 0v48"/><path d="M128 154v-30h24v30M140 124v30"/>' +
    '<rect x="14" y="78" width="48" height="76" rx="3"/><rect x="218" y="78" width="48" height="76" rx="3"/>' +
    '<rect x="24" y="90" width="11" height="14" rx="2"/><rect x="41" y="90" width="11" height="14" rx="2"/><rect x="24" y="114" width="11" height="14" rx="2"/><rect x="41" y="114" width="11" height="14" rx="2"/>' +
    '<rect x="228" y="90" width="11" height="14" rx="2"/><rect x="245" y="90" width="11" height="14" rx="2"/><rect x="228" y="114" width="11" height="14" rx="2"/><rect x="245" y="114" width="11" height="14" rx="2"/>' +
    '<path d="M6 154h268" stroke-linecap="round"/></svg>';
}
/* Gambar aset sekolah: tautan Drive → cadangan data URL dari server → gambar bawaan di folder img/ */
var Aset = {
  BAWAAN: { logo: 'img/logo-160.png', gedung: 'img/gedung.jpg' },
  info: function (jenis) {
    var b = (Sesi.boot && Sesi.boot.branding) || Layar.cfg || {};
    return jenis === 'logo' ? { url: b.logoUrl, id: b.logoId } : { url: b.gedungUrl, id: b.gedungId };
  },
  tanpa: function (jenis) { return this.info(jenis).id === '-'; },                 // v1.6: foto gedung ditiadakan Admin
  img: function (jenis, atribut) {
    var i = this.info(jenis), simpan = '';
    if (i.id === '-') return '';
    try { simpan = i.id ? localStorage.getItem('siapin_aset_' + i.id) || '' : ''; } catch (e) { }
    return '<img src="' + esc(simpan || i.url || this.BAWAAN[jenis]) + '" data-aset="' + jenis + '" data-id="' + esc(i.id || '') + '" onerror="Aset.cadangan(this)" referrerpolicy="no-referrer" ' + (atribut || '') + '>';
  },
  /* Tanda tangan kepala sekolah (privat): diambil sekali per sesi, ikut tergabung batch halaman; dibuang saat diganti/dihapus */
  ttd: function () {
    if (!(Sesi.boot && Sesi.boot.branding && Sesi.boot.branding.ttd)) return Promise.resolve('');
    var self = this, k = Sesi.uid || '';
    if (self._ttd && self._ttdUid === k) return self._ttd;
    self._ttdUid = k;
    return (self._ttd = Q('aset.ttd', {}).then(function (t) { return (t && t.url) || ''; }, function () { self._ttd = null; return ''; }));
  },
  cadangan: function (el) {
    var jenis = el.getAttribute('data-aset'), id = el.getAttribute('data-id'), bawaan = Aset.BAWAAN[jenis];
    var akhir = function () { el.onerror = null; el.src = bawaan; };
    if (!id || el.getAttribute('data-coba')) return akhir();
    el.setAttribute('data-coba', '1');
    API.panggil('aset.lihat', { jenis: jenis }, { diam: true }).then(function (r) {
      if (r && r.url) { try { localStorage.setItem('siapin_aset_' + id, r.url); } catch (e) { } el.src = r.url; } else akhir();
    }).catch(akhir);
  }
};
function logoSekolah() { var b = Sesi.boot && Sesi.boot.branding; return (b && b.logoUrl) || (Layar.cfg && Layar.cfg.logoUrl) || 'img/logo-160.png'; }
function namaSekolah() { return (Sesi.boot && Sesi.boot.branding.namaSekolah) || (Layar.cfg && Layar.cfg.namaSekolah) || 'UPT SMP Negeri 4 Gresik'; }
function sapaan(nama) {
  var s = String(nama || '').trim(), awal = '';
  if (/^(bpk\.?|bapak|pak)\s+/i.test(s)) awal = 'Pak '; else if (/^(ibu|bu)\s+/i.test(s)) awal = 'Bu ';
  s = s.replace(/^(bpk\.?|bapak|pak|ibu|bu)\s+/i, '');
  for (var i = 0; i < 3; i++) s = s.replace(/^(drs?|dra|ir|hj?|prof|kh)\.?\s+/i, '');
  var n = s.split(/[\s,]+/)[0];
  return n ? awal + n : 'Bapak/Ibu';
}

/* =========================== KERANGKA (SHELL) =========================== */
var Shell = {
  dibuat: false, ciut: false,
  pastikan: function () { if (!this.dibuat || !$('.shell')) this.gambar(); },
  gambar: function () {
    var b = Sesi.boot, me = Sesi.me || {}; if (!b) return;
    this.ciut = true; try { this.ciut = localStorage.getItem('siapin_sisi_tetap') !== '1'; } catch (e) { }   // v1.5: bawaan ciut + buka saat disorot
    document.body.classList.add('app');
    /* v1.7: menu dikelompokkan (Harian · Data siswa · Administrasi); urutan menu dari server tetap */
    var GRUP_NAV = { dashboard: 'Harian', input: 'Harian', catatan: 'Harian', piket: 'Harian', konfirmasi: 'Harian', siswa: 'Data siswa', rekap: 'Data siswa', rapor: 'Data siswa', surat: 'Administrasi', unggah: 'Administrasi', pengaturan: 'Administrasi' }, grupLalu = '';
    var menu = b.menu.map(function (m) {
      var g = GRUP_NAV[m.id] || 'Lainnya', kepala = g !== grupLalu ? '<div class="grup-nav' + (grupLalu ? '' : ' pertama') + '" role="presentation">' + esc(g) + '</div>' : ''; grupLalu = g;
      return kepala + '<a href="#/' + m.id + '" data-menu="' + m.id + '" title="' + esc(m.label) + '">' + ikon(m.ikon) + '<span class="lbl">' + esc(m.label) + '</span>' + (m.id === 'konfirmasi' ? '<span class="lencana-nav" data-badge="usulan" hidden></span>' : m.id === 'pengaturan' ? '<span class="lencana-nav" data-badge="pendaftar" title="Pendaftar menunggu persetujuan" hidden></span>' : '') + '</a>';
    }).join('');
    var prioritas = ['dashboard', 'input', 'konfirmasi', 'siswa', 'rekap', 'surat', 'piket'], bawah = [];
    prioritas.forEach(function (id) { if (bawah.length < 4 && b.menu.some(function (m) { return m.id === id; })) bawah.push(b.menu.filter(function (m) { return m.id === id; })[0]); });
    var labelPendek = { dashboard: 'Dashboard', input: 'Input', konfirmasi: 'Konfirmasi', siswa: 'Data Siswa', rekap: 'Rekap', surat: 'Surat', piket: 'Piket' };
    $('#app').innerHTML =
      '<div class="shell' + (this.ciut ? ' ciut' : '') + '">' +
      '<aside class="sisi"><div class="merek"><div class="logo">' + Aset.img('logo', 'alt="Logo sekolah"') + '</div><div><b>SIAPIN</b><small>' + esc(namaSekolah()) + '</small></div></div>' +
      '<nav class="nav" aria-label="Menu utama">' + menu + '</nav>' +
      '<div class="kaki-sisi"><button class="akun-sisi" data-aksi="menuAkun" title="' + esc(me.nama + ' · ' + me.peran) + '" aria-label="Menu akun ' + esc(me.nama) + '">' + avatar(me.nama, me.foto, 'kecil') + '<span class="lbl"><b>' + esc(me.nama) + '</b><small>' + esc(me.peran) + '</small></span></button>' +
      '<button class="keluar" data-aksi="keluar" title="Keluar" aria-label="Keluar">' + ikon('logout') + '<span>Keluar</span></button></div></aside>' +
      '<div class="utama"><div class="kolom"><header class="atas">' +
      '<button class="ikon-tbl tombol-ciut" data-aksi="ciut" title="' + (this.ciut ? 'Kunci menu tetap terbuka' : 'Ciutkan menu (terbuka saat disorot)') + '" aria-label="' + (this.ciut ? 'Kunci menu tetap terbuka' : 'Ciutkan menu') + '">' + ikon('menu_open') + '</button>' +
      '<div class="judul-hp"><b id="judulHp">SIAPIN</b><small>' + esc(namaSekolah()) + '</small></div>' +
      '<div class="cari" role="search">' + ikon('search') + '<input id="cariGlobal" type="search" placeholder="Cari siswa, NIS, atau kelas…" autocomplete="off" data-input="cariGlobal" aria-label="Cari siswa"><div class="hasil" id="hasilCari" hidden></div></div>' +
      '<div class="kanan">' +
      (b.izin.konfirmasi ? '<a class="ikon-tbl isi" href="#/konfirmasi" title="Catatan menunggu konfirmasi" aria-label="Catatan menunggu konfirmasi">' + ikon('chat_bubble') + '<span class="titik" data-badge="usulan" hidden></span></a>' : '') +
      (Sesi.boleh('surat') ? '<a class="ikon-tbl isi" href="#/surat" title="Rekomendasi surat panggilan" aria-label="Rekomendasi surat">' + ikon('notifications') + '<span class="titik kecil" data-badge="rekom" hidden></span></a>' : '') +
      '<button class="pengguna-chip" data-aksi="menuAkun" aria-label="Menu akun">' + avatar(me.nama, me.foto, 'kecil') + '<div><b>' + esc(me.nama) + '</b><small>' + esc(me.peran) + '</small></div></button>' +
      '</div></header><main id="isi" tabindex="-1"></main></div><aside id="panel" class="panel" aria-label="Panel ringkasan"></aside></div></div>' +
      '<nav class="nav-bawah" aria-label="Menu bawah">' + bawah.map(function (m) {
        return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + labelPendek[m.id] + '</span>' + (m.id === 'konfirmasi' ? '<span class="titik" data-badge="usulan" hidden></span>' : '') + '</a>';
      }).join('') + '<button data-aksi="lainnya">' + ikon('more_horiz') + '<span>Lainnya</span></button></nav>';
    this.dibuat = true;
    this.sorot();
    $('.utama').addEventListener('scroll', function () { var a = $('.atas'); if (a) a.classList.toggle('gulir', this.scrollTop > 4); }, { passive: true });
    this.badge();
    if (Router.ctx) this.aktif(Router.ctx.id, Halaman[Router.ctx.id] && Halaman[Router.ctx.id].judul);
  },
  /* v1.5: menu samping membuka sendiri saat kursor mengarah ke sana, menutup sendiri saat kursor pergi */
  sorot: function () {
    var sisi = $('.sisi'), tBuka = null, tTutup = null;
    if (!sisi || !window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var mini = function () { return sisi.getBoundingClientRect().width < 120 || sisi.classList.contains('buka'); };
    var buka = function () { clearTimeout(tTutup); if (sisi.classList.contains('buka') || !mini()) return; clearTimeout(tBuka); tBuka = setTimeout(function () { sisi.classList.add('buka'); }, 120); };
    var tutup = function (seketika) { clearTimeout(tBuka); clearTimeout(tTutup); if (seketika) sisi.classList.remove('buka'); else tTutup = setTimeout(function () { sisi.classList.remove('buka'); }, 250); };
    sisi.addEventListener('mouseenter', buka);
    sisi.addEventListener('mouseleave', function () { tutup(false); });
    sisi.addEventListener('click', function (e) { if (e.target.closest('.nav a')) tutup(true); });
    sisi.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(':focus-visible')) { clearTimeout(tTutup); if (mini()) sisi.classList.add('buka'); } });
    sisi.addEventListener('focusout', function (e) { if (!sisi.contains(e.relatedTarget)) tutup(false); });
  },
  aktif: function (id, judul) {
    var menuId = id === 'detail' ? 'siswa' : id;
    $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === menuId); a.removeAttribute('aria-current'); if (a.classList.contains('aktif')) a.setAttribute('aria-current', 'page'); });
    var j = $('#judulHp'); if (j) j.textContent = judul || 'SIAPIN';
    var c = $('#cariGlobal'); if (c) { c.placeholder = id === 'siswa' ? 'Cari nama siswa, NIS, atau kelas…' : 'Cari siswa, NIS, atau kelas…'; c.value = id === 'siswa' ? ((HST.siswa || {}).cari || '') : ''; }
    var s = $('.shell'); if (s) s.classList.toggle('hal-dashboard', id === 'dashboard');
    var h = $('#hasilCari'); if (h) h.hidden = true;
  },
  badge: function (b) {
    b = b || (Sesi.boot && Sesi.boot.badge) || {};
    $$('[data-badge=usulan]').forEach(function (el) { el.hidden = !b.usulan; el.textContent = b.usulan > 99 ? '99+' : (b.usulan || ''); });
    $$('[data-badge=rekom]').forEach(function (el) { el.hidden = !b.rekomendasi; });
    $$('[data-badge=pendaftar]').forEach(function (el) { el.hidden = !b.pendaftar; el.textContent = b.pendaftar || ''; });
    if (Sesi.boot) Sesi.boot.badge = Object.assign({}, Sesi.boot.badge, { usulan: b.usulan, rekomendasi: b.rekomendasi, pendaftar: b.pendaftar });
  }
};

/* =========================== AKSI GLOBAL =========================== */
var Global = {
  keluar: function () {
    Modal.konfirmasi('Keluar dari SIAPIN?', 'Anda perlu masuk kembali untuk membuka aplikasi.', { ya: 'Keluar' }).then(function (ya) {
      if (!ya) return; try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { }
      Sesi.hapus(); Shell.dibuat = false; document.body.classList.remove('app'); location.hash = '#/login';
    });
  },
  ciut: function (el) {
    var s = $('.shell'); Shell.ciut = !Shell.ciut; s.classList.toggle('ciut', Shell.ciut); var sisi = $('.sisi'); if (sisi) sisi.classList.remove('buka');
    try { localStorage.setItem('siapin_sisi_tetap', Shell.ciut ? '0' : '1'); } catch (e) { }
    if (el && el.setAttribute) { el.title = Shell.ciut ? 'Kunci menu tetap terbuka' : 'Ciutkan menu (terbuka saat disorot)'; el.setAttribute('aria-label', Shell.ciut ? 'Kunci menu tetap terbuka' : 'Ciutkan menu'); }
    toast(Shell.ciut ? 'Menu menutup sendiri dan terbuka saat disorot.' : 'Menu dikunci tetap terbuka.', 'info');
  },
  tema: function () { Tema.tukar(); Router.segarkanDiam(); },
  menuAkun: function (el) {
    var me = Sesi.me || {};
    menuPop(el, '<div class="info"><b>' + esc(me.nama) + '</b><small>' + esc(me.email) + ' · ' + esc(me.peran) + '</small></div><hr>' +
      '<button data-aksi="tema">' + ikon(Tema.gelap() ? 'light_mode' : 'dark_mode') + (Tema.gelap() ? 'Mode terang' : 'Mode gelap') + '</button>' +
      (me.darurat ? '' : '<button data-aksi="ubahSandi">' + ikon('key') + 'Ubah kata sandi</button>') +
      (Pasang.siap ? '<button data-aksi="pasang">' + ikon('install_mobile') + 'Pasang aplikasi</button>' : '') +
      '<button data-aksi="keluarSemua">' + ikon('devices' in IKON ? 'devices' : 'sync') + 'Keluar dari semua perangkat</button><hr>' +
      '<button data-aksi="keluar" style="color:var(--merah)">' + ikon('logout') + 'Keluar</button>');
  },
  lainnya: function () {
    var b = Sesi.boot, ada = {}; $$('.nav-bawah [data-menu]').forEach(function (a) { ada[a.getAttribute('data-menu')] = 1; });
    var l = document.createElement('div'); l.className = 'lapis'; l.id = 'modal';
    l.innerHTML = '<div class="lainnya-sheet"><div class="pegangan"></div>' + b.menu.filter(function (m) { return !ada[m.id]; }).map(function (m) { return '<a href="#/' + m.id + '">' + ikon(m.ikon) + esc(m.label) + '</a>'; }).join('') +
      '<button data-aksi="tema">' + ikon(Tema.gelap() ? 'light_mode' : 'dark_mode') + (Tema.gelap() ? 'Mode terang' : 'Mode gelap') + '</button>' +
      (Sesi.me && !Sesi.me.darurat ? '<button data-aksi="ubahSandi">' + ikon('key') + 'Ubah kata sandi</button>' : '') +
      (Pasang.siap ? '<button data-aksi="pasang">' + ikon('install_mobile') + 'Pasang aplikasi</button>' : '') +
      '<button data-aksi="keluar" style="color:var(--merah)">' + ikon('logout') + 'Keluar</button></div>';
    l.addEventListener('click', function (e) { if (e.target === l || e.target.closest('a,button')) setTimeout(function () { l.remove(); }, 0); });
    document.body.appendChild(l);
  },
  keluarSemua: function () {
    Modal.konfirmasi('Keluar dari semua perangkat?', 'Semua sesi akun Anda di HP dan laptop lain akan diakhiri, termasuk perangkat ini.', { ya: 'Keluar semua', bahaya: true }).then(function (ya) {
      if (!ya) return; T('sesi.keluarSemua', {}).then(function () { Sesi.hapus(); location.hash = '#/login'; toast('Semua sesi telah diakhiri.', 'sukses'); }).catch(galatKeToast);
    });
  },
  ubahSandi: function () {
    var m = Modal.buka({ judul: 'Ubah kata sandi', isi: '<form class="form" data-submit="simpanSandi" id="fSandi"><p class="bantu">Kata sandi dipakai untuk masuk dengan email & kata sandi. Minimal 8 karakter berisi huruf dan angka.</p>' +
      '<div class="field"><label for="sLama">Kata sandi lama <span class="opsi">(kosongkan bila belum pernah punya)</span></label><input class="inp" id="sLama" type="password" autocomplete="current-password"></div>' +
      '<div class="field"><label for="sBaru">Kata sandi baru</label><input class="inp" id="sBaru" type="password" autocomplete="new-password" required minlength="8"></div></form>',
      kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" form="fSandi" type="submit">Simpan</button>' });
  },
  simpanSandi: function () {
    var tbl = $('#modal .tbl[type=submit]'); tbl.classList.add('sibuk');
    T('sandi.ubah', { lama: $('#sLama').value, baru: $('#sBaru').value }).then(function () { Modal.tutup(); toast('Kata sandi diperbarui.', 'sukses'); }).catch(function (e) { tbl.classList.remove('sibuk'); galatKeToast(e); });
  },
  pasang: function () { Pasang.tampilkan(true); },
  cariGlobal: function (el) {
    var q = el.value.trim().toLowerCase(), h = $('#hasilCari');
    if (Router.ctx && Router.ctx.id === 'siswa') { h.hidden = true; (HST.siswa = HST.siswa || {}).cari = el.value; (HST.siswa || {}).tampil = 60; Router.ctx.handler.saring && Router.ctx.handler.saring(); return; }
    if (q.length < 2) { h.hidden = true; return; }
    Q('siswa.list', {}).then(function (daftar) {
      var hasil = (daftar || []).filter(function (s) { return (s.nama + ' ' + s.nis + ' ' + s.kelas).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
      h.innerHTML = hasil.length ? hasil.map(function (s, i) { return '<a href="#/siswa/' + encodeURIComponent(s.nis) + '"' + (i === 0 ? ' class="pilih"' : '') + '>' + avatar(s.nama, s.foto, 'kecil', s.poin) + '<div><b>' + esc(s.nama) + '</b><small>Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.nis) + ' · ' + s.poin + ' poin</small></div></a>'; }).join('') : '<div class="kosong" style="padding:18px">Tidak ada siswa yang cocok.</div>';
      h.hidden = false;
    }).catch(function () { });
  }
};
document.addEventListener('keydown', function (e) {
  if (e.target.id === 'cariGlobal') {
    var h = $('#hasilCari'); if (!h || h.hidden) return;
    var a = $$('a', h), i = a.findIndex(function (x) { return x.classList.contains('pilih'); });
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (a[i]) a[i].classList.remove('pilih'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; if (a[i]) a[i].classList.add('pilih'); }
    if (e.key === 'Enter' && a[i]) { location.hash = a[i].getAttribute('href'); h.hidden = true; e.target.blur(); }
    if (e.key === 'Escape') h.hidden = true;
  }
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && $('#cariGlobal')) { e.preventDefault(); $('#cariGlobal').focus(); }
});
document.addEventListener('click', function (e) { var h = $('#hasilCari'); if (h && !h.hidden && !e.target.closest('.cari')) h.hidden = true; if (e.target.closest('#hasilCari a')) h.hidden = true; });

/* =========================== LAYAR PUBLIK =========================== */
var Layar = {
  handler: null, cfg: null,
  tampilkan: function (id, q) {
    document.body.classList.remove('app'); Shell.dibuat = false; Router.ctx = null; Modal.tutup();
    if ((id === 'login' || id === 'darurat') && Sesi.token && Sesi.boot) { location.replace('#/dashboard'); return; }
    try { this.cfg = this.cfg || JSON.parse(localStorage.getItem('siapin_cfg') || 'null'); } catch (e) { }
    this.handler = this.aksi;
    this[id](q || {});
  },
  kartu: function (isi) {
    var c = this.cfg || {}, foto = !Aset.tanpa('gedung');
    $('#app').innerHTML = '<main class="layar' + (foto ? ' berfoto' : '') + '">' +
      (foto ? '<aside class="layar-foto" aria-hidden="true" style="' + (typeof latarGedung === 'function' ? latarGedung(c) : '') + '">' + Aset.img('gedung', 'alt="" class="foto-latar"') + Aset.img('gedung', 'alt="" class="foto-gedung"') +
        '<div class="layar-cap"><span class="layar-logo">' + Aset.img('logo', 'alt=""') + '</span><b>' + esc(c.namaSekolah || 'UPT SMP Negeri 4 Gresik') + '</b><span>Catatan kedisiplinan dan kebaikan siswa</span></div></aside>' : '') +
      '<div class="kartu-layar">' + isi + '</div></main>';
  },
  kepala: function () {
    var c = this.cfg || {};
    return '<div class="logo-kotak">' + Aset.img('logo', 'alt="Logo ' + esc(c.namaSekolah || 'sekolah') + '"') + '</div><h1>SIAPIN</h1><p class="sub">Sistem Aplikasi Positif dan Negatif</p>';
  },
  ilustrasi: function () { return Aset.tanpa('gedung') ? '' : '<div class="ilustrasi">' + Aset.img('gedung', 'alt="Gedung sekolah" class="foto-gedung"') + '</div>'; },
  kaki: function () { var c = this.cfg || {}; return '<p class="kaki">' + esc(c.namaSekolah || 'UPT SMP Negeri 4 Gresik') + (c.tahunAjaran ? ' · Tahun Ajaran ' + esc(c.tahunAjaran) : '') + '</p>'; },
  login: function () {
    var self = this;
    if (!API.siap()) { this.kartu(this.kepala() + '<div class="kosong">' + ikon('settings') + '<h3>Konfigurasi belum lengkap</h3><p>Isi URL Aplikasi Web (/exec) di berkas <b>js/config.js</b>, lalu unggah ulang ke GitHub.</p></div>'); return; }
    var gambar = function () {
      var c = self.cfg || {}, adaGoogle = !!c.googleClientId;
      self.kartu(self.kepala() + self.ilustrasi() +
        (adaGoogle ? '<div class="tombol-google" id="gBtn"><div class="rangka" style="height:52px;width:100%;border-radius:12px"></div></div><div class="atau">atau</div>' : '') +
        '<button class="tbl garis-biru penuh" data-aksi="tampilSandi" id="tSandi"' + (adaGoogle ? '' : ' hidden') + '>' + ikon('key') + ' Masuk dengan email/username & kata sandi</button>' +
        '<form id="fLogin" data-submit="masukSandi"' + (adaGoogle ? ' hidden' : '') + '>' +
        '<div class="field"><label for="lEmail">Email atau username</label><input class="inp" id="lEmail" type="text" inputmode="email" autocapitalize="none" spellcheck="false" autocomplete="username" required placeholder="nama@sekolah.sch.id"></div>' +
        '<div class="field"><label for="lSandi">Kata sandi</label><input class="inp" id="lSandi" type="password" autocomplete="current-password" required></div>' +
        '<button class="tbl penuh tbl-google" type="submit">Masuk</button></form>' +
        (c.daftar !== false ? '<p class="ajak-daftar">Belum punya akun? <a href="#/daftar">Daftar di sini</a></p>' : '') + self.kaki());   // v1.7: langsung tampil saat pertama dibuka (bawaan pendaftaran Ya)
      if (adaGoogle) self.pasangGoogle(c.googleClientId);
    };
    gambar();
    API.panggil('auth.config', {}, { diam: true }).then(function (c) {
      var berubah = hashData(c) !== hashData(self.cfg); self.cfg = c; try { localStorage.setItem('siapin_cfg', JSON.stringify(c)); } catch (e) { }
      if (berubah && Router.parse().id === 'login') {                    /* gambar ulang tanpa menghapus isian yang sudah diketik */
        var e1 = $('#lEmail'), s1 = $('#lSandi'), em = e1 ? e1.value : '', sd = s1 ? s1.value : '', fok = document.activeElement && document.activeElement.id;
        gambar(); if (em && $('#lEmail')) $('#lEmail').value = em; if (sd && $('#lSandi')) $('#lSandi').value = sd; if (fok && $('#' + fok)) $('#' + fok).focus();
      }
    }).catch(function (e) { if (!self.cfg) toast(e.message, 'galat'); });
    API.hangatkan('login');
  },
  pasangGoogle: function (cid) {
    var self = this, el = $('#gBtn');
    muatSkrip('https://accounts.google.com/gsi/client').then(function () {
      if (!el.isConnected) return;
      google.accounts.id.initialize({ client_id: cid, callback: function (r) { self.masuk('auth.google', { credential: r.credential }); }, ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_prompt: true });
      el.innerHTML = '';
      google.accounts.id.renderButton(el, { theme: 'filled_blue', size: 'large', shape: 'rectangular', text: 'signin_with', locale: 'id', logo_alignment: 'left', width: Math.min(400, Math.max(240, el.offsetWidth || 360)) });
    }).catch(function () { el.innerHTML = '<p class="bantu">Tombol Google tidak dapat dimuat (periksa koneksi). Gunakan email & kata sandi.</p>'; var t = $('#tSandi'); if (t) t.click(); });
  },
  masuk: function (aksi, payload, tbl) {
    if (tbl) tbl.classList.add('sibuk');
    Data.hapusSemua();
    var muat = (Halaman.dashboard && Halaman.dashboard.muat) ? Halaman.dashboard.muat({}) : [];
    T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];                                      // cache dashboard sudah terisi dari _sesudah → 1 panggilan
      var lanjut = function (b) { Sesi.terapkanBoot(b); location.hash = '#/dashboard'; Setelah.masuk(); };
      if (boot && boot.ok) lanjut(boot.data); else return API.panggil('auth.boot', {}).then(lanjut);
    }).catch(function (e) {
      if (tbl) tbl.classList.remove('sibuk');
      if (e.code === 'TIDAK_TERDAFTAR' || e.code === 'MENUNGGU') { Layar.pesanTolak = e.message; location.hash = '#/ditolak'; return; }
      toast(e.message, 'galat');
    });
  },
  darurat: function () {
    this.kartu(this.kepala() + '<p class="pita" style="margin-top:20px">' + ikon('shield', 'k') + ' Akses darurat</p>' +
      '<form data-submit="masukDarurat" id="fDar"><div class="field"><label for="dUser">Nama pengguna</label><input class="inp" id="dUser" autocomplete="username" required></div>' +
      '<div class="field"><label for="dPass">Kata sandi</label><input class="inp" id="dPass" type="password" autocomplete="current-password" required></div>' +
      '<button class="tbl penuh tbl-google" type="submit">Masuk</button></form><p class="kaki"><a href="#/login">← Kembali ke halaman masuk</a></p>');
  },
  ditolak: function () {
    var c = this.cfg || {}, tunggu = /menunggu persetujuan/i.test(this.pesanTolak || '');
    this.kartu('<span class="pita">' + ikon('shield', 'k') + ' SIAPIN • ' + esc(c.namaSekolah || 'UPT SMP Negeri 4 Gresik') + '</span>' +
      '<div class="lingkar-ilustrasi' + (tunggu ? ' tunggu' : '') + '">' + ikon(tunggu ? 'schedule' : 'lock', 'b').replace('class="ik b"', 'class="ik" style="width:96px;height:96px"') + '</div>' +
      '<h1 style="font-size:28px;font-weight:600">' + (tunggu ? 'Menunggu persetujuan' : 'Akun belum terdaftar') + '</h1><p class="sub" style="margin:10px auto 30px;max-width:400px;line-height:1.7">' + esc(this.pesanTolak || 'Akun Anda belum terdaftar di SIAPIN.') + '</p>' +
      (!tunggu && c.daftar ? '<a class="tbl penuh tbl-google" href="#/daftar" style="margin-bottom:10px">' + ikon('person_add') + ' Daftar akun</a>' : '') +
      '<a class="tbl lembut penuh tbl-google" href="#/login">' + ikon('arrow_back') + ' Kembali ke halaman masuk</a>');
    try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { }
  },
  /* v1.6: pendaftaran akun mandiri — aktif setelah disetujui Admin */
  daftar: function () {
    var self = this, c = this.cfg || {};
    if (!API.siap()) return this.login();
    if (c.daftar === false) { this.kartu(this.kepala() + '<div class="kosong">' + ikon('lock') + '<h3>Pendaftaran ditutup</h3><p>Hubungi Admin sekolah untuk dibuatkan akun.</p></div><p class="kaki"><a href="#/login">Kembali ke halaman masuk</a></p>'); return; }
    var peran = c.peranDaftar || ['Guru Mapel', 'Wali Kelas', 'BK', 'Kesiswaan'], adaGoogle = !!c.googleClientId;
    this.kartu(this.kepala().replace('<p class="sub">Sistem Aplikasi Positif dan Negatif</p>', '') +
      '<div class="judul-daftar"><h2>Daftar akun</h2><p>Isi data Anda. Akun aktif setelah diperiksa Admin sekolah.</p></div>' +
      '<form id="fDaftar" data-submit="kirimDaftar" class="form-daftar" novalidate>' +
      '<div class="field"><label for="rNama">Nama lengkap & gelar</label><input class="inp" id="rNama" autocomplete="name" placeholder="Ibu Siti Aminah, S.Pd" required></div>' +
      '<div class="baris"><div class="field"><label for="rPeran">Tugas di sekolah</label><select class="inp" id="rPeran" data-change="peranDaftar">' + peran.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="rKelas">Kelas <span class="opsi">(bila ada)</span></label><input class="inp" id="rKelas" placeholder="7A, 7B"></div></div>' +
      '<div class="baris"><div class="field"><label for="rNip">NIP <span class="opsi">(opsional)</span></label><input class="inp" id="rNip" inputmode="numeric"></div>' +
      '<div class="field"><label for="rHp">No. HP <span class="opsi">(opsional)</span></label><input class="inp" id="rHp" inputmode="tel" autocomplete="tel"></div></div>' +
      (adaGoogle ? '<div class="pilih-cara" role="tablist" aria-label="Cara masuk nanti">' : '<div hidden>') +
        '<button type="button" role="tab" aria-selected="true" class="aktif" data-aksi="caraDaftar" data-c="sandi">' + ikon('key', 'k') + 'Email/username & sandi</button>' +
        (adaGoogle ? '<button type="button" role="tab" aria-selected="false" data-aksi="caraDaftar" data-c="google">' + ikon('account_circle', 'k') + 'Akun Google</button>' : '') + '</div>' +
      '<div id="caraSandi"><div class="field"><label for="rAkun">Email atau username</label><input class="inp" id="rAkun" autocapitalize="none" spellcheck="false" autocomplete="username" placeholder="nama@gmail.com atau siti.aminah"><span class="bantu">Username: 3–30 huruf kecil/angka, boleh titik, garis bawah, atau tanda hubung.</span></div>' +
      '<div class="baris"><div class="field"><label for="rSandi">Kata sandi</label><input class="inp" id="rSandi" type="password" autocomplete="new-password" placeholder="min. 8, huruf & angka"></div>' +
      '<div class="field"><label for="rSandi2">Ulangi kata sandi</label><input class="inp" id="rSandi2" type="password" autocomplete="new-password"></div></div>' +
      '<button class="tbl penuh tbl-google" type="submit">' + ikon('person_add') + ' Kirim pendaftaran</button></div>' +
      '<div id="caraGoogle" hidden><p class="bantu" style="margin:0 0 10px">Lengkapi data di atas, lalu pilih akun Google Anda. Nanti Anda masuk dengan tombol Google.</p><div class="tombol-google" id="gDaftar"></div></div>' +
      '</form><p class="ajak-daftar">Sudah punya akun? <a href="#/login">Masuk</a></p>' + this.kaki());
    var gPasang = false;
    this.aksiDaftar = {
      caraDaftar: function (el) {
        var g = el.getAttribute('data-c') === 'google';
        $$('.pilih-cara button').forEach(function (b) { var on = b === el; b.classList.toggle('aktif', on); b.setAttribute('aria-selected', on); });
        $('#caraSandi').hidden = g; $('#caraGoogle').hidden = !g;
        if (g && !gPasang) {
          gPasang = true;
          muatSkrip('https://accounts.google.com/gsi/client').then(function () {
            google.accounts.id.initialize({ client_id: c.googleClientId, callback: function (r) { self.kirimDaftar({ credential: r.credential }); }, ux_mode: 'popup', auto_select: false });
            google.accounts.id.renderButton($('#gDaftar'), { theme: 'outline', size: 'large', text: 'signup_with', locale: 'id', width: Math.min(400, Math.max(240, $('#gDaftar').offsetWidth || 360)) });
          }).catch(function () { $('#gDaftar').innerHTML = '<p class="bantu">Tombol Google tidak dapat dimuat. Gunakan email/username & sandi.</p>'; });
        }
      }
    };
  },
  kirimDaftar: function (ekstra) {
    var v = function (id) { return ($('#' + id) || {}).value || ''; }, f = $('#fDaftar'), tbl = $('button[type=submit]', f);
    $$('.inp.salah', f).forEach(function (x) { x.classList.remove('salah'); });
    var salah = function (id, pesan) { var el = $('#' + id); if (el) { el.classList.add('salah'); el.focus(); } toast(pesan, 'galat'); };
    if (!ekstra && v('rNama').trim().length < 3) return salah('rNama', 'Tulis nama lengkap Anda.');
    if (!ekstra) {
      if (!v('rAkun').trim()) return salah('rAkun', 'Tulis email atau username.');
      if (v('rSandi').length < 8 || !/[A-Za-z]/.test(v('rSandi')) || !/\d/.test(v('rSandi'))) return salah('rSandi', 'Kata sandi minimal 8 karakter, memuat huruf dan angka.');
      if (v('rSandi') !== v('rSandi2')) return salah('rSandi2', 'Ulangan kata sandi tidak sama.');
    }
    var data = Object.assign({ nama: v('rNama'), peran: v('rPeran'), kelas: v('rKelas'), nip: v('rNip'), hp: v('rHp') }, ekstra || { akun: v('rAkun').trim().toLowerCase(), sandi: v('rSandi') });
    if (tbl) tbl.classList.add('sibuk');
    T('auth.daftar', data).then(function (r) {
      Layar.kartu(Layar.kepala() + '<div class="selesai-daftar"><div class="lingkar-ilustrasi tunggu">' + ikon('schedule', 'b').replace('class="ik b"', 'class="ik" style="width:72px;height:72px"') + '</div>' +
        '<h2>Pendaftaran terkirim</h2><p>' + esc(r.pesan) + '</p><p class="akun-daftar">Akun: <b>' + esc(r.akun) + '</b></p></div>' +
        '<a class="tbl penuh tbl-google" href="#/login">' + ikon('arrow_back') + ' Kembali ke halaman masuk</a>' + Layar.kaki());
    }).catch(function (e) { if (tbl) tbl.classList.remove('sibuk'); if (e.fields && e.fields.akun) salah('rAkun', e.message); else if (e.fields && e.fields.nama) salah('rNama', e.message); else toast(e.message, 'galat'); });
  },
  verifikasi: function (q) {
    var self = this;
    this.kartu(this.kepala() + '<div id="hasilVer" style="margin-top:26px"><div class="rangka" style="height:140px"></div></div>' + this.kaki());
    API.panggil('surat.verifikasi', { i: q.i || '', k: q.k || '' }, { diam: true }).then(function (r) {
      $('#hasilVer').innerHTML = r.valid
        ? '<div class="lingkar-ilustrasi" style="width:120px;height:120px;margin:0 auto 18px;background:var(--hijau-bg);color:var(--hijau)">' + ikon('verified').replace('class="ik"', 'class="ik" style="width:64px;height:64px"') + '</div><h2 style="font-size:22px">Surat Asli & Terdaftar</h2>' +
          '<div class="kertas" style="text-align:left;margin-top:18px"><table><tr><td>Nomor</td><td>: <b>' + esc(r.nomor) + '</b></td></tr><tr><td>Nama siswa</td><td>: ' + esc(r.nama) + '</td></tr><tr><td>Kelas</td><td>: ' + esc(r.kelas) + '</td></tr><tr><td>Diterbitkan</td><td>: ' + esc(r.tanggal) + '</td></tr><tr><td>Oleh</td><td>: ' + esc(r.penerbit) + '</td></tr><tr><td>Sekolah</td><td>: ' + esc(r.sekolah) + '</td></tr></table></div>'
        : '<div class="lingkar-ilustrasi" style="width:120px;height:120px;margin:0 auto 18px;background:var(--merah-bg);color:var(--merah)">' + ikon('cancel').replace('class="ik"', 'class="ik" style="width:64px;height:64px"') + '</div><h2 style="font-size:22px">Surat Tidak Terverifikasi</h2><p class="sub" style="margin-top:8px">Kode QR tidak cocok dengan arsip SIAPIN. Hubungi sekolah untuk memastikan keaslian surat.</p>';
    }).catch(function (e) { $('#hasilVer').innerHTML = kosong('Tidak dapat memeriksa', e.message, 'wifi_off'); });
  },
  aksi: {
    tampilSandi: function (el) { el.hidden = true; $('#fLogin').hidden = false; $('#lEmail').focus(); },
    masukSandi: function (f) { Layar.masuk('auth.sandi', { email: $('#lEmail').value, sandi: $('#lSandi').value }, $('button[type=submit]', f)); },
    masukDarurat: function (f) { Layar.masuk('auth.darurat', { username: $('#dUser').value, password: $('#dPass').value }, $('button[type=submit]', f)); },
    kirimDaftar: function () { Layar.kirimDaftar(); },
    caraDaftar: function (el) { if (Layar.aksiDaftar) Layar.aksiDaftar.caraDaftar(el); },
    peranDaftar: function () { }
  }
};

/* =========================== SETELAH MASUK: prefetch, lencana berkala =========================== */
var Setelah = {
  jalan: false,
  masuk: function () {
    if (this.jalan) return; this.jalan = true;
    Pasang.tampilkan();
    setTimeout(function () {                                        // prefetch 4 menu teratas milik peran saat idle
      if (!Sesi.boot) return;
      var daftar = [];
      Sesi.boot.menu.filter(function (m) { return m.id !== 'rapor'; }).slice(0, 7).forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
      Data.prefetch(daftar);
    }, 1200);
    var niat = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
        var r = a.getAttribute('href').slice(2).split('?')[0].split('/'), id = r[0] === 'siswa' && r[1] ? 'detail' : r[0], d = Halaman[id];
        var kunci = a.getAttribute('href'); if (!d || !d.muat || Date.now() - (niat[kunci] || 0) < 30000) return;
        niat[kunci] = Date.now(); Data.prefetch(d.muat(id === 'detail' ? { nis: decodeURIComponent(r[1]) } : {}), true);
      }, { passive: true });
    });
    var terakhir = Date.now(), versi = Sesi.boot && Sesi.boot.versiData;
    ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { terakhir = Date.now(); }, { passive: true }); });
    var cek = function () {
      if (document.hidden || !Sesi.token || !Sesi.boot || !navigator.onLine) return;
      API.panggil('badge.cek', {}, { diam: true }).then(function (b) {
        Shell.badge(b);
        if (versi && b.versiData && b.versiData !== versi) { Data.tandaiBasi(); Router.segarkanDiam(); }
        versi = b.versiData;
      }).catch(function () { });
    };
    Setelah.cekBadge = cek;
    (function putar() { setTimeout(function () { cek(); putar(); }, Date.now() - terakhir > 120000 ? 180000 : 60000); })();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) cek(); });
  }
};

/* =========================== PWA =========================== */
var Pasang = {
  evt: null, siap: false,
  tampilkan: function (paksa) {
    var self = this;
    if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (!this.evt && !(ios && paksa)) { if (paksa) toast('Buka menu browser → "Instal aplikasi" / "Tambahkan ke layar utama".', 'info', 6000); return; }
    try { if (!paksa && Date.now() - Number(localStorage.getItem('siapin_tolak_pasang') || 0) < 14 * 864e5) return; } catch (e) { }
    if ($('.pita-pasang')) return;
    var p = document.createElement('div'); p.className = 'pita-pasang';
    p.innerHTML = '<img src="img/icon-192.png" alt=""><div><b>Pasang SIAPIN</b>' + (ios && !this.evt ? 'Ketuk tombol Bagikan ⬆ lalu "Tambahkan ke Layar Utama".' : 'Buka lebih cepat dari layar utama HP/laptop.') + '</div>' +
      (this.evt ? '<button class="tbl kecil" data-p="ya">Pasang</button>' : '') + '<button class="ikon-tbl" data-p="tutup" aria-label="Tutup">' + ikon('close') + '</button>';
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      if (b.getAttribute('data-p') === 'ya' && self.evt) { self.evt.prompt(); self.evt.userChoice.then(function () { self.evt = null; self.siap = false; }); }
      else try { localStorage.setItem('siapin_tolak_pasang', Date.now()); } catch (x) { }
      p.remove();
    });
    document.body.appendChild(p);
  }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.evt = e; Pasang.siap = true; if (Sesi.token && Sesi.boot) Pasang.tampilkan(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });

/* =========================== MULAI =========================== */
(function mulai() {
  Sesi.muat();
  if (Sesi.token && Diam.habis()) { Sesi.hapus(); setTimeout(function () { toast(Diam.PESAN, 'peringatan', 8000); }, 400); }   // v1.5: 60 menit tanpa aktivitas
  else if (Sesi.token && !Diam.terakhir()) Diam.catat(true);
  Diam.pasang();
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  var r = Router.parse();
  API.hangatkan('app');
  if (RUTE_PUBLIK[r.id]) return Router.tampilkan();
  if (!Sesi.token) { location.replace('#/login'); return Router.tampilkan(); }
  var bootLama = Sesi.bootTersimpan();
  if (bootLama) {                                                  // buka ulang / F5: 0 menunggu
    Sesi.terapkanBoot(bootLama); Data.pulihkanSesi();
    if (!r.id) location.replace('#/dashboard');
    Router.tampilkan();
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); }
      Setelah.masuk();
    }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); else Setelah.masuk(); });
  } else {
    $('#app').innerHTML = '<main class="layar"><div class="kartu-layar"><div class="logo-kotak"><img src="img/logo-160.png" alt=""></div><h1>SIAPIN</h1><p class="sub">Memuat…</p></div></main>';
    API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); if (!r.id) location.replace('#/dashboard'); Router.tampilkan(); Setelah.masuk(); })
      .catch(function (er) { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); location.replace('#/login'); Router.tampilkan(); } else $('#app').innerHTML = '<main class="layar"><div class="kartu-layar">' + kosong('Tidak dapat terhubung', er.message, 'wifi_off', '<button class="tbl jarak" onclick="location.reload()">Coba lagi</button>') + '</div></main>'; });
  }
})();
