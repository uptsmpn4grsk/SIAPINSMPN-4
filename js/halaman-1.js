/* =====================================================================
 * halaman-1.js — Dashboard, Input Catatan, Konfirmasi, Data Siswa, Detail Siswa
 * Setiap halaman: muat(q) = data yang dibutuhkan (kunci sama dengan render) → prefetch & batch.
 * ===================================================================== */
'use strict';

/* =========================== DASHBOARD =========================== */
/* v1.6: sapaan dashboard — foto gedung sekolah sebagai latar (posisi & kejelasan diatur di Unggah Berkas) */
function latarGedung(br) {
  br = br || (Sesi.boot && Sesi.boot.branding) || {};
  var k = Math.max(15, Math.min(100, Number(br.gedungKejelasan) || 55)), pos = Math.max(0, Math.min(100, isFinite(Number(br.gedungPosisi)) && br.gedungPosisi !== '' ? Number(br.gedungPosisi) : 50));
  return '--foto-posisi:' + pos + '%;--foto-kejelasan:' + (k / 100);
}
function sapaDashboard(teks, tujuan, usulan, br) {
  var me = Sesi.me || {}, jam = new Date().getHours(), foto = !Aset.tanpa('gedung');
  var salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
  return '<section class="banner sapa' + (foto ? ' berfoto' : '') + '" style="' + latarGedung(br) + '">' +
    (foto ? '<div class="sapa-foto" aria-hidden="true">' + Aset.img('gedung', 'alt="" class="foto-gedung"') + '</div>' : '') +
    '<div class="sapa-isi"><p class="sapa-tgl">' + fmtTgl(tglLokal(), true) + '</p><h1>' + salam + ', ' + esc(sapaanHormat(me)) + '</h1><p>' + esc(teks) + '</p>' +
    '<div class="sapa-aksi">' + (usulan ? '<a class="tbl" href="#/konfirmasi">' + ikon('fact_check', 'k') + ' Konfirmasi ' + usulan + ' usulan</a>' : '') +
    '<a class="tbl ' + (usulan ? 'kaca' : '') + '" href="' + tujuan + '">' + (Sesi.boleh('surat') ? 'Lihat rekomendasi surat' : 'Input catatan') + '</a></div></div></section>';
}
Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: Rangka.dashboard,
  muat: function () { return [['dash.data', { bulan: (HST.dashboard || {}).bulan || '' }]]; },
  render: function (ctx) {
    var st = ctx.hst(), self = this;
    return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], b = Sesi.boot, me = Sesi.me, iz = b.izin, k = d.kartu, p = d.panel;
      var aktifIdx = Number(d.bulan.slice(5, 7)) - 1;
      var pilBulan = function (aksi) { return '<span class="pil-pilih"><select data-change="' + aksi + '" aria-label="Pilih bulan">' + d.pilihanBulan.map(function (o) { return '<option value="' + o.kunci + '"' + (o.kunci === d.bulan ? ' selected' : '') + '>' + o.label + '</option>'; }).join('') + '</select></span>'; };
      var teks = iz.konfirmasi
        ? (k.usulan || k.bawahBatas ? 'Terdapat ' + k.usulan + ' catatan usulan yang menunggu konfirmasi serta ' + k.bawahBatas + ' siswa yang perlu perhatian khusus.'
          : 'Tidak ada catatan yang menunggu konfirmasi, dan semua siswa masih di atas batas poin.')
        : me.peran === 'Guru Mapel' ? 'Anda memiliki ' + k.usulan + ' catatan usulan yang menunggu konfirmasi petugas. Catat pelanggaran maupun kebaikan siswa dengan cepat dari menu Input Catatan.'
          : 'Di kelas Anda ada ' + k.bawahBatas + ' siswa yang perlu perhatian khusus dan ' + k.usulan + ' catatan menunggu konfirmasi.';
      var tujuan = Sesi.boleh('surat') ? '#/surat' : '#/input';
      var item = function (ik, angkaV, lbl, tbl, href, utama) { return '<div class="item"><span class="ikon-bulat">' + ikon(ik) + '</span><div><div class="angka">' + angka(angkaV) + '</div><div class="lbl">' + lbl + '</div></div>' + (tbl ? '<a class="tautan-aksi" href="' + href + '">' + tbl + ikon('chevron_right', 'k') + '</a>' : '') + '</div>'; };
      ctx.el.innerHTML = sapaDashboard(teks, tujuan, iz.konfirmasi && k.usulan ? k.usulan : 0) +
        '<div class="grid g-dash"><section class="kartu" style="display:flex;flex-direction:column"><div class="kartu-kepala" style="flex-wrap:nowrap"><h2>Tren Catatan</h2>' + pilBulan('bulanDash') + '</div>' +
        '<div style="flex:1;display:flex;align-items:flex-end">' + grafikGaris({ label: d.tren.map(function (t) { return t.label; }), seri: [{ data: d.tren.map(function (t) { return t.pelanggaran; }) }, { data: d.tren.map(function (t) { return t.kebaikan; }), kelas: 'garis-2' }], aktif: aktifIdx, tinggi: 300, lebar: 520, aria: 'Tren catatan per bulan' }) + '</div>' +
        '<div class="legenda-mini" style="margin-top:10px;justify-content:center"><span><i></i>Pelanggaran</span><span><i class="putus"></i>Kebaikan</span></div></section>' +
        '<div class="ringkas">' +
        item('fact_check', k.usulan, 'Catatan<br>usulan', iz.konfirmasi ? 'Konfirmasi' : Sesi.boleh('catatan') ? 'Lihat' : '', iz.konfirmasi ? '#/konfirmasi' : '#/catatan', true)   /* v1.8: Guru/Wali → Catatan Saya/Kelas */ +
        item('warning', k.bawahBatas, 'Siswa di<br>bawah batas', 'Lihat', '#/siswa?f=perhatian') +
        (Sesi.boleh('surat') ? item('drafts', k.draf, 'Surat draf', iz.draf ? 'Buat' : 'Lihat', '#/surat') : item('edit_note', p.catatanBulanIni, 'Catatan<br>bulan ini', 'Input', '#/input')) +
        '</div></div>' +
        '<section class="kartu jarak"><div class="kartu-kepala"><h2>Catatan Terbaru</h2>' + pilBulan('bulanDash') + '</div>' +
        (d.terbaru.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Siswa</th><th>Kelas</th><th>Aturan</th><th>Poin</th><th>Tanggal</th><th class="kanan">Status</th></tr></thead><tbody>' +
          d.terbaru.map(function (c) {
            return '<tr class="baris-klik" data-href="#/siswa/' + encodeURIComponent(c.nis) + '"><td><a class="siswa-sel" href="#/siswa/' + encodeURIComponent(c.nis) + '" style="color:inherit">' + avatar(c.nama, c.foto, c.poin < 0 ? '' : 'a') + '<b>' + esc(c.nama) + '</b></a></td><td>' + esc(c.kelas) + '</td><td>' + esc(c.aturan) + '</td><td>' + teksPoin(c.poin) + '</td><td class="redup">' + fmtTglPendek(c.tanggal) + '</td><td class="kanan">' + statusTenang(c.status) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
          : kosong('Belum ada catatan bulan ini', 'Catatan pelanggaran dan kebaikan bulan terpilih akan muncul di sini.', 'edit_note', '<a class="tbl jarak" href="#/input">' + ikon('add') + ' Input Catatan</a>')) + '</section>';

      var dn = p.donut, total = dn.aman + dn.perhatian + dn.panggil, persen = p.totalSiswa ? Math.round(p.terpantau / p.totalSiswa * 100) : 0;
      ctx.panel('<div class="statistik-2 tanpa-profil"><div><b>' + angka(p.totalSiswa) + '</b><small>Total Siswa</small></div><div><b>' + angka(p.catatanBulanIni) + '</b><small>Catatan Bulan Ini</small></div></div>' +
        '<div class="progres-blok"><div class="atas-p"><b>Siswa Terpantau</b><span>' + angka(p.terpantau) + ' / ' + angka(p.totalSiswa) + '</span></div><div class="progres" title="Siswa yang sudah memiliki catatan tahun ajaran ini"><i style="width:' + persen + '%"></i></div></div>' +
        '<div class="titik-stat"><div><b><span class="titik-st" style="background:var(--primer)"></span>' + angka(p.terkonfirmasi) + '</b><small>Terkonfirmasi</small></div><div><b><span class="titik-st" style="background:var(--primer-3)"></span>' + angka(p.usulan) + '</b><small>Usulan</small></div></div>' +
        '<div class="donat-blok">' + donat({ segmen: [{ nilai: dn.aman, warna: 'var(--primer)' }, { nilai: dn.perhatian, warna: 'var(--primer-3)' }, { nilai: dn.panggil, warna: '#C9D6FF' }], tengah: angka(total), bawah: 'Siswa', ukuran: 210, tebal: 20, aria: 'Kondisi siswa' }) +
        '<div class="legenda"><div><span><span class="titik-st" style="background:var(--primer)"></span>Aman</span><b>' + dn.aman + '</b></div><div><span><span class="titik-st" style="background:var(--primer-3)"></span>Perlu Perhatian</span><b>' + dn.perhatian + '</b></div><div><span><span class="titik-st" style="background:#C9D6FF"></span>Rekomendasi Panggilan</span><b>' + dn.panggil + '</b></div></div></div>');
      ctx.aksi('bulanDash', function (el) { st.bulan = el.value; Router.muatUlang(); });
    });
  }
});
function sapaanHormat(me) { return me.darurat ? 'Admin' : sapaan(me.nama); }

/* =========================== INPUT CATATAN =========================== */
Router.daftar('input', {
  judul: 'Input Catatan', segarDiam: false,
  muat: function () { return [['siswa.list', {}], ['aturan.list', {}]]; },
  render: function (ctx) {
    var st = ctx.hst();
    if (!st.tanggal) Object.assign(st, { nis: [], jenis: 'Pelanggaran', kode: '', tanggal: tglLokal(), ket: '', bukti: null, langsung: true });
    if (ctx.q.nis && st.nis.indexOf(ctx.q.nis) === -1) st.nis = [ctx.q.nis];
    if (ctx.q.jenis) st.jenis = ctx.q.jenis;
    return Promise.all(this.muat().map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var siswa = h[0] || [], aturan = (h[1] || []).filter(function (a) { return a.aktif; }), iz = Sesi.boot.izin;
      var peta = {}; siswa.forEach(function (s) { peta[s.nis] = s; });
      st.nis = st.nis.filter(function (n) { return peta[n]; });
      var langsung = iz.langsungKonfirmasi;
      ctx.el.innerHTML = '<section class="kartu" style="max-width:980px"><div class="kartu-kepala"><div class="judul-input"><h2 style="font-size:22px">Input Catatan Baru</h2></div>' +
        (langsung ? '<span class="lencana l-hijau" id="lblStatus">Langsung Terkonfirmasi</span>' : '<span class="lencana l-biru">Usulan Catatan</span>') + '</div>' +
        '<form class="form" data-submit="simpan" id="fCatatan" novalidate>' +
        '<div class="field"><label for="cariSiswa">Siswa <span class="wajib">*</span> <span class="opsi">(boleh lebih dari satu)</span></label>' +
        '<div class="combo" id="comboSiswa"><input class="inp" id="cariSiswa" placeholder="Ketik nama, NIS, atau kelas…" autocomplete="off" data-input="cariSiswa" aria-autocomplete="list"><div class="pilihan" id="opsiSiswa" hidden></div></div>' +
        '<div class="terpilih" id="siswaTerpilih"></div><div class="pesan-salah" id="eNis" hidden></div><div id="ringkasSiswa"></div></div>' +
        '<div class="field"><span class="label">Jenis Catatan</span><div><div class="segmen" role="tablist"><button type="button" data-aksi="jenis" data-j="Pelanggaran" class="merah ' + (st.jenis === 'Pelanggaran' ? 'aktif' : '') + '">Pelanggaran</button><button type="button" data-aksi="jenis" data-j="Kebaikan" class="hijau ' + (st.jenis === 'Kebaikan' ? 'aktif' : '') + '">Kebaikan</button></div></div></div>' +
        '<div class="baris r-poin"><div class="field"><label for="cariAturan">Pilih dari Katalog Master Aturan <span class="wajib">*</span></label><div class="combo"><input class="inp" id="cariAturan" placeholder="Cari aturan…" autocomplete="off" data-input="cariAturan"><div class="pilihan" id="opsiAturan" hidden></div></div><div class="pesan-salah" id="eKode" hidden></div></div>' +
        '<div class="field"><span class="label">Poin Otomatis</span><div class="poin-otomatis" id="poinOto">—</div></div></div>' +
        '<div class="field" style="max-width:280px"><label for="tgl">Tanggal Kejadian <span class="wajib">*</span></label><input class="inp" type="date" id="tgl" value="' + st.tanggal + '" max="' + tglLokal() + '" data-change="tanggal"></div>' +
        '<div class="field"><label for="ket">Catatan Tambahan <span class="opsi">(opsional)</span></label><textarea class="inp" id="ket" maxlength="500" placeholder="Kronologi singkat atau keterangan tambahan…" data-input="ket">' + esc(st.ket) + '</textarea></div>' +
        '<div class="field"><span class="label">Bukti Foto <span class="opsi">(opsional)</span></span><div id="bukti"></div></div>' +
        (langsung ? '<label class="centang"><input type="checkbox" id="cbLangsung" data-change="langsung"' + (st.langsung ? ' checked' : '') + '> Langsung konfirmasi (poin siswa langsung berubah)</label>' : '') +
        '<div class="kaki-form"><p id="catKaki">' + (langsung ? 'Poin siswa langsung berubah setelah disimpan.' : 'Poin siswa hanya berubah setelah catatan dikonfirmasi oleh petugas.') + '</p><button class="tbl" type="submit" id="tSimpan">' + (langsung ? 'Simpan Catatan' : 'Simpan sebagai Usulan') + '</button></div></form></section>';

      function gambarTerpilih() {
        $('#siswaTerpilih').innerHTML = st.nis.map(function (n) { var s = peta[n]; return '<span>' + esc(s.nama) + ' · ' + esc(s.kelas) + '<button type="button" data-aksi="hapusSiswa" data-nis="' + esc(n) + '" aria-label="Hapus ' + esc(s.nama) + '">' + ikon('close', 'k') + '</button></span>'; }).join('');
        gambarPanel();
      }
      function gambarPanel() {   // v1.7: ringkasan siswa terpilih tampil di bawah kolom siswa (tanpa panel kanan)
        var p = $('#ringkasSiswa'); if (!p) return;
        if (!st.nis.length) { p.innerHTML = ''; return; }
        var s = peta[st.nis[0]], awal = (Sesi.boot.batas || {}).awal || 100;
        p.innerHTML = '<div class="ringkas-siswa"><div class="rs-atas">' + avatar(s.nama, s.foto, 'kecil', s.poin) + '<div class="rs-nama"><b>' + esc(s.nama) + '</b><small>Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.nis) + (st.nis.length > 1 ? ' · +' + (st.nis.length - 1) + ' siswa lain' : '') + '</small></div>' +
          '<div class="rs-poin">' + poinTenang(s.poin) + '<small>/ ' + awal + ' poin</small></div></div><div class="rs-catatan" id="catTerakhir"><div class="rangka" style="height:44px"></div></div></div>';
        Q('siswa.detail', { nis: s.nis }).then(function (dt) {
          var el = $('#catTerakhir'); if (!el || st.nis[0] !== s.nis) return;
          var c = dt.catatan.filter(function (x) { return x.status !== 'Ditolak'; }).slice(0, 3);
          el.innerHTML = c.length ? '<small class="redup">Catatan terakhir</small>' + c.map(function (x) { return '<div class="rs-baris"><span title="' + esc(x.aturan) + '">' + esc(x.aturan) + '</span><small>' + fmtTglPendek(x.tanggal) + (x.status === 'Usulan' ? ' · usulan' : '') + '</small>' + teksPoin(x.poin) + '</div>'; }).join('') : '<small class="redup">Belum ada catatan.</small>';
        }).catch(function () { });
      }
      function gambarAturan() {
        var a = aturan.filter(function (x) { return x.kode === st.kode; })[0], el = $('#poinOto');
        if (a && a.jenis !== st.jenis) { st.kode = ''; a = null; }
        $('#cariAturan').value = a ? a.nama : '';
        el.className = 'poin-otomatis' + (a ? (a.poin < 0 ? ' min' : ' plus') : '');
        el.textContent = a ? bertanda(a.poin) + ' Poin' : '—';
      }
      function opsiAturan(q) {
        q = String(q || '').toLowerCase();
        var daftar = aturan.filter(function (a) { return a.jenis === st.jenis && (!q || (a.nama + ' ' + a.kode + ' ' + a.kategori).toLowerCase().indexOf(q) > -1); });
        var grup = {}; daftar.forEach(function (a) { (grup[a.kategori || 'Umum'] = grup[a.kategori || 'Umum'] || []).push(a); });
        var el = $('#opsiAturan');
        el.innerHTML = daftar.length ? Object.keys(grup).sort().map(function (g) { return '<div class="grup">' + esc(g) + '</div>' + grup[g].map(function (a) { return '<button type="button" data-aksi="pilihAturan" data-kode="' + esc(a.kode) + '"><span style="flex:1">' + esc(a.nama) + '<br><small>' + esc(a.kode) + '</small></span>' + '<span class="lencana ' + (a.poin < 0 ? 'l-merah' : 'l-hijau') + '">' + bertanda(a.poin) + '</span></button>'; }).join(''); }).join('') : '<div class="kosong" style="padding:16px">Aturan tidak ditemukan.</div>';
        el.hidden = false;
      }
      function opsiSiswa(q) {
        q = String(q || '').toLowerCase().trim(); var el = $('#opsiSiswa');
        if (!q) { el.hidden = true; return; }
        var kelasCocok = siswa.filter(function (s) { return s.kelas.toLowerCase() === q && s.status === 'Aktif'; });
        var hasil = siswa.filter(function (s) { return s.status === 'Aktif' && st.nis.indexOf(s.nis) === -1 && (s.nama + ' ' + s.nis + ' ' + s.kelas).toLowerCase().indexOf(q) > -1; }).slice(0, 40);
        el.innerHTML = (kelasCocok.length > 1 ? '<button type="button" data-aksi="pilihKelas" data-kelas="' + esc(kelasCocok[0].kelas) + '">' + ikon('groups') + '<span>Pilih seluruh kelas ' + esc(kelasCocok[0].kelas) + ' <small>(' + kelasCocok.length + ' siswa)</small></span></button>' : '') +
          (hasil.length ? hasil.map(function (s, i) { return '<button type="button" data-aksi="pilihSiswa" data-nis="' + esc(s.nis) + '"' + (i === 0 ? ' class="sorot"' : '') + '>' + avatar(s.nama, s.foto, 'kecil', s.poin) + '<span>' + esc(s.nama) + '<br><small>Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.nis) + ' · ' + s.poin + ' poin</small></span></button>'; }).join('') : '<div class="kosong" style="padding:16px">Siswa tidak ditemukan.</div>');
        el.hidden = false;
      }
      function gambarBukti() {
        var el = $('#bukti');
        el.innerHTML = st.bukti ? '<div class="pratinjau-foto"><img src="' + st.bukti.data + '" alt="Bukti"><div style="flex:1"><b>' + esc(st.bukti.nama) + '</b><br><small class="redup">' + Math.round(st.bukti.data.length * 0.75 / 1024) + ' KB · sudah dikecilkan otomatis</small></div><button type="button" class="tbl mini merah-garis" data-aksi="hapusBukti">Hapus</button></div>'
          : '<label class="dropzone" id="dzBukti"><span class="bulat">' + ikon('cloud_upload') + '</span><b>Klik atau seret foto bukti ke area ini</b><small>Format JPG, PNG, atau WEBP • Maksimal 10 MB</small><input type="file" accept="image/*" data-change="pilihBukti" aria-label="Pilih foto bukti"></label>';
        var dz = $('#dzBukti'); if (!dz) return;
        ['dragenter', 'dragover'].forEach(function (e) { dz.addEventListener(e, function (ev) { ev.preventDefault(); dz.classList.add('seret'); }); });
        ['dragleave', 'drop'].forEach(function (e) { dz.addEventListener(e, function () { dz.classList.remove('seret'); }); });
        dz.addEventListener('drop', function (ev) { ev.preventDefault(); if (ev.dataTransfer.files[0]) ambilBukti(ev.dataTransfer.files[0]); });
      }
      function ambilBukti(f) {
        if (f.size > 10 * 1048576) { toast('Ukuran foto melebihi 10 MB.', 'galat'); return; }
        kecilkanGambar(f, 1280, .8).then(function (g) { st.bukti = g; gambarBukti(); }).catch(function (e) { toast(e.message, 'galat'); });
      }
      ctx.aksi('cariSiswa', function (el) { opsiSiswa(el.value); });
      ctx.aksi('pilihSiswa', function (el) { st.nis.push(el.getAttribute('data-nis')); $('#cariSiswa').value = ''; $('#opsiSiswa').hidden = true; $('#eNis').hidden = true; gambarTerpilih(); $('#cariSiswa').focus(); });
      ctx.aksi('pilihKelas', function (el) { var k = el.getAttribute('data-kelas'); siswa.forEach(function (s) { if (s.kelas === k && s.status === 'Aktif' && st.nis.indexOf(s.nis) === -1) st.nis.push(s.nis); }); $('#cariSiswa').value = ''; $('#opsiSiswa').hidden = true; gambarTerpilih(); });
      ctx.aksi('hapusSiswa', function (el) { st.nis = st.nis.filter(function (n) { return n !== el.getAttribute('data-nis'); }); gambarTerpilih(); });
      ctx.aksi('jenis', function (el) { st.jenis = el.getAttribute('data-j'); $$('.segmen button', ctx.el).forEach(function (b) { b.classList.toggle('aktif', b === el); }); gambarAturan(); });
      ctx.aksi('cariAturan', function (el) { opsiAturan(el.value); });
      ctx.aksi('pilihAturan', function (el) { st.kode = el.getAttribute('data-kode'); $('#opsiAturan').hidden = true; $('#eKode').hidden = true; gambarAturan(); });
      ctx.aksi('tanggal', function (el) { st.tanggal = el.value; });
      ctx.aksi('ket', function (el) { st.ket = el.value; });
      ctx.aksi('langsung', function (el) { st.langsung = el.checked; $('#tSimpan').textContent = st.langsung ? 'Simpan Catatan' : 'Simpan sebagai Usulan'; var l = $('#lblStatus'); if (l) { l.className = 'lencana ' + (st.langsung ? 'l-hijau' : 'l-biru'); l.textContent = st.langsung ? 'Langsung Terkonfirmasi' : 'Usulan Catatan'; } });
      ctx.aksi('pilihBukti', function (el) { if (el.files[0]) ambilBukti(el.files[0]); });
      ctx.aksi('hapusBukti', function () { st.bukti = null; gambarBukti(); });
      ctx.aksi('simpan', function () {
        var ok = true;
        if (!st.nis.length) { $('#eNis').innerHTML = ikon('error', 'k') + 'Pilih minimal satu siswa.'; $('#eNis').hidden = false; ok = false; }
        if (!st.kode) { $('#eKode').innerHTML = ikon('error', 'k') + 'Pilih aturan dari katalog.'; $('#eKode').hidden = false; ok = false; }
        if (!st.tanggal || st.tanggal > tglLokal()) { toast('Tanggal kejadian tidak boleh di masa depan.', 'galat'); ok = false; }
        if (!ok) return;
        var tbl = $('#tSimpan'); tbl.classList.add('sibuk'); tbl.textContent = 'Menyimpan…';
        var nisUtama = st.nis[0];
        T('catatan.tambah', { nis: st.nis, kode: st.kode, tanggal: st.tanggal, keterangan: st.ket, bukti: st.bukti, langsung: langsung ? st.langsung : undefined },
          { sesudah: [['siswa.list', {}], ['siswa.detail', { nis: nisUtama }]] }).then(function (r) {
          toast(r.jumlah + ' catatan ' + (r.status === 'Terkonfirmasi' ? 'tersimpan & terkonfirmasi.' : 'tersimpan sebagai usulan.'), 'sukses');
          st.ket = ''; st.bukti = null; st.kode = ''; st.nis = [];
          Router.tampilkan({ diam: true });
        }).catch(function (e) { tbl.classList.remove('sibuk'); tbl.textContent = st.langsung && langsung ? 'Simpan Catatan' : 'Simpan sebagai Usulan'; galatKeToast(e); });
      });
      ctx.nanti(function () {
        gambarTerpilih(); gambarAturan(); gambarBukti();
        document.addEventListener('click', function tutup(e) { if (!Router.ctx || Router.ctx.seq !== ctx.seq) { document.removeEventListener('click', tutup); return; } if (!e.target.closest('.combo')) $$('.combo .pilihan').forEach(function (p) { p.hidden = true; }); });
        $('#cariAturan').addEventListener('focus', function () { opsiAturan(''); });
        ['cariSiswa', 'cariAturan'].forEach(function (id) {
          $('#' + id).addEventListener('keydown', function (e) {
            var box = $(id === 'cariSiswa' ? '#opsiSiswa' : '#opsiAturan'); if (box.hidden) return;
            var b = $$('button', box), i = b.findIndex(function (x) { return x.classList.contains('sorot'); });
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (b[i]) b[i].classList.remove('sorot'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; if (b[i]) { b[i].classList.add('sorot'); b[i].scrollIntoView({ block: 'nearest' }); } }
            if (e.key === 'Enter') { e.preventDefault(); (b[i] || b[0]) && (b[i] || b[0]).click(); }
            if (e.key === 'Escape') box.hidden = true;
          });
        });
      });
    });
  }
});

/* =========================== KONFIRMASI =========================== */
/* [REV 2026-12-30] v1.8: satu tampilan daftar catatan untuk dua menu.
 * - 'konfirmasi' (Admin, Kesiswaan, BK): centang, Setujui semua / terpilih (K1)
 * - 'catatan' (Guru Mapel = Catatan Saya, Wali Kelas = Catatan Kelas): baca saja, usulan sendiri bisa diubah/dihapus (S1) */
function judulCatatanSaya() { return Sesi.me && Sesi.me.peran === 'Wali Kelas' ? 'Catatan Kelas' : 'Catatan Saya'; }
Router.daftar('konfirmasi', {
  judul: 'Konfirmasi', kerangka: Rangka.tabel,
  muat: function () { return [['catatan.list', { status: (HST.konfirmasi || {}).tab || 'Usulan', limit: 300 }]]; },
  render: function (ctx) { return halDaftarCatatan(ctx, 'konfirmasi'); }
});
Router.daftar('catatan', {
  get judul() { return judulCatatanSaya(); }, kerangka: Rangka.tabel,
  muat: function () { return [['catatan.list', { status: (HST.catatan || {}).tab || 'Usulan', limit: 300 }]]; },
  render: function (ctx) { return halDaftarCatatan(ctx, 'catatan'); }
});
function halDaftarCatatan(ctx, mode) {
    var st = ctx.hst(); st.tab = st.tab || 'Usulan'; st.urut = st.urut || 'baru'; st.pilih = st.pilih || {};
    var iz = Sesi.boot.izin, me = Sesi.me, konf = mode === 'konfirmasi' && iz.konfirmasi, guru = mode === 'catatan' && me.peran === 'Guru Mapel';
    return Q('catatan.list', { status: st.tab, limit: 300 }).then(function (d) {
      if (ctx.basi()) return;
      var items = d.items.slice();
      if (st.urut === 'lama') items.reverse();
      if (st.urut === 'poin') items.sort(function (a, b) { return a.poin - b.poin; });
      if (st.urut === 'kelas') items.sort(function (a, b) { return String(a.kelas).localeCompare(String(b.kelas)) || String(a.nama).localeCompare(String(b.nama)); });
      Object.keys(st.pilih).forEach(function (id) { if (!items.some(function (x) { return x.id === id; })) delete st.pilih[id]; });
      var usulan = st.tab === 'Usulan', jmlUsulan = konf ? (Sesi.boot.badge || {}).usulan : 0, pilih = usulan && konf && items.length > 0;
      var tab = function (t, lbl) { return '<button data-aksi="tab" data-t="' + t + '" class="' + (st.tab === t ? 'aktif' : '') + '">' + lbl + '</button>'; };
      var milikSaya = function (c) { return c.pencatat_email === me.email && c.status === 'Usulan'; };
      var aksiBaris = function (c) {
        if (usulan && konf) return '<div class="aksi-baris"><button class="aksi-ikon setuju" data-aksi="setujui" data-id="' + c.id + '" title="Setujui" aria-label="Setujui catatan ' + esc(c.nama) + '">' + ikon('check', 'k') + '<span>Setujui</span></button><button class="aksi-ikon tolak" data-aksi="tolak" data-id="' + c.id + '" title="Tolak" aria-label="Tolak catatan ' + esc(c.nama) + '">' + ikon('close', 'k') + '<span>Tolak</span></button></div>';
        if (c.status === 'Ditolak') return '<small class="redup" title="' + esc(c.alasan) + '">' + esc(c.alasan || '-') + '</small>';
        return konf || (mode === 'catatan' && milikSaya(c)) ? '<button class="ikon-tbl" data-aksi="menuCatatan" data-id="' + c.id + '" aria-label="Ubah atau hapus catatan" title="Ubah atau hapus">' + ikon('more_horiz') + '</button>' : '';
      };
      var kolPencatat = function (c) { return guru ? (infoKonf(c) || '<span class="redup">Menunggu konfirmasi</span>') : esc(c.pencatat) + infoKonf(c); };
      var bukti = function (c) { return c.bukti ? '<button class="tautan-kecil" data-aksi="bukti" data-id="' + c.id + '">' + ikon('image', 'k') + ' Lihat</button>' : '<span class="redup">—</span>'; };
      var bawahKartu = function (c) {   // kartu HP: mode Catatan hanya menampilkan bukti (bila ada) dan tombol ubah/hapus usulan sendiri
        if (mode === 'konfirmasi') return '<div class="bawah-k">' + bukti(c) + (c.status === 'Ditolak' ? '' : aksiBaris(c)) + '</div>';
        var bisa = c.status !== 'Ditolak' && milikSaya(c);
        if (!c.bukti && !bisa) return '';
        return '<div class="bawah-k">' + (c.bukti ? bukti(c) : '<span></span>') + (bisa ? '<button class="tbl garis kecil" data-aksi="menuCatatan" data-id="' + c.id + '">' + ikon('edit', 'k') + ' Ubah / hapus</button>' : '') + '</div>';
      };
      var semuaDipilih = pilih && items.every(function (x) { return st.pilih[x.id]; });
      var judulHal = mode === 'konfirmasi' ? 'Konfirmasi Catatan' : judulCatatanSaya();
      var judulKartu = usulan ? (konf ? 'Usulan Catatan' : 'Usulan menunggu konfirmasi') : st.tab === 'Ditolak' ? 'Catatan Ditolak' : 'Catatan Terkonfirmasi';
      // K1: tombol massal terlihat jelas di laptop & HP
      var alatMassal = pilih ? '<div class="alat-massal"><label class="centang pilih-semua"><input type="checkbox" data-change="pilihSemua"' + (semuaDipilih ? ' checked' : '') + '> Pilih semua</label>' +
        '<button class="tbl" data-aksi="setujuiSemua">' + ikon('task_alt', 'k') + ' Setujui semua (' + items.length + ')</button></div>' : '';
      var kosongTeks = usulan ? (konf ? ['Semua usulan sudah diproses', 'Tidak ada catatan yang menunggu konfirmasi saat ini.', 'task_alt'] : ['Tidak ada usulan yang menunggu', 'Usulan yang Anda kirim dari Input Catatan muncul di sini sampai dikonfirmasi petugas.', 'task_alt'])
        : ['Belum ada catatan', '', 'list_alt'];
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + judulHal + '</h1></div>' +
        '<div class="tab-grup" role="tablist">' + tab('Usulan', 'Usulan' + (jmlUsulan ? ' (' + jmlUsulan + ')' : '')) + tab('Terkonfirmasi', 'Terkonfirmasi') + tab('Ditolak', 'Ditolak') + '</div></div>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>' + judulKartu + '</h2><div class="kanan"><span class="redup">Urutkan:</span><span class="pil-pilih"><select data-change="urut" aria-label="Urutkan">' +
        [['baru', 'Terbaru'], ['lama', 'Terlama'], ['poin', 'Poin terberat'], ['kelas', 'Kelas']].map(function (o) { return '<option value="' + o[0] + '"' + (st.urut === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></span></div></div>' + alatMassal +
        (items.length ? '<div class="tabel-bungkus tabel-hp-kartu"><table class="tabel"><thead><tr>' + (pilih ? '<th style="width:44px"><span class="sr">Pilih</span></th>' : '') +
          '<th>Siswa</th><th>Aturan</th><th>Poin</th><th>' + (guru ? 'Diproses' : 'Pencatat') + '</th><th>Tanggal</th><th>Bukti</th><th class="kanan">' + (st.tab === 'Ditolak' ? 'Alasan' : 'Aksi') + '</th></tr></thead><tbody>' +
          items.map(function (c) {
            return '<tr data-baris="' + c.id + '" class="' + (st.pilih[c.id] ? 'dipilih' : '') + '">' + (pilih ? '<td><input type="checkbox" data-change="pilih" data-id="' + c.id + '"' + (st.pilih[c.id] ? ' checked' : '') + ' aria-label="Pilih"></td>' : '') +
              '<td><a class="siswa-sel" style="color:inherit" href="#/siswa/' + encodeURIComponent(c.nis) + '">' + avatar(c.nama, c.foto) + '<div><b>' + esc(c.nama) + '</b><small>Kelas ' + esc(c.kelas) + '</small></div></a></td>' +
              '<td style="max-width:260px">' + esc(c.aturan) + (c.ket ? '<br><small class="redup">' + esc(c.ket) + '</small>' : '') + '</td><td style="white-space:nowrap">' + teksPoin(c.poin) + '</td>' +
              '<td>' + kolPencatat(c) + '</td><td style="white-space:nowrap">' + fmtTgl(c.tanggal) + '</td><td>' + bukti(c) + '</td><td class="kanan">' + aksiBaris(c) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="daftar-kartu">' + items.map(function (c) {
            return '<div class="kartu-siswa" data-baris="' + c.id + '"><div class="atas-k">' + (pilih ? '<input type="checkbox" data-change="pilih" data-id="' + c.id + '"' + (st.pilih[c.id] ? ' checked' : '') + ' style="width:22px;height:22px;margin-top:12px;accent-color:var(--primer)" aria-label="Pilih">' : '') + avatar(c.nama, c.foto) +
              '<div style="flex:1;min-width:0"><b>' + esc(c.nama) + '</b><small>Kelas ' + esc(c.kelas) + ' · ' + fmtTgl(c.tanggal) + '</small><small style="color:var(--teks)">' + esc(c.aturan) + '</small>' + (guru ? '' : '<small>oleh ' + esc(c.pencatat) + '</small>') + infoKonf(c) + (c.status === 'Ditolak' && c.alasan ? '<small class="alasan-tolak">Alasan: ' + esc(c.alasan) + '</small>' : '') + '</div><b style="white-space:nowrap">' + teksPoin(c.poin) + '</b></div>' +
              bawahKartu(c) + '</div>';
          }).join('') + '</div>' + (d.total > items.length ? '<p class="redup" style="margin-top:14px">Menampilkan ' + items.length + ' dari ' + d.total + ' catatan.</p>' : '')
          : kosong(kosongTeks[0], kosongTeks[1], kosongTeks[2], usulan && !konf ? '<a class="tbl jarak" href="#/input">' + ikon('add') + ' Input Catatan</a>' : '')) + '</section>' +
        '<div id="bilahAksi"></div>';
      function bilah() {
        var n = Object.keys(st.pilih).length, el = $('#bilahAksi'); if (!el) return;
        el.innerHTML = n ? '<div class="bilah-aksi"><b>' + ikon('check_circle') + n + ' catatan dipilih</b><div class="kanan"><button class="tbl hantu" data-aksi="batalPilih">Batal pilih</button><button class="tbl merah-garis" data-aksi="tolakTerpilih">Tolak terpilih</button><button class="tbl" data-aksi="setujuiTerpilih">Setujui terpilih (' + n + ')</button></div></div>' : '';
        var ps = $('input[data-change=pilihSemua]'); if (ps) ps.checked = n > 0 && n === items.length;
      }
      function proses(ids, aksi, alasan) {
        ids.forEach(function (id) { $$('[data-baris="' + id + '"]').forEach(function (r) { r.style.transition = 'opacity .2s'; r.style.opacity = '0'; setTimeout(function () { r.remove(); }, 200); }); delete st.pilih[id]; });   // optimistis
        bilah();
        T('catatan.konfirmasi', { ids: ids, aksi: aksi, alasan: alasan || '' }, { sesudah: [['catatan.list', { status: 'Usulan', limit: 300 }], ['badge.cek', {}]] , lengkap: true }).then(function (res) {
          var b = res.sesudah && res.sesudah[1]; if (b && b.ok) Shell.badge(b.data);
          toast(res.data.diproses + ' catatan ' + (aksi === 'tolak' ? 'ditolak.' : 'disetujui.') + (res.data.dilewati ? ' ' + res.data.dilewati + ' sudah diproses petugas lain.' : ''), 'sukses');
          Router.tampilkan({ diam: true });
        }).catch(function (e) { galatKeToast(e); Router.tampilkan({ diam: true }); });
      }
      function tanyaAlasan(ids) {
        Modal.konfirmasi('Tolak ' + ids.length + ' catatan?', 'Catatan yang ditolak tidak mengubah poin siswa.', { ya: 'Tolak', bahaya: true, isiTambah: '<div class="field" style="margin-top:14px"><label for="alasanTolak">Alasan <span class="opsi">(opsional)</span></label><input class="inp" id="alasanTolak" maxlength="300" placeholder="Mis. bukti kurang jelas"></div>', ambil: function (m) { return { alasan: $('#alasanTolak', m).value }; } })
          .then(function (r) { if (r) proses(ids, 'tolak', r.alasan); });
      }
      var tandai = function (id, v) { if (v) st.pilih[id] = 1; else delete st.pilih[id]; $$('[data-baris="' + id + '"]').forEach(function (r) { r.classList.toggle('dipilih', v); }); $$('input[data-change=pilih][data-id="' + id + '"]').forEach(function (c) { c.checked = v; }); };
      ctx.aksi('tab', function (el) { st.tab = el.getAttribute('data-t'); st.pilih = {}; Router.muatUlang(); });
      ctx.aksi('urut', function (el) { st.urut = el.value; Router.tampilkan({ diam: true }); });
      ctx.aksi('pilih', function (el) { tandai(el.getAttribute('data-id'), el.checked); bilah(); });
      ctx.aksi('pilihSemua', function (el) { items.forEach(function (c) { tandai(c.id, el.checked); }); bilah(); });
      ctx.aksi('batalPilih', function () { items.forEach(function (c) { tandai(c.id, false); }); st.pilih = {}; bilah(); });
      ctx.aksi('setujui', function (el) { proses([el.getAttribute('data-id')], 'setujui'); });
      ctx.aksi('tolak', function (el) { tanyaAlasan([el.getAttribute('data-id')]); });
      ctx.aksi('setujuiTerpilih', function () { proses(Object.keys(st.pilih), 'setujui'); });
      ctx.aksi('tolakTerpilih', function () { tanyaAlasan(Object.keys(st.pilih)); });
      ctx.aksi('setujuiSemua', function () {   // K1
        var ids = items.map(function (c) { return c.id; });
        Modal.konfirmasi('Setujui semua ' + ids.length + ' usulan?', 'Poin siswa langsung diperbarui sesuai catatannya.' + (d.total > items.length ? ' Sisa ' + (d.total - items.length) + ' usulan muncul setelah ini.' : ''), { ya: 'Setujui semua' })
          .then(function (ya) { if (ya) proses(ids, 'setujui'); });
      });
      ctx.aksi('bukti', function (el) { lihatBukti(el.getAttribute('data-id')); });
      ctx.aksi('menuCatatan', function (el) { menuCatatan(el, items.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]); });
      ctx.nanti(bilah);
    });
}
function lihatBukti(id) {
  var m = Modal.buka({ judul: 'Bukti foto', isi: '<div id="isiBukti"><div class="rangka" style="height:300px"></div></div>', tanpaFokus: true });
  API.panggil('bukti.lihat', { id: id }).then(function (r) { var el = $('#isiBukti', m); if (el) el.innerHTML = '<img src="' + r.url + '" alt="Bukti" style="width:100%;border-radius:14px">'; })
    .catch(function (e) { var el = $('#isiBukti', m); if (el) el.innerHTML = kosong('Bukti tidak dapat dimuat', e.message, 'image'); });
}
/* Ubah / hapus catatan (petugas konfirmasi atau pencatat selama masih usulan) */
function menuCatatan(anchor, c) {
  if (!c) return;
  var m = menuPop(anchor, '<button data-m="ubah">' + ikon('edit') + 'Ubah catatan</button><button data-m="hapus" style="color:var(--merah)">' + ikon('delete') + 'Hapus catatan</button>');
  if (!m) return;
  m.addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); if (!b) return;
    if (b.getAttribute('data-m') === 'hapus') {
      Modal.konfirmasi('Hapus catatan?', 'Catatan "' + esc(c.aturan) + '" untuk ' + esc(c.nama || '') + ' akan dihapus' + (c.status === 'Terkonfirmasi' ? ' dan poin siswa dihitung ulang' : '') + '.', { ya: 'Hapus', bahaya: true })
        .then(function (ya) { if (ya) T('catatan.hapus', { id: c.id }).then(function () { toast('Catatan dihapus.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
    } else {
      Q('aturan.list', {}).then(function (aturan) {
        var md = Modal.buka({ judul: 'Ubah catatan', isi: '<form class="form" id="fUbahCat" data-submit="kirimUbahCatatan"><div class="field"><label for="uKode">Aturan</label><select class="inp" id="uKode">' + aturan.filter(function (a) { return a.aktif; }).map(function (a) { return '<option value="' + esc(a.kode) + '"' + (a.kode === c.kode ? ' selected' : '') + '>' + esc(a.jenis.charAt(0)) + ' · ' + esc(a.nama) + ' (' + bertanda(a.poin) + ')</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="uTgl">Tanggal</label><input class="inp" type="date" id="uTgl" value="' + esc(c.tanggal) + '" max="' + tglLokal() + '"></div><div class="field"><label for="uKet">Keterangan</label><textarea class="inp" id="uKet" maxlength="500">' + esc(c.ket) + '</textarea></div>' +
          (c.status === 'Terkonfirmasi' ? '<p class="bantu">Catatan tetap Terkonfirmasi; poin siswa dihitung ulang otomatis.</p>' : '') + '</form>',
          kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" type="submit" form="fUbahCat">Simpan</button>' });
        Global.kirimUbahCatatan = function () {
          var t = $('button[type=submit]', md); t.classList.add('sibuk');
          T('catatan.ubah', { id: c.id, kode: $('#uKode').value, tanggal: $('#uTgl').value, keterangan: $('#uKet').value }).then(function () { Modal.tutup(); toast('Catatan diperbarui.', 'sukses'); Router.tampilkan({ diam: true }); })
            .catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
        };
      });
    }
  });
}

/* =========================== DATA SISWA =========================== */
Router.daftar('siswa', {
  judul: 'Data Siswa', kerangka: Rangka.tabel,
  muat: function () { return [['siswa.list', {}]]; },
  render: function (ctx) {
    var st = ctx.hst(); st.kelas = st.kelas || ''; st.status = st.status === undefined ? 'Aktif' : st.status; st.tampil = st.tampil || 60;
    if (ctx.q.f === 'perhatian') st.perhatian = true;
    var iz = Sesi.boot.izin;
    return Q('siswa.list', {}).then(function (daftar) {
      if (ctx.basi()) return;
      var kelasAda = {}; daftar.forEach(function (s) { kelasAda[s.kelas] = 1; });
      var kelas = Object.keys(kelasAda).sort(function (a, b) { return (parseInt(a) || 0) - (parseInt(b) || 0) || a.localeCompare(b); });
      var chip = function (aksi, v, lbl, aktif) { return '<button class="chip' + (aktif ? ' aktif' : '') + '" data-aksi="' + aksi + '" data-v="' + esc(v) + '">' + esc(lbl) + '</button>'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Data Siswa</h1></div>' +
        (iz.tambahSiswa ? '<button class="tbl" data-aksi="tambah">' + ikon('person_add') + ' Tambah Siswa</button>' : '') + '</div>' +
        '<div class="filter-bar"><div class="chips gulir-x"><span class="lbl">Kelas:</span>' + chip('fKelas', '', 'Semua', !st.kelas) + kelas.map(function (k) { return chip('fKelas', k, k, st.kelas === k); }).join('') + '</div><span class="pemisah"></span>' +
        '<div class="chips gulir-x"><span class="lbl">Status:</span>' + chip('fStatus', '', 'Semua', !st.status) + ['Aktif', 'Pindah', 'Lulus'].map(function (s) { return chip('fStatus', s, s, st.status === s); }).join('') + chip('fPerhatian', '1', 'Perlu perhatian', st.perhatian) + '</div></div>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Daftar Siswa</h2><span class="redup" id="infoJumlah"></span></div><div id="isiDaftar"></div></section>';
      function saring() {
        var q = String(st.cari || '').toLowerCase().trim(), bw = Sesi.boot.batas.wali;
        var hasil = daftar.filter(function (s) {
          return (!st.kelas || s.kelas === st.kelas) && (!st.status || s.status === st.status) && (!st.perhatian || s.poin < bw) && (!q || (s.nama + ' ' + s.nis + ' ' + s.kelas).toLowerCase().indexOf(q) > -1);
        });
        var tampil = hasil.slice(0, st.tampil);
        $('#infoJumlah').textContent = 'Menampilkan ' + angka(tampil.length) + (hasil.length > tampil.length ? ' dari ' + angka(hasil.length) : '') + ' siswa';
        var kolomStatus = st.status !== 'Aktif';   // v1.7: status hanya tampil bila daftar memuat siswa tidak aktif
        $('#isiDaftar').innerHTML = hasil.length ? '<div class="tabel-bungkus tabel-hp-kartu"><table class="tabel"><thead><tr><th>Nama Lengkap</th><th>NIS</th><th>Kelas</th><th>Angkatan</th><th>Poin</th>' + (kolomStatus ? '<th>Status</th>' : '') + '<th class="kanan"><span class="sr">Buka</span></th></tr></thead><tbody>' +
          tampil.map(function (s) { var href = '#/siswa/' + encodeURIComponent(s.nis); return '<tr class="baris-klik" data-href="' + href + '"><td><div class="siswa-sel">' + avatar(s.nama, s.foto, '', s.poin) + '<b>' + esc(s.nama) + '</b></div></td><td class="redup">' + esc(s.nis) + '</td><td>' + esc(s.kelas) + '</td><td class="redup">' + esc(s.angkatan) + '</td><td>' + poinTenang(s.poin) + '</td>' + (kolomStatus ? '<td>' + (s.status === 'Aktif' ? '<span class="redup">Aktif</span>' : statusTenang(s.status)) + '</td>' : '') + '<td class="kanan"><a class="tautan-detail" href="' + href + '" aria-label="Lihat detail ' + esc(s.nama) + '">' + ikon('chevron_right') + '</a></td></tr>'; }).join('') + '</tbody></table></div>' +
          '<div class="daftar-kartu">' + tampil.map(function (s) { return '<a class="kartu-siswa baris-siswa" href="#/siswa/' + encodeURIComponent(s.nis) + '">' + avatar(s.nama, s.foto, '', s.poin) + '<div class="isi-bs"><b>' + esc(s.nama) + '</b><small>Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.nis) + (s.status !== 'Aktif' ? ' · ' + esc(s.status) : '') + '</small></div><span class="poin-bs">' + poinTenang(s.poin) + '<small>poin</small></span>' + ikon('chevron_right', 'k') + '</a>'; }).join('') + '</div>' +
          (hasil.length > tampil.length ? '<div class="lebih"><button class="tbl lembut" data-aksi="lebih">Tampilkan lebih banyak</button></div>' : '')
          : kosong(daftar.length ? 'Tidak ada siswa yang cocok' : 'Belum ada data siswa', daftar.length ? 'Ubah filter atau kata kunci pencarian.' : 'Impor data siswa dari Excel lewat menu Unggah Berkas.', 'groups', !daftar.length && iz.unggah ? '<a class="tbl jarak" href="#/unggah">' + ikon('upload_file') + ' Unggah Data Siswa</a>' : '');
      }
      ctx.aksi('saring', saring);
      ctx.aksi('fKelas', function (el) { st.kelas = el.getAttribute('data-v'); st.tampil = 60; $$('[data-aksi=fKelas]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); saring(); });
      ctx.aksi('fStatus', function (el) { st.status = el.getAttribute('data-v'); st.tampil = 60; $$('[data-aksi=fStatus]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); saring(); });
      ctx.aksi('fPerhatian', function (el) { st.perhatian = !st.perhatian; el.classList.toggle('aktif', st.perhatian); saring(); });
      ctx.aksi('lebih', function () { st.tampil += 100; saring(); });
      ctx.aksi('tambah', function () { formSiswa(null); });
      ctx.nanti(saring);
    });
  }
});
function formSiswa(s) {
  var baru = !s; s = s || { status: 'Aktif', angkatan: String(new Date().getFullYear()) };
  var adm = Sesi.boot.izin.tambahSiswa;
  var m = Modal.buka({ judul: baru ? 'Tambah Siswa' : 'Ubah Data Siswa', isi: '<form class="form" id="fSiswa" data-submit="simpanSiswa">' +
    '<div class="baris"><div class="field"><label for="sNis">NIS <span class="wajib">*</span></label><input class="inp" id="sNis" inputmode="numeric" required value="' + esc(s.nis || '') + '"' + (baru ? '' : ' readonly') + '></div><div class="field"><label for="sNisn">NISN</label><input class="inp" id="sNisn" inputmode="numeric" maxlength="10" value="' + esc(s.nisn || '') + '"></div></div>' +
    '<div class="field"><label for="sNama">Nama lengkap <span class="wajib">*</span></label><input class="inp" id="sNama" required value="' + esc(s.nama || '') + '"></div>' +
    '<div class="baris r3"><div class="field"><label for="sKelas">Kelas <span class="wajib">*</span></label><input class="inp" id="sKelas" required placeholder="7A" value="' + esc(s.kelas || '') + '" list="dlKelas"><datalist id="dlKelas">' + (Sesi.boot.kelas || []).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div>' +
    '<div class="field"><label for="sAngkatan">Angkatan</label><input class="inp" id="sAngkatan" inputmode="numeric" value="' + esc(s.angkatan || '') + '"></div>' +
    '<div class="field"><label for="sJk">Jenis kelamin</label><select class="inp" id="sJk"><option value="">—</option><option value="L"' + (s.jk === 'L' ? ' selected' : '') + '>Laki-laki</option><option value="P"' + (s.jk === 'P' ? ' selected' : '') + '>Perempuan</option></select></div></div>' +
    '<div class="baris"><div class="field"><label for="sOrtu">Nama orang tua/wali</label><input class="inp" id="sOrtu" value="' + esc(s.nama_ortu || '') + '"></div><div class="field"><label for="sHp">No. HP/WA orang tua</label><input class="inp" id="sHp" inputmode="tel" value="' + esc(s.hp_ortu || '') + '"></div></div>' +
    '<div class="field"><label for="sStatus">Status</label><select class="inp" id="sStatus">' + ['Aktif', 'Pindah', 'Lulus'].map(function (x) { return '<option' + (s.status === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
    (baru && !adm ? '<p class="pesan-salah">Hanya Admin yang dapat menambah siswa.</p>' : '') + '</form>',
    kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" type="submit" form="fSiswa">Simpan</button>' });
  Global.simpanSiswa = function () {
    var t = $('button[type=submit]', m); t.classList.add('sibuk');
    var data = { nis: $('#sNis').value.trim(), nisn: $('#sNisn').value.trim(), nama: $('#sNama').value, kelas: $('#sKelas').value, angkatan: $('#sAngkatan').value, jk: $('#sJk').value, nama_ortu: $('#sOrtu').value, hp_ortu: $('#sHp').value, status: $('#sStatus').value };
    T('siswa.simpan', data, { sesudah: [['siswa.list', {}], ['siswa.detail', { nis: data.nis }]] }).then(function () { Modal.tutup(); toast('Data siswa disimpan.', 'sukses'); Router.tampilkan({ diam: true }); })
      .catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
  };
}

/* =========================== DETAIL SISWA =========================== */
Router.daftar('detail', {
  judul: 'Detail Siswa', kerangka: Rangka.umum,
  muat: function (q) { return q && q.nis ? [['siswa.detail', { nis: q.nis }]] : []; },
  render: function (ctx) {
    var st = ctx.hst(); st.jenis = st.jenis || '';
    if (st.nis !== ctx.q.nis) { st.nis = ctx.q.nis; st.jenis = ''; }
    return Q('siswa.detail', { nis: ctx.q.nis }).then(function (d) {
      if (ctx.basi()) return;
      var s = d.siswa, iz = Sesi.boot.izin, me = Sesi.me, awal = s.poin_awal || 100;
      var titik = [{ label: 'Awal', poin: awal, aktif: false }].concat(d.grafik), nilai = titik.map(function (t) { return t.poin; }).filter(function (v) { return v !== null; });
      var yMin = Math.max(0, Math.floor((Math.min.apply(null, nilai) - 10) / 20) * 20), yMaks = Math.max(yMin + 40, Math.ceil((Math.max.apply(null, nilai) + 10) / 20) * 20);
      var aktif = titik.findIndex(function (t) { return t.aktif; });
      var catatan = d.catatan.filter(function (c) { return !st.jenis || c.jenis === st.jenis; });
      var bolehUbah = function (c) { return iz.konfirmasi || (c.pencatat_email === me.email && c.status === 'Usulan'); };
      var persen = Math.max(0, Math.min(100, Math.round(s.poin / awal * 100))), warnaPoin = s.kondisi === 'aman' ? 'var(--primer)' : s.kondisi === 'perhatian' ? '#E59E0B' : '#DC2626';
      /* v1.7: identitas & poin siswa di kepala halaman (tanpa panel kanan) */
      ctx.el.innerHTML = '<a class="kembali" href="#/siswa">' + ikon('arrow_back', 'k') + ' Data Siswa</a>' +
        '<section class="kartu profil-siswa"><div class="ps-id">' + avatar(s.nama, s.foto, 'besar', s.poin) + '<div class="ps-nama"><h1>' + esc(s.nama) + '</h1>' +
        '<p>Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.nis) + (d.wali ? ' · Wali kelas ' + esc(d.wali.nama) : '') + '</p>' +
        (s.status !== 'Aktif' ? '<div class="ps-status">' + statusTenang(s.status) + '</div>' : '') + (s.keterangan ? '<p class="bantu">' + esc(s.keterangan) + '</p>' : '') + '</div></div>' +
        '<div class="ps-poin"><div class="ps-angka"><b style="color:' + warnaPoin + '">' + s.poin + '</b><span>/ ' + awal + ' poin</span></div>' +
        '<div class="progres" title="Poin saat ini dibanding poin awal"><i style="width:' + persen + '%;background:' + warnaPoin + '"></i></div>' +
        '<div class="ps-rinci"><span>Kebaikan <b class="angka-plus">' + bertanda(d.ringkas.kebaikan) + '</b></span><span>Pelanggaran <b class="angka-min">' + d.ringkas.pelanggaran + '</b></span></div></div>' +
        '<div class="ps-aksi">' + (s.status === 'Aktif' ? '<a class="tbl kecil" href="#/input?nis=' + encodeURIComponent(s.nis) + '">' + ikon('add', 'k') + ' Tambah Catatan</a>' : '') +
        (s.hp_ortu ? '<a class="tbl kecil garis" target="_blank" rel="noopener" href="' + waLink(s.hp_ortu, 'Assalamualaikum Bapak/Ibu ' + (s.nama_ortu || 'Orang Tua/Wali') + ' dari ' + s.nama + ' (kelas ' + s.kelas + '). Kami dari ' + namaSekolah() + ' ingin menyampaikan informasi perkembangan kedisiplinan ananda.') + '">' + ikon('chat', 'k') + ' WhatsApp Orang Tua</a>' : '') +
        '<button class="tbl kecil garis" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak Rekam Jejak</button>' +
        (iz.ubahSiswa || iz.admin ? '<button class="tbl kecil garis tbl-ikon" data-aksi="menuSiswa" aria-label="Aksi lain untuk ' + esc(s.nama) + '" title="Aksi lain">' + ikon('more_horiz', 'k') + '</button>' : '') +
        (iz.ubahSiswa ? '<input type="file" accept="image/*" id="inFoto" data-change="foto" hidden>' : '') + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat Poin</h2><span class="redup">Kelas 7 – 9, per semester</span></div>' +
        grafikGaris({ label: titik.map(function (t) { return innerWidth < 768 ? t.label.replace(/Kls (\d) \(Smt (\d)\)/, '$1·S$2') : t.label; }), seri: [{ data: titik.map(function (t) { return t.poin; }), titik: true }], aktif: aktif, sumbuY: true, labelTitik: true, yMin: yMin, yMaks: yMaks, langkahY: 20, tinggi: innerWidth < 768 ? 280 : 270, lebar: innerWidth < 768 ? 420 : 940, aria: 'Riwayat poin per semester' }) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat Catatan</h2><div class="kanan"><span class="pil-pilih"><select data-change="fJenis" aria-label="Filter jenis"><option value="">Semua</option><option value="Pelanggaran"' + (st.jenis === 'Pelanggaran' ? ' selected' : '') + '>Pelanggaran</option><option value="Kebaikan"' + (st.jenis === 'Kebaikan' ? ' selected' : '') + '>Kebaikan</option></select></span>' +
        '</div></div>' +
        (catatan.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Aturan</th><th>Poin</th><th>Pencatat</th><th>Status</th><th></th></tr></thead><tbody>' +
          catatan.map(function (c) { return '<tr><td style="white-space:nowrap">' + fmtTgl(c.tanggal) + '</td><td>' + jenisTenang(c.jenis) + '</td><td style="min-width:220px">' + esc(c.aturan) + (c.ket ? '<br><small class="redup">' + esc(c.ket) + '</small>' : '') + '</td><td style="white-space:nowrap"><span class="' + (c.poin < 0 ? 'angka-min' : 'angka-plus') + '">' + bertanda(c.poin) + ' Poin</span></td><td>' + esc(c.pencatat) + '</td><td>' + statusTenang(c.status) + infoKonf(c) + '</td><td class="kanan" style="white-space:nowrap">' + (c.bukti ? '<button class="ikon-tbl" data-aksi="bukti" data-id="' + c.id + '" aria-label="Lihat bukti">' + ikon('image') + '</button>' : '') + (bolehUbah(c) ? '<button class="ikon-tbl" data-aksi="menuCat" data-id="' + c.id + '" aria-label="Aksi">' + ikon('more_horiz') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
          : kosong('Belum ada catatan', 'Catatan pelanggaran dan kebaikan siswa akan tampil di sini.', 'history')) + '</section>' +
        ((d.arsip || []).length ? '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('inventory_2') + 'Catatan Tahun Ajaran Diarsipkan</h2><p>Sudah dipindah ke arsip; poinnya tetap dihitung.</p></div><button class="tbl kecil garis" data-aksi="lihatArsip">' + ikon('visibility', 'k') + ' Lihat Catatan Arsip</button></div>' +
          d.arsip.map(function (x) { return '<div class="catatan-mini" style="box-shadow:none;background:var(--lembut-2)"><div><b>Tahun Ajaran ' + esc(x.ta) + '</b><small>' + x.catatan + ' catatan · ' + x.nBaik + ' kebaikan · ' + x.nPel + ' pelanggaran</small></div><div style="text-align:right;white-space:nowrap"><span class="angka-plus">' + bertanda(x.kebaikan) + '</span> <span class="angka-min">' + x.pelanggaran + '</span></div></div>'; }).join('') + '</section>' : '') +
        (d.surat.length ? '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('mail') + 'Surat Panggilan</h2></div>' + d.surat.map(function (x) { return '<div class="catatan-mini" style="box-shadow:none;background:var(--lembut-2)"><div><b>' + esc(x.nomor || 'Draf') + '</b><small>' + esc(x.tingkat) + ' · ' + fmtTgl(x.tanggal) + (x.tlStatus ? ' · ' + esc(x.tlStatus) : '') + '</small></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + statusTenang(x.status) + (x.status === 'Diterbitkan' ? lencanaTL(x.tl) : '') + '</div></div>'; }).join('') + '</section>' : '');
      ctx.aksi('menuSiswa', function (el) {
        menuPop(el, (iz.ubahSiswa ? '<button data-aksi="ubah">' + ikon('edit') + 'Ubah data siswa</button><button data-aksi="gantiFoto">' + ikon('add_a_photo') + 'Ganti foto</button>' : '') +
          (iz.admin ? (iz.ubahSiswa ? '<hr>' : '') + '<button data-aksi="hapusSiswa" style="color:var(--merah)">' + ikon('delete') + 'Hapus siswa</button>' : ''));
      });
      ctx.aksi('gantiFoto', function () { var f = $('#inFoto'); if (f) f.click(); });
      ctx.aksi('fJenis', function (el) { st.jenis = el.value; Router.tampilkan({ diam: true }); });
      ctx.aksi('bukti', function (el) { lihatBukti(el.getAttribute('data-id')); });
      ctx.aksi('menuCat', function (el) { var c = d.catatan.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (c) { c.nama = s.nama; menuCatatan(el, c); } });
      ctx.aksi('ubah', function () { formSiswa(s); });
      ctx.aksi('lihatArsip', function (el) {
        el.classList.add('sibuk');
        API.panggil('arsip.catatan', { nis: s.nis }, { batasMs: 90000 }).then(function (rows) {
          var gagal = rows.filter(function (c) { return c.galat; }), isi = rows.filter(function (c) { return !c.galat; });
          Modal.buka({ judul: 'Catatan Arsip · ' + s.nama, lebar: true, tanpaFokus: true,
            isi: (gagal.length ? '<p class="bantu" style="color:var(--merah)">Arsip ' + gagal.map(function (g) { return esc(g.ta); }).join(', ') + ' tidak dapat dibuka.</p>' : '') +
              (isi.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>TA</th><th>Tanggal</th><th>Jenis</th><th>Aturan</th><th>Poin</th><th>Pencatat</th><th>Status</th></tr></thead><tbody>' + isi.map(function (c) {
                return '<tr><td style="white-space:nowrap">' + esc(c.ta) + '</td><td style="white-space:nowrap">' + fmtTgl(c.tanggal) + '</td><td>' + lencana(c.jenis, c.jenis === 'Kebaikan' ? 'biru' : 'merah') + '</td><td style="max-width:260px">' + esc(c.nama_aturan) + (c.keterangan ? '<br><small class="redup">' + esc(c.keterangan) + '</small>' : '') + '</td><td style="white-space:nowrap"><span class="' + (c.poin < 0 ? 'angka-min' : 'angka-plus') + '">' + bertanda(c.poin) + '</span></td><td>' + esc(c.pencatat_nama) + '</td><td>' + lencanaStatus(c.status) + '</td></tr>';
              }).join('') + '</tbody></table></div>' : kosong('Tidak ada catatan arsip', '', 'inventory_2')),
            kaki: '<button class="tbl" data-tutup>Tutup</button>' });
        }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); });
      });
      ctx.aksi('cetak', function () { Cetak.rekamJejak(d); });
      ctx.aksi('hapusSiswa', function () {
        Modal.konfirmasi('Hapus siswa permanen?', '<b>' + esc(s.nama) + '</b> (NIS ' + esc(s.nis) + ') akan dihapus dari daftar siswa beserta ' + d.catatan.length + ' catatannya, dan draf suratnya dibatalkan. Surat yang sudah terbit tetap diarsipkan. Untuk siswa yang pindah atau lulus, sebaiknya cukup ubah statusnya.',
          { ya: 'Hapus permanen', bahaya: true, isiTambah: '<div class="field" style="margin-top:14px"><label for="kHapus">Ketik <b>HAPUS</b> untuk konfirmasi</label><input class="inp" id="kHapus" autocomplete="off"></div>',
            ambil: function (m) { var v = $('#kHapus', m).value.trim().toUpperCase(); if (v !== 'HAPUS') { toast('Ketik HAPUS untuk konfirmasi.', 'galat'); return null; } return v; } })
          .then(function (v) { if (v) T('siswa.hapus', { nis: s.nis, konfirmasi: v }, { sesudah: [['siswa.list', {}]] }).then(function () { toast(s.nama + ' dihapus.', 'sukses'); location.hash = '#/siswa'; }).catch(galatKeToast); });
      });
      ctx.aksi('foto', function (el) {
        var f = el.files[0]; if (!f) return;
        kecilkanGambar(f, 600, .85).then(function (g) {
          toast('Mengunggah foto…', 'info');
          return T('berkas.unggah', { jenis: 'foto', berkas: [{ nis: s.nis, mime: g.mime, data: g.data }] }, { sesudah: [['siswa.detail', { nis: s.nis }], ['siswa.list', {}]] });
        }).then(function (r) { if (r.gagal && r.gagal.length) toast(r.gagal[0].alasan, 'galat'); else { toast('Foto diperbarui.', 'sukses'); Router.tampilkan({ diam: true }); } }).catch(galatKeToast);
      });
    });
  }
});
