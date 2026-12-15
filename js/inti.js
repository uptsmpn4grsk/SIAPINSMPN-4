/* =====================================================================
 * inti.js — Klien API, lapisan data (SWR + batch + prefetch), sesi,
 * router instan, komponen UI (toast, modal, grafik SVG). Pola gas-scale-turbo2.
 * ===================================================================== */
'use strict';
var CFG = window.CONFIG || {};

/* =========================== UTILITAS =========================== */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BLN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tglLokal(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fmtTgl(t, panjang) { var m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return esc(t || '-'); return Number(m[3]) + ' ' + (panjang ? BLN_P : BLN)[Number(m[2]) - 1] + ' ' + m[1]; }
function fmtTglPendek(t) { var m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BLN[Number(m[2]) - 1] : esc(t); }
function inisial(n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase(); }
function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }
function bertanda(n) { n = Number(n || 0); return (n > 0 ? '+' : '') + n; }
function kondisi(p) { var b = (Sesi.boot && Sesi.boot.batas) || { wali: 70, bk: 50 }; p = Number(p); return p < b.bk ? 'panggil' : p < b.wali ? 'perhatian' : 'aman'; }
/* v1.5: keterangan siapa yang mengonfirmasi / menolak catatan */
function infoKonf(c) {
  if (!c || !c.konf_oleh || (c.status !== 'Terkonfirmasi' && c.status !== 'Ditolak')) return '';
  var tolak = c.status === 'Ditolak';
  return '<small class="info-konf' + (tolak ? ' tolak' : '') + '">' + ikon(tolak ? 'close' : 'check', 'k') + (tolak ? 'Ditolak' : 'Dikonfirmasi') + ' oleh ' + esc(c.konf_oleh) + (c.konf_at ? ' · ' + fmtTgl(String(c.konf_at).slice(0, 10)) : '') + '</small>';
}
function avatar(nama, foto, kelas, poin) {
  var k = kelas || (poin !== undefined ? { aman: '', perhatian: 'a', panggil: 'm' }[kondisi(poin)] : '');
  if (foto) return '<span class="ava ' + (kelas || '') + '"><img src="' + esc(foto) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.textContent=\'' + esc(inisial(nama)) + '\'"></span>';
  return '<span class="ava ' + k + '">' + esc(inisial(nama)) + '</span>';
}
function pilPoin(p, sufiks) { return '<span class="poin ' + kondisi(p) + '">' + esc(p) + (sufiks === false ? '' : ' Poin') + '</span>'; }
function poinTenang(p) { return '<span class="poin-teks ' + kondisi(p) + '">' + esc(p) + '</span>'; }
function lencana(teks, warna) { return '<span class="lencana l-' + (warna || 'abu') + '">' + esc(teks) + '</span>'; }
function lencanaStatus(s) { return lencana(s, { Terkonfirmasi: 'biru', Usulan: 'abu', Ditolak: 'merah', Aktif: 'hijau', Pindah: 'kuning', Lulus: 'biru', Draf: 'abu', Diterbitkan: 'hijau', Teladan: 'hijau', Baik: 'hijau', Pembinaan: 'kuning', Peringatan: 'merah', Nonaktif: 'merah', Valid: 'biru', Bermasalah: 'merah' }[s] || 'abu'); }
/* v1.7: penanda tenang — titik berwarna + teks, dipakai di tabel agar tidak penuh lencana */
function jenisTenang(j) { return '<span class="tanda ' + (j === 'Kebaikan' ? 't-biru' : 't-merah') + '"><i></i>' + esc(j) + '</span>'; }
function statusTenang(s) { return '<span class="tanda ' + ({ Terkonfirmasi: 't-redup', Usulan: 't-kuning', Ditolak: 't-merah', Aktif: 't-redup', Nonaktif: 't-merah', Pindah: 't-kuning', Lulus: 't-biru', Teladan: 't-hijau', Baik: 't-biru', Pembinaan: 't-kuning', Peringatan: 't-merah' }[s] || 't-redup') + '"><i></i>' + esc(s) + '</span>'; }
function teksPoin(p) { p = Number(p); return '<span class="' + (p < 0 ? 'angka-min' : 'angka-plus') + '">' + bertanda(p) + '</span>'; }
function kosong(judul, pesan, ik, tombol) { return '<div class="kosong">' + ikon(ik || 'task_alt') + '<h3>' + esc(judul) + '</h3><p>' + esc(pesan || '') + '</p>' + (tombol || '') + '</div>'; }
function bacaBerkas(file) { return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = gagal; r.readAsDataURL(file); }); }
/* Kecilkan gambar di peramban sebelum dikirim (hemat kuota & cepat) */
function kecilkanGambar(file, maks, mutu, png) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      var g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(png ? { data: c.toDataURL('image/png'), mime: 'image/png', nama: file.name } : { data: c.toDataURL('image/jpeg', mutu || .82), mime: 'image/jpeg', nama: file.name });
    };
    img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}
var _vendor = {};
function muatSkrip(src) { if (!_vendor[src]) _vendor[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete _vendor[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); return _vendor[src]; }
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function base64KeBlob(b64, mime) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); }
function waLink(hp, pesan) { var n = String(hp || '').replace(/\D/g, ''); if (n.indexOf('0') === 0) n = '62' + n.slice(1); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(pesan || ''); }

/* =========================== UI: toast, muat, modal =========================== */
var Muat = {
  n: 0, t: null,
  mulai: function () { var b = $('#muat'); this.n++; if (!b) return; b.classList.add('jalan'); b.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '70%'; }, 400); },
  selesai: function () { var b = $('#muat'), self = this; this.n = Math.max(0, this.n - 1); if (!b || this.n) return; b.style.width = '100%'; setTimeout(function () { if (!self.n) { b.classList.remove('jalan'); b.style.width = '0'; } }, 250); }
};
function toast(pesan, jenis, ms) {
  var w = $('#toast'); if (!w) return;
  var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  t.innerHTML = ikon({ sukses: 'check_circle', galat: 'error', peringatan: 'warning' }[jenis] || 'info') + '<div>' + esc(pesan) + '</div>';
  w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, ms || (jenis === 'galat' ? 6000 : 3200));
}
function galatKeToast(er) { if (er && er.code === 'AUTH_REQUIRED') return; toast((er && er.message) || 'Terjadi kesalahan.', 'galat'); }
var Modal = {
  buka: function (o) {
    Modal.tutup();
    var l = document.createElement('div'); l.className = 'lapis'; l.id = 'modal';
    l.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul || '') + '"><div class="m-kepala"><h2>' + esc(o.judul || '') + '</h2><button class="ikon-tbl" data-tutup aria-label="Tutup">' + ikon('close') + '</button></div><div class="m-isi">' + (o.isi || '') + '</div>' + (o.kaki === false ? '' : '<div class="m-kaki">' + (o.kaki || '<button class="tbl garis" data-tutup>Tutup</button>') + '</div>') + '</div>';
    l.addEventListener('mousedown', function (e) { if (e.target === l && !o.tetap) Modal.tutup(); });
    l.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) Modal.tutup(); });
    document.body.appendChild(l);
    var f = l.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 50);
    Modal._esc = function (e) { if (e.key === 'Escape') Modal.tutup(); }; document.addEventListener('keydown', Modal._esc);
    return l;
  },
  tutup: function () { var m = $('#modal'); if (m) m.remove(); if (Modal._esc) document.removeEventListener('keydown', Modal._esc); },
  konfirmasi: function (judul, pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var m = Modal.buka({ judul: judul, isi: '<p style="color:var(--teks-2);font-size:15px">' + pesan + '</p>' + (o.isiTambah || ''),
        kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl ' + (o.bahaya ? 'merah' : '') + '" data-ya>' + esc(o.ya || 'Ya, lanjutkan') + '</button>' });
      m.querySelector('[data-ya]').onclick = function () { var nilai = o.ambil ? o.ambil(m) : true; if (nilai === null) return; Modal.tutup(); ok(nilai); };
      m.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) ok(false); });
    });
  }
};
function menuPop(anchor, html) {
  var lama = $('.menu-pop'); if (lama) { lama.remove(); if (lama._anchor === anchor) return null; }
  var m = document.createElement('div'); m.className = 'menu-pop'; m.innerHTML = html; m._anchor = anchor; document.body.appendChild(m);
  var r = anchor.getBoundingClientRect(), w = m.offsetWidth;
  if (anchor.closest && anchor.closest('.sisi')) { m.style.top = Math.max(10, Math.min(r.bottom - m.offsetHeight, innerHeight - m.offsetHeight - 10)) + 'px'; m.style.left = Math.min(r.right + 10, innerWidth - w - 10) + 'px'; return pasangTutupPop(m); }
  m.style.top = Math.min(r.bottom + 8, innerHeight - m.offsetHeight - 10) + 'px'; m.style.left = Math.max(10, Math.min(r.right - w, innerWidth - w - 10)) + 'px';
  return pasangTutupPop(m);
}
function pasangTutupPop(m) {
  setTimeout(function () { document.addEventListener('click', function tutup(e) { if (!m.contains(e.target) || e.target.closest('button,a')) { m.remove(); document.removeEventListener('click', tutup); } }); }, 0);
  return m;
}

/* =========================== KLIEN API =========================== */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('piket.data rapor.data auth.config auth.boot badge.cek dash.data siswa.list siswa.detail catatan.list bukti.lihat rekap.data surat.list surat.unduh surat.verifikasi aturan.list kelas.list pengguna.list pengaturan.get log.list impor.pindai impor.lamaPindai siswa.naikPindai aset.lihat aset.ttd laporan.list laporan.unduh cadangan.data arsip.info arsip.catatan lulusan.info lulusan.data');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  putus: false, lastMs: 0, versiServer: '',
  siap: function () { return CFG.GAS_API_URL && !/GANTI|XXXX/.test(CFG.GAS_API_URL); },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: Sesi.token || '', payload: payload || {} };
    if (!this.siap()) return Promise.reject(new ApiError('CONFIG', 'Konfigurasi belum lengkap: isi URL /exec di js/config.js.'));
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },     // simple request: tanpa preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; Offline.set(false);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2 && !/tidak valid/.test(err.message)) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; if (!navigator.onLine) Offline.set(true);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (/tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa internet Anda.'));
      });
  },
  hangatkan: function (lingkup) {
    if (!this.siap()) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var Offline = { set: function (v) { var el = $('#offline'); if (el) el.hidden = !v; } };
window.addEventListener('offline', function () { Offline.set(true); });
window.addEventListener('online', function () { Offline.set(false); Router.segarkanDiam(); });

/* =========================== LAPISAN DATA (SWR) =========================== */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    if (o.paksa) (p = Object.assign({}, p || {}))._fresh = true;
    return this._jaringan(a, p, k, false);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : undefined; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /* Setelah TULIS: data dari _sesudah langsung segar (0 panggilan tambahan); data lain ditandai basi lalu
     disegarkan di latar dalam 1 batch, sehingga pindah menu tetap instan dan data baru muncul otomatis. */
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this, segar = {};
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) { var k = self.kunci(q[0], q[1]); self.c[k] = { d: r.data, t: Date.now(), h: hashData(r.data) }; segar[k] = 1; } });
    Object.keys(c).forEach(function (k) { if (!segar[k]) c[k].basi = true; });
    var ulang = Object.keys(c).filter(function (k) { return !segar[k] && Date.now() - c[k].t < 600000 && k.indexOf('bukti.lihat') !== 0 && k.indexOf('auth.config') !== 0; })
      .sort(function (a, b) { return c[b].t - c[a].t; }).slice(0, 10);
    setTimeout(function () { ulang.forEach(function (k) { var i = k.indexOf('|'); self._jaringan(k.slice(0, i), JSON.parse(k.slice(i + 1)), k, true); }); }, 50);
    this.simpanSesi();
  },
  tandaiBasi: function () { var c = this.c; Object.keys(c).forEach(function (k) { c[k].basi = true; }); },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('bukti.lihat') !== 0 && k.indexOf('surat.unduh') !== 0 && k.indexOf('aset.') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* =========================== SESI =========================== */
var Sesi = {
  token: '', me: null, uid: '', boot: null,
  muat: function () {
    try { this.token = localStorage.getItem('siapin_token') || ''; this.me = JSON.parse(localStorage.getItem('siapin_me') || 'null'); } catch (e) { this.token = ''; }
    this.uid = this.me ? this.me.email : '';
  },
  simpan: function (token, me) {
    this.token = token; this.me = me; this.uid = me.email;
    try { localStorage.setItem('siapin_token', token); localStorage.setItem('siapin_me', JSON.stringify(me)); } catch (e) { }
    if (window.Diam) Diam.catat(true);
  },
  simpanToken: function (t) { this.token = t; try { localStorage.setItem('siapin_token', t); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(localStorage.getItem('siapin_boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b) {
    var lama = this.boot; this.boot = b;
    if (b && b.me) { var foto = this.me && this.me.foto; this.me = Object.assign({}, b.me, { foto: foto || b.me.foto }); try { localStorage.setItem('siapin_me', JSON.stringify(this.me)); } catch (e) { } }
    try { localStorage.setItem('siapin_boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    if (window.Shell) { if (!lama || hashData(lama.menu) !== hashData(b.menu) || hashData(lama.branding) !== hashData(b.branding)) Shell.gambar(); else Shell.badge(); }
  },
  hapus: function () {
    Data.hapusSemua();
    try { localStorage.removeItem('siapin_token'); localStorage.removeItem('siapin_me'); localStorage.removeItem('siapin_boot_' + this.uid); } catch (e) { }
    this.token = ''; this.me = null; this.boot = null; this.uid = ''; HST = {};
  },
  berakhir: function (pesan) {
    if (!this.token) return;
    this.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'peringatan'); location.hash = '#/login';
  },
  boleh: function (id) { return !!(this.boot && this.boot.menu.some(function (m) { return m.id === id; })); },
  izin: function (k) { return !!(this.boot && this.boot.izin && this.boot.izin[k]); }
};

/* v1.5: keluar otomatis bila 60 menit tanpa aktivitas (dihitung bersama di semua tab browser) */
var Diam = {
  BATAS: 60 * 60000, K: 'siapin_aktif', t: 0, PESAN: 'Anda keluar otomatis karena tidak ada aktivitas selama 60 menit. Silakan masuk lagi.',
  catat: function (paksa) { var n = Date.now(); if (!paksa && n - this.t < 15000) return; this.t = n; try { localStorage.setItem(this.K, String(n)); } catch (e) { } },
  terakhir: function () { try { return Number(localStorage.getItem(this.K)) || 0; } catch (e) { return 0; } },
  habis: function () { var t = this.terakhir(); return !!t && Date.now() - t > this.BATAS; },
  keluar: function () {
    if (!Sesi.token) return;
    try { Modal.tutup(); } catch (e) { } var p = $('.menu-pop'); if (p) p.remove();
    if (window.Shell) Shell.dibuat = false; document.body.classList.remove('app');
    Sesi.berakhir(this.PESAN);
  },
  periksa: function () { if (Sesi.token && this.habis()) { this.keluar(); return true; } return false; },
  pasang: function () {
    var self = this;
    var aktif = function () { if (!Sesi.token || Date.now() - self.t < 15000) return; if (!self.periksa()) self.catat(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove', 'scroll'].forEach(function (ev) { document.addEventListener(ev, aktif, { passive: true, capture: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { self.t = 0; aktif(); } });
    setInterval(function () { self.periksa(); }, 30000);
    window.addEventListener('storage', function (e) { if (e.key === 'siapin_token' && !e.newValue && Sesi.token) { if (window.Shell) Shell.dibuat = false; document.body.classList.remove('app'); Sesi.hapus(); location.hash = '#/login'; } });
  }
};

/* =========================== ROUTER =========================== */
var Halaman = {}, HST = {};
var RUTE_PUBLIK = { login: 1, darurat: 1, ditolak: 1, verifikasi: 1, daftar: 1 };
var Router = {
  seq: 0, ctx: null, rute: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = (location.hash || '').replace(/^#\/?/, ''), bagian = h.split('?'), jalur = bagian[0].split('/'), q = {};
    (bagian[1] || '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = decodeURIComponent(i < 0 ? '' : kv.slice(i + 1).replace(/\+/g, ' ')); });
    var id = jalur[0] || '';
    if (id === 'siswa' && jalur[1]) { id = 'detail'; q.nis = jalur[1]; }
    return { id: id, q: q };
  },
  ke: function (hash) { if (location.hash === hash) Router.tampilkan(); else location.hash = hash; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = Router.parse(), id = r.id;
    if (RUTE_PUBLIK[id]) return Layar.tampilkan(id, r.q);
    if (!Sesi.token) { location.replace('#/login'); return; }
    if (!Sesi.boot) return;                                         // menunggu boot
    if (window.Layar) Layar.handler = null;
    if (!id || !Halaman[id] || (id !== 'detail' && !Sesi.boleh(id)) || (id === 'detail' && !Sesi.boleh('siswa'))) { location.replace('#/dashboard'); return; }
    Shell.pastikan();
    var def = Halaman[id], seq = ++Router.seq, isi = $('#isi'), panel = $('#panel');
    var el = document.createElement('div'); el.className = 'isi-hal';
    Data.dipakai = {};
    var ctx = Router.ctx = { id: id, q: r.q, seq: seq, el: el, panelHtml: '', handler: {}, _nanti: [], diam: !!opsi.diam,
      basi: function () { return seq !== Router.seq; },
      panel: function (h) { this.panelHtml = h; },
      aksi: function (nama, fn) { this.handler[nama] = fn; },
      nanti: function (fn) { this._nanti.push(fn); },
      hst: function () { return HST[id] = HST[id] || {}; }
    };
    var selesai = false, gulir = $('.utama') ? $('.utama').scrollTop : 0;
    if (!opsi.diam) {
      Shell.aktif(id, def.judul);
      setTimeout(function () { if (!selesai && !ctx.basi()) { isi.innerHTML = '<div class="isi-hal">' + (def.kerangka ? def.kerangka() : Rangka.umum()) + '</div>'; } }, 90);
    }
    return Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      selesai = true; if (ctx.basi()) return;
      isi.innerHTML = ''; isi.appendChild(el);
      if (opsi.diam) el.style.animation = 'none';
      panel.innerHTML = ctx.panelHtml || '';
      $('.utama').classList.toggle('ada-panel', !!ctx.panelHtml);
      document.title = (def.judul || 'SIAPIN') + ' · SIAPIN';
      if (opsi.diam) $('.utama').scrollTop = gulir; else if (!opsi.tetapGulir) $('.utama').scrollTop = 0;
      ctx._nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }).catch(function (er) {
      selesai = true; if (ctx.basi()) return;
      console.error(er);
      if (er && er.code === 'AUTH_REQUIRED') return;
      isi.innerHTML = '<div class="isi-hal"><div class="kartu">' + kosong('Gagal memuat halaman', er && er.message, 'wifi_off', '<button class="tbl jarak" onclick="Router.tampilkan()">' + ikon('refresh') + ' Coba lagi</button>') + '</div></div>';
      $('#panel').innerHTML = ''; $('.utama').classList.remove('ada-panel');
    });
  },
  segarkanDiam: debounce(function () {
    var c = Router.ctx; if (!c || !Halaman[c.id] || Halaman[c.id].segarDiam === false || $('#modal')) return;
    var aktif = document.activeElement; if (aktif && /INPUT|TEXTAREA|SELECT/.test(aktif.tagName) && $('#isi').contains(aktif)) return;
    Router.tampilkan({ diam: true });
  }, 150),
  muatUlang: function () { var h = $('.isi-hal'); if (h) h.classList.add('redup'); return Router.tampilkan({ diam: true }); }
};
/* v1.7: baris tabel ber-data-href bisa diklik seluruhnya (tombol/tautan di dalamnya tetap bekerja sendiri) */
document.addEventListener('click', function (e) {
  var tr = e.target.closest && e.target.closest('tr[data-href]'); if (!tr) return;
  if (e.target.closest('a,button,input,select,label,textarea') || (window.getSelection && String(getSelection()).length)) return;
  location.hash = tr.getAttribute('data-href');
});
/* Delegasi peristiwa: data-aksi (klik), data-input, data-change → handler halaman aktif */
['click', 'input', 'change', 'submit'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var atr = { click: 'data-aksi', input: 'data-input', change: 'data-change', submit: 'data-submit' }[ev];
    var t = e.target.closest && e.target.closest('[' + atr + ']'); if (!t) return;
    var nama = t.getAttribute(atr), c = Router.ctx;
    var fn = (Layar.handler && Layar.handler[nama]) || (c && c.handler[nama]) || (window.Global && Global[nama]);
    if (!fn) return;
    if (ev === 'submit' || (ev === 'click' && t.tagName === 'A' && t.getAttribute('href') === '#')) e.preventDefault();
    fn(t, e);
  });
});

/* =========================== KERANGKA MUAT =========================== */
var Rangka = {
  umum: function () { return '<div class="rangka judul"></div><div class="kartu">' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="rangka baris-r"></div>'; }).join('') + '</div>'; },
  dashboard: function () { return '<div class="rangka kotak" style="height:220px;margin-bottom:26px"></div><div class="grid g-dash"><div class="rangka kotak" style="height:330px"></div><div class="rangka kotak" style="height:330px"></div></div><div class="rangka kotak jarak" style="height:300px"></div>'; },
  tabel: function () { return '<div class="rangka judul"></div><div class="rangka kotak" style="height:70px;margin-bottom:26px"></div><div class="kartu">' + [1, 2, 3, 4, 5, 6, 7].map(function () { return '<div class="rangka baris-r" style="height:34px"></div>'; }).join('') + '</div>'; }
};

/* =========================== GRAFIK SVG =========================== */
function jalurHalus(pts) {
  if (!pts.length) return '';
  var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
  for (var i = 0; i < pts.length - 1; i++) {
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = 0.18;
    var c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t], c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    d += ' C' + c1[0].toFixed(1) + ',' + c1[1].toFixed(1) + ' ' + c2[0].toFixed(1) + ',' + c2[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
  }
  return d;
}
var _gid = 0;
function grafikGaris(o) {
  var W = o.lebar || 600, H = o.tinggi || 260, pl = o.sumbuY ? 40 : 14, pr = 14, pt = o.labelTitik ? 30 : 16, pb = 30, id = 'g' + (++_gid);
  var semua = []; o.seri.forEach(function (s) { s.data.forEach(function (v) { if (v !== null && v !== undefined) semua.push(v); }); });
  var maks = o.yMaks != null ? o.yMaks : Math.max(1, Math.max.apply(null, semua.concat([1]))) * 1.15, min = o.yMin != null ? o.yMin : 0;
  var n = o.label.length, x = function (i) { return pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)); }, y = function (v) { return pt + (1 - (v - min) / (maks - min || 1)) * (H - pt - pb); };
  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || 'Grafik') + '"><defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--primer)" stop-opacity=".22"/><stop offset="1" stop-color="var(--primer)" stop-opacity="0"/></linearGradient></defs>';
  if (o.sumbuY) { var langkah = o.langkahY || (maks - min) / 4; for (var vy = min; vy <= maks + 0.001; vy += langkah) { s += '<line class="sumbu" stroke-dasharray="4 4" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(vy) + '" y2="' + y(vy) + '"/><text x="' + (pl - 8) + '" y="' + (y(vy) + 4) + '" text-anchor="end">' + Math.round(vy) + '</text>'; } }
  else for (var i = 0; i < n; i++) s += '<line class="grid-v" x1="' + x(i) + '" x2="' + x(i) + '" y1="' + pt + '" y2="' + (H - pb) + '"/>';
  o.seri.forEach(function (sr, si) {
    var pts = []; sr.data.forEach(function (v, i) { if (v !== null && v !== undefined) pts.push([x(i), y(v), v, i]); });
    if (!pts.length) return;
    if (si === 0) s += '<path d="' + jalurHalus(pts) + ' L' + pts[pts.length - 1][0] + ',' + (H - pb) + ' L' + pts[0][0] + ',' + (H - pb) + ' Z" fill="url(#' + id + ')"/>';
    s += '<path class="' + (sr.kelas || 'garis-1') + '" d="' + jalurHalus(pts) + '"/>';
    if (sr.titik) pts.forEach(function (p) { s += '<circle class="titik-g" cx="' + p[0] + '" cy="' + p[1] + '" r="5.5"/>' + (o.labelTitik ? '<text class="label-titik" x="' + p[0] + '" y="' + (p[1] - 13) + '" text-anchor="middle">' + p[2] + '</text>' : ''); });
    if (o.aktif != null && sr.titikAktif !== false && si === 0) { var pa = pts.filter(function (p) { return p[3] === o.aktif; })[0]; if (pa) s += '<circle class="titik-g" cx="' + pa[0] + '" cy="' + pa[1] + '" r="6"/>'; }
  });
  o.label.forEach(function (l, i) { s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle"' + (i === o.aktif ? ' class="aktif-x"' : '') + '>' + esc(l) + '</text>'; });
  return s + '</svg>';
}
function grafikBatang(o) {
  var W = o.lebar || 560, H = o.tinggi || 260, pt = 24, pb = 30, n = Math.max(1, o.data.length), maks = Math.max(1, Math.max.apply(null, o.data.map(function (d) { return d.nilai; }))) * 1.12;
  var lebarB = Math.min(46, (W - 20) / n * 0.55), s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || 'Grafik batang') + '">';
  s += '<line class="sumbu" x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"/>';
  o.data.forEach(function (d, i) {
    var cx = 10 + (i + 0.5) * (W - 20) / n, h = Math.max(4, (d.nilai / maks) * (H - pt - pb)), yy = H - pb - h, sorot = o.sorot === i, warna = sorot ? 'var(--kuning-isi)' : (o.warna || 'var(--primer)');   // v1.7: satu warna, sorot satu batang
    s += '<g><title>' + esc(d.label + ': ' + d.nilai) + '</title><rect x="' + (cx - lebarB / 2) + '" y="' + yy + '" width="' + lebarB + '" height="' + h + '" rx="6" fill="' + warna + '"/>';
    if (o.nilaiAtas) s += '<text x="' + cx + '" y="' + (yy - 6) + '" text-anchor="middle" style="font-weight:' + (sorot ? 700 : 500) + ';fill:' + (sorot ? 'var(--teks)' : 'var(--redup)') + '">' + esc(d.nilai) + '</text>';
    s += '<text x="' + cx + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(d.label) + '</text></g>';
  });
  return s + '</svg>';
}
function donat(o) {
  var R = o.ukuran || 200, t = o.tebal || 18, r = (R - t) / 2, C = 2 * Math.PI * r, total = o.segmen.reduce(function (a, b) { return a + b.nilai; }, 0), off = 0;
  var s = '<svg width="' + R + '" height="' + R + '" viewBox="0 0 ' + R + ' ' + R + '" role="img" aria-label="' + esc(o.aria || 'Diagram lingkaran') + '"><circle cx="' + R / 2 + '" cy="' + R / 2 + '" r="' + r + '" fill="none" stroke="var(--lembut-3)" stroke-width="' + t + '"/>';
  if (total > 0) o.segmen.forEach(function (sg) {
    if (!sg.nilai) return; var pj = sg.nilai / total * C, celah = o.segmen.filter(function (x) { return x.nilai; }).length > 1 ? Math.min(4, pj / 3) : 0;
    s += '<circle cx="' + R / 2 + '" cy="' + R / 2 + '" r="' + r + '" fill="none" stroke="' + sg.warna + '" stroke-width="' + t + '" stroke-linecap="' + (celah ? 'round' : 'butt') + '" stroke-dasharray="' + Math.max(0.1, pj - celah) + ' ' + C + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + R / 2 + ' ' + R / 2 + ')"/>';
    off += pj;
  });
  s += '<text x="50%" y="' + (R / 2 + (o.bawah ? 2 : 10)) + '" text-anchor="middle" style="font:600 ' + (o.besarTeks || 32) + 'px var(--f);fill:var(--teks)">' + esc(o.tengah) + '</text>';
  if (o.bawah) s += '<text x="50%" y="' + (R / 2 + 26) + '" text-anchor="middle" style="font:400 14px var(--f);fill:var(--teks-2);letter-spacing:.04em">' + esc(o.bawah) + '</text>';
  return s + '</svg>';
}
