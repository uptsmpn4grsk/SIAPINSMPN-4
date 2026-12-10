/* =====================================================================
 * halaman-3.js (v1.4) — Mode Piket (input cepat semua guru) dan
 * Rapor Kedisiplinan per Semester (cetak per kelas / per siswa).
 * ===================================================================== */

/* =========================== MODE PIKET =========================== */
function kodeKelasCari(q) {
  var s = String(q || '').toUpperCase().replace(/[\s.\-_]/g, '');
  var m = s.match(/^(VIII|VII|IX|7|8|9)([A-Z])$/); if (!m) return '';
  return ({ VII: '7', VIII: '8', IX: '9' }[m[1]] || m[1]) + m[2];
}
Router.daftar('piket', {
  judul: 'Mode Piket', segarDiam: false,
  muat: function () { return [['piket.data', {}]]; },
  render: function (ctx) {
    var st = ctx.hst();
    if (st.kode === undefined) { var simpan = ''; try { simpan = localStorage.getItem('siapin_piket_kode') || ''; } catch (e) { } Object.assign(st, { kode: simpan, cari: '', ket: '' }); }
    return Q('piket.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var proses = {}, antre = {}, waktuKirim = null;
      var cocok = function () { return (d.aturan || []).some(function (a) { return a.kode === st.kode; }); };
      if (!cocok()) st.kode = d.aturan.length === 1 ? d.aturan[0].kode : '';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Mode Piket</h1><p>Catat cepat pelanggaran ringan saat piket (terlambat, seragam, atribut). Pilih pelanggaran sekali, lalu cukup ketuk nama siswa.</p></div>' +
        '<span class="lencana ' + (d.langsung ? 'l-hijau">Langsung Terkonfirmasi' : 'l-biru">Menjadi Usulan') + '</span></div>' +
        '<div class="grid g-piket"><section class="kartu">' +
        '<h2 class="piket-judul"><span class="nomor">1</span>Pilih pelanggaran</h2><div class="piket-aturan" id="pkAturan" role="radiogroup" aria-label="Pelanggaran piket"></div>' +
        '<h2 class="piket-judul"><span class="nomor">2</span>Ketuk nama siswa</h2>' +
        '<div class="cari-piket">' + ikon('search') + '<input class="inp" id="cariPiket" type="search" placeholder="Ketik 2–3 huruf nama, NIS, atau kelas (mis. 7A)…" autocomplete="off" data-input="cariPiket" value="' + esc(st.cari) + '" aria-label="Cari siswa"></div>' +
        '<details class="piket-ket"' + (st.ket ? ' open' : '') + '><summary>Tambah keterangan <span class="opsi">(opsional, ikut ke catatan berikutnya)</span></summary><input class="inp" id="ketPiket" maxlength="200" placeholder="mis. terlambat 15 menit" data-input="ketPiket" value="' + esc(st.ket) + '"></details>' +
        '<div id="hasilPiket" class="piket-hasil" aria-live="polite"></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Dicatat Hari Ini</h2><p>' + fmtTgl(d.hariIni, true) + ' · <span id="nPiket">0</span> catatan Mode Piket</p></div></div><div id="daftarPiket"></div></section></div>';

      function aturanIni() { return (d.aturan || []).filter(function (a) { return a.kode === st.kode; })[0]; }
      function gambarAturan() {
        var el = $('#pkAturan');
        el.innerHTML = d.aturan.length ? d.aturan.map(function (a) {
          return '<button type="button" role="radio" aria-checked="' + (a.kode === st.kode) + '" class="' + (a.kode === st.kode ? 'aktif' : '') + '" data-aksi="pilihKode" data-kode="' + esc(a.kode) + '"><span>' + esc(a.nama) + '<small>' + esc(a.kategori || a.kode) + '</small></span><b>' + bertanda(a.poin) + '</b></button>';
        }).join('') : '<p class="redup">Belum ada aturan untuk Mode Piket. Admin dapat memilihnya di Pengaturan → Umum.</p>';
      }
      function sudahMap() { var m = {}; (d.dicatat || []).forEach(function (c) { (m[c.nis] = m[c.nis] || []).push(c); }); return m; }
      function gambarHasil() {
        var el = $('#hasilPiket'), q = String(st.cari || '').trim(), kls = kodeKelasCari(q), daftar = [], judul = '';
        if (!q || (!kls && q.length < 2)) { el.innerHTML = '<div class="kosong kecil">' + ikon('door_front') + '<p>Ketik minimal 2 huruf nama atau NIS. Ketik kode kelas (mis. <b>7A</b>) untuk menampilkan seluruh siswa kelas itu.</p></div>'; return; }
        if (kls) { daftar = d.siswa.filter(function (s) { return s[2] === kls; }); judul = 'Kelas ' + kls + ' · ' + daftar.length + ' siswa'; }
        else {
          var ql = q.toLowerCase();
          daftar = d.siswa.filter(function (s) { return (s[1] + ' ' + s[0] + ' ' + s[2]).toLowerCase().indexOf(ql) > -1; }).slice(0, 30);
        }
        if (!daftar.length) { el.innerHTML = '<div class="kosong kecil">' + ikon('person') + '<p>Siswa tidak ditemukan.</p></div>'; return; }
        var sudah = sudahMap();
        el.innerHTML = (judul ? '<div class="grup-piket">' + esc(judul) + '</div>' : '') + daftar.map(function (s) {
          var cat = sudah[s[0]] || [], kena = cat.some(function (c) { return c.kode === st.kode; }), jalan = proses[s[0] + '|' + st.kode];
          var lain = cat.filter(function (c) { return c.kode !== st.kode; }).map(function (c) { return c.aturan; });
          var label = jalan ? 'Mencatat…' : kena ? ikon('check', 'k') + 'Sudah dicatat' : 'Ketuk';
          return '<button type="button" class="piket-siswa' + (kena ? ' sudah' : '') + (jalan ? ' jalan' : '') + '" data-aksi="catatSiswa" data-nis="' + esc(s[0]) + '"' + (kena || jalan ? ' aria-disabled="true"' : '') + '>' +
            avatar(s[1], '', 'kecil') + '<span class="nm"><b>' + esc(s[1]) + '</b><small>Kelas ' + esc(s[2]) + ' · NIS ' + esc(s[0]) + (lain.length ? ' · hari ini: ' + esc(lain.join(', ')) : '') + '</small></span><span class="st">' + label + '</span></button>';
        }).join('');
      }
      function gambarDaftar() {
        var c = d.dicatat || [], el = $('#daftarPiket'); $('#nPiket').textContent = c.length;
        el.innerHTML = c.length ? '<div class="daftar-piket">' + c.slice(0, 150).map(function (x) {
          return '<div class="baris-piket"><span class="jam">' + esc(x.jam || '') + '</span><div class="isi"><b>' + esc(x.nama) + ' <small>· ' + esc(x.kelas) + '</small></b><small>' + esc(x.aturan) + (x.ket ? ' — ' + esc(x.ket) : '') + ' · oleh ' + esc(x.pencatat) + '</small></div>' +
            (x.status === 'Usulan' ? '<span class="lencana l-biru">Usulan</span>' : '') + '<span class="lencana ' + (x.poin < 0 ? 'l-merah' : 'l-hijau') + '">' + bertanda(x.poin) + '</span>' +
            (x.bolehBatal ? '<button type="button" class="tbl mini hantu" data-aksi="batalPiket" data-id="' + esc(x.id) + '" aria-label="Batalkan catatan ' + esc(x.nama) + '">' + ikon('undo', 'k') + 'Batal</button>' : '') + '</div>';
        }).join('') + '</div>' : kosong('Belum ada catatan piket hari ini', 'Catatan yang Anda ketuk akan muncul di sini.', 'task_alt');
      }
      function segarkan() { gambarHasil(); gambarDaftar(); }
      function ambilBaru(paksa) { return Q('piket.data', {}, paksa ? { paksa: true } : undefined).then(function (b) { if (b && !ctx.basi()) { d = b; if (!cocok()) st.kode = ''; gambarAturan(); segarkan(); } }); }
      function kirim() {
        waktuKirim = null;
        Object.keys(antre).forEach(function (kode) {
          var nis = antre[kode]; delete antre[kode]; if (!nis.length) return;
          T('piket.catat', { kode: kode, nis: nis, keterangan: st.ket }, { sesudah: [['piket.data', {}]] }).then(function (r) {
            nis.forEach(function (n) { delete proses[n + '|' + kode]; });
            var pesan = r.jumlah ? r.jumlah + ' siswa dicatat' + (r.status === 'Usulan' ? ' sebagai usulan.' : '.') : 'Tidak ada yang dicatat.';
            if (r.lewati.length) pesan += ' ' + r.lewati.length + ' dilewati (' + r.lewati[0].nama + ' ' + r.lewati[0].alasan + ').';
            toast(pesan, r.jumlah ? 'sukses' : 'info');
            return ambilBaru();
          }).catch(function (e) { nis.forEach(function (n) { delete proses[n + '|' + kode]; }); if (!ctx.basi()) gambarHasil(); galatKeToast(e); });
        });
      }
      ctx.aksi('pilihKode', function (el) {
        st.kode = el.getAttribute('data-kode'); try { localStorage.setItem('siapin_piket_kode', st.kode); } catch (e) { }
        gambarAturan(); gambarHasil(); var c = $('#cariPiket'); if (c && matchMedia('(pointer:fine)').matches) c.focus();
      });
      ctx.aksi('cariPiket', function (el) { st.cari = el.value; gambarHasil(); });
      ctx.aksi('ketPiket', function (el) { st.ket = el.value; });
      ctx.aksi('catatSiswa', function (el) {
        if (el.getAttribute('aria-disabled') === 'true') return;
        if (!aturanIni()) { toast('Pilih pelanggaran di langkah 1 dulu.', 'galat'); $('#pkAturan').classList.add('goyang'); setTimeout(function () { var a = $('#pkAturan'); if (a) a.classList.remove('goyang'); }, 500); return; }
        var nis = el.getAttribute('data-nis'); proses[nis + '|' + st.kode] = 1;
        (antre[st.kode] = antre[st.kode] || []).push(nis);
        gambarHasil(); clearTimeout(waktuKirim); waktuKirim = setTimeout(kirim, 700);           // ketukan beruntun digabung jadi 1 panggilan
      });
      ctx.aksi('batalPiket', function (el) {
        var id = el.getAttribute('data-id'), x = (d.dicatat || []).filter(function (c) { return c.id === id; })[0]; if (!x) return;
        Modal.konfirmasi('Batalkan catatan piket?', 'Catatan <b>' + esc(x.aturan) + '</b> untuk <b>' + esc(x.nama) + '</b> akan dibatalkan dan poinnya dikembalikan.', { ya: 'Ya, batalkan', bahaya: true }).then(function (ya) {
          if (!ya) return;
          T('piket.batal', { id: id }, { sesudah: [['piket.data', {}]] }).then(function () { toast('Catatan dibatalkan.', 'sukses'); return ambilBaru(); }).catch(galatKeToast);
        });
      });
      ctx.nanti(function () {
        gambarAturan(); segarkan();
        /* Halaman ini tidak dirender ulang diam-diam (agar ketikan tidak hilang): data lama/basi diperbarui di tempat */
        var e = Data.c[Data.kunci('piket.data', {})];
        if (e && (e.basi || Date.now() - e.t > 20000)) ambilBaru(true).catch(function () { });
        document.addEventListener('visibilitychange', function lihat() {
          if (ctx.basi()) { document.removeEventListener('visibilitychange', lihat); return; }
          if (!document.hidden) ambilBaru(true).catch(function () { });
        });
        var c = $('#cariPiket');
        if (c) c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('#hasilPiket .piket-siswa:not([aria-disabled="true"])'); if (b) b.click(); } });
      });
    });
  }
});

/* =========================== RAPOR KEDISIPLINAN SEMESTER =========================== */
var PREDIKAT_WARNA = { 'Sangat Baik': 'l-hijau', 'Baik': 'l-biru', 'Cukup': 'l-kuning', 'Perlu Bimbingan': 'l-merah' };
function smtSekarang() { return new Date().getMonth() >= 6 ? 1 : 2; }
function opsiKelasRapor() { var me = Sesi.me || {}, b = Sesi.boot || {}; return me.peran === 'Wali Kelas' ? (me.kelas || []) : (b.kelas || []); }
function payloadRapor() {
  var st = HST.rapor || {}, taNow = (Sesi.boot && Sesi.boot.branding.tahunAjaran) || '', opsi = opsiKelasRapor();
  var ta = st.ta || taNow;
  return { kelas: st.kelas && opsi.indexOf(st.kelas) > -1 ? st.kelas : (opsi[0] || ''), smt: st.smt || (ta === taNow ? smtSekarang() : 2), ta: ta };
}
Router.daftar('rapor', {
  judul: 'Rapor Semester', kerangka: Rangka.dashboard,
  muat: function () { return [['rapor.data', payloadRapor()]]; },
  render: function (ctx) {
    var st = ctx.hst();
    return Promise.all([Q('rapor.data', payloadRapor()), Sesi.boot.branding.ttd ? Aset.ttd() : '']).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ttd = h[1] || '', taNow = Sesi.boot.branding.tahunAjaran, y = Number(String(taNow).slice(0, 4));
      var sel = function (id, aksi, opsi, nilai, lbl) { return '<div class="field"><label for="' + id + '" style="font-weight:500;font-size:13px;color:var(--teks-2)">' + lbl + '</label><select class="inp" id="' + id + '" data-change="' + aksi + '">' + opsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(nilai) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; };
      var r = d.ringkas, per = r.predikat;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Rapor Kedisiplinan Semester</h1><p>Poin awal & akhir semester, predikat, dan deskripsi otomatis setiap siswa. Siap dicetak sebagai lampiran rapor.</p></div>' +
        '<div class="aksi-kepala"><button class="tbl garis" data-aksi="cetakRekap">' + ikon('print') + ' Rekap Kelas</button><button class="tbl" data-aksi="cetakSemua"' + (d.siswa.length ? '' : ' disabled') + '>' + ikon('print') + ' Cetak Rapor Semua Siswa</button></div></div>' +
        '<section class="kartu" style="padding:20px 24px;margin-bottom:20px"><div class="baris r-filter r-rapor">' +
        sel('rpKelas', 'kelas', opsiKelasRapor().map(function (k) { return [k, 'Kelas ' + k]; }), d.kelas, 'Kelas') +
        sel('rpSmt', 'smt', [[1, 'Semester 1 (Ganjil) · Jul–Des'], [2, 'Semester 2 (Genap) · Jan–Jun']], d.smt, 'Semester') +
        sel('rpTa', 'ta', [[taNow, taNow + ' (berjalan)'], [(y - 1) + '/' + y, (y - 1) + '/' + y]], d.ta, 'Tahun Ajaran') + '</div></section>' +
        (d.berjalan ? '<div class="info-bar">' + ikon('info', 'k') + '<span>Semester ini masih berjalan. Poin akhir dihitung sampai hari ini dan akan berubah bila ada catatan baru.</span></div>' : '') +
        '<div class="stat-rapor"><div><b>' + r.jumlah + '</b><small>Siswa</small></div><div><b>' + r.rata + '</b><small>Rata-rata poin akhir</small></div>' +
        ['Sangat Baik', 'Baik', 'Cukup', 'Perlu Bimbingan'].map(function (p) { return '<div class="' + PREDIKAT_WARNA[p] + '"><b>' + per[p] + '</b><small>' + p + '</small></div>'; }).join('') + '</div>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Kelas ' + esc(d.kelas) + ' · ' + esc(d.label) + '</h2><p>Wali kelas: ' + esc(d.wali.nama || '-') + '</p></div></div>' +
        (d.siswa.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>No</th><th>Nama Siswa</th><th class="kanan">Poin Awal</th><th class="kanan">Kebaikan</th><th class="kanan">Pelanggaran</th><th class="kanan">Poin Akhir</th><th>Predikat</th><th>Aksi</th></tr></thead><tbody>' +
          d.siswa.map(function (s, i) {
            return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(s.nama) + '</b><br><small class="redup">NIS ' + esc(s.nis) + (s.status !== 'Aktif' ? ' · ' + esc(s.status) : '') + '</small></td><td class="kanan">' + s.poinAwal + '</td>' +
              '<td class="kanan">' + s.nBaik + ' <small class="redup">(' + bertanda(s.poinBaik) + ')</small></td><td class="kanan">' + s.nPel + ' <small class="redup">(' + s.poinPel + ')</small></td><td class="kanan"><b>' + s.poinAkhir + '</b></td>' +
              '<td><span class="lencana ' + PREDIKAT_WARNA[s.predikat] + '">' + s.predikat + '</span></td><td style="white-space:nowrap"><button class="tbl mini lembut" data-aksi="lihat" data-i="' + i + '">Lihat</button> <button class="tbl mini garis" data-aksi="cetakSatu" data-i="' + i + '" aria-label="Cetak rapor ' + esc(s.nama) + '">' + ikon('print', 'k') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : kosong('Belum ada siswa di kelas ini', 'Pilih kelas lain atau periksa Data Siswa.', 'groups')) + '</section>';
      var ganti = function (k, v) { st[k] = v; Router.tampilkan({ diam: true }); };
      ctx.aksi('kelas', function (el) { ganti('kelas', el.value); });
      ctx.aksi('smt', function (el) { ganti('smt', Number(el.value)); });
      ctx.aksi('ta', function (el) { st.smt = el.value === taNow ? smtSekarang() : 2; ganti('ta', el.value); });
      ctx.aksi('lihat', function (el) {
        var s = d.siswa[Number(el.getAttribute('data-i'))];
        Modal.buka({ judul: 'Rapor ' + s.nama, lebar: 820, isi: '<div class="kertas rapor-pratinjau">' + raporHtml(d, s, ttd) + '</div>', kaki: '<button class="tbl garis" data-tutup>Tutup</button><button class="tbl" data-aksi-modal="cetak">' + ikon('print') + ' Cetak</button>' })
          .querySelector('[data-aksi-modal="cetak"]').onclick = function () { Modal.tutup(); Cetak.rapor(d, [s], ttd); };
      });
      ctx.aksi('cetakSatu', function (el) { Cetak.rapor(d, [d.siswa[Number(el.getAttribute('data-i'))]], ttd); });
      ctx.aksi('cetakSemua', function () { Cetak.rapor(d, d.siswa, ttd); });
      ctx.aksi('cetakRekap', function () { Cetak.raporKelas(d, ttd); });
    });
  }
});

function ttdRapor(d, ttd, tanpaOrtu) {
  var kolom = function (judul, nama, nip, img) { return '<div><span>' + judul + '</span>' + (img ? '<img class="ttd-img" src="' + esc(img) + '" alt="">' : '<i class="ruang-ttd"></i>') + '<b>' + esc(nama || '……………………………') + '</b>' + (nip ? '<small>NIP. ' + esc(nip) + '</small>' : '') + '</div>'; };
  return '<p class="rapor-tgl">' + esc(d.sekolah.kota || '') + (d.sekolah.kota ? ', ' : '') + fmtTgl(tglLokal(), true) + '</p><div class="rapor-ttd' + (tanpaOrtu ? ' dua' : '') + '">' +
    (tanpaOrtu ? '' : kolom('Orang Tua/Wali Siswa', '', '', '')) + kolom('Wali Kelas', d.wali.nama, d.wali.nip, '') + kolom('Mengetahui,<br>Kepala Sekolah', d.kepala.nama, d.kepala.nip, ttd) + '</div>';
}
function raporHtml(d, s, ttd) {
  var bar = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
  var cat = s.catatan || [], tampil = cat.slice(-20);
  return '<h1 class="rapor-judul">RAPOR KEDISIPLINAN SISWA</h1><div class="sub-cetak" style="text-align:center">' + esc(d.label) + '</div>' +
    '<table class="rapor-id"><tr><td>Nama Siswa</td><td>: <b>' + esc(s.nama) + '</b></td><td>Kelas</td><td>: ' + esc(d.kelas) + '</td></tr><tr><td>NIS / NISN</td><td>: ' + esc(s.nis) + ' / ' + esc(s.nisn || '-') + '</td><td>Semester</td><td>: ' + d.smt + (d.smt === 1 ? ' (Ganjil)' : ' (Genap)') + '</td></tr></table>' +
    '<table class="tabel rapor-nilai"><tbody>' + bar('Poin awal semester', s.poinAwal) + bar('Kebaikan / prestasi', s.nBaik + ' catatan (' + bertanda(s.poinBaik) + ' poin)') + bar('Pelanggaran', s.nPel + ' catatan (' + s.poinPel + ' poin)') +
    bar('<b>Poin akhir semester</b>', '<b>' + s.poinAkhir + '</b>') + bar('<b>Predikat kedisiplinan</b>', '<b>' + s.predikat + '</b>') + '</tbody></table>' +
    '<div class="rapor-desk"><b>Deskripsi</b><p>' + esc(s.deskripsi) + '</p>' + (s.kategori.length ? '<small>Pelanggaran terbanyak: ' + s.kategori.map(function (k) { return esc(k.nama) + ' (' + k.n + '×)'; }).join(', ') + '</small>' : '') + '</div>' +
    (s.dariArsip ? '<p class="redup" style="font-size:10pt">Rincian catatan semester ini sudah diarsipkan; poin diambil dari ringkasan arsip.</p>' : '') +
    (tampil.length ? '<h3 class="rapor-sub">Catatan Selama Semester</h3><table class="tabel"><thead><tr><th>Tanggal</th><th>Catatan</th><th>Kategori</th><th>Poin</th></tr></thead><tbody>' +
      tampil.map(function (c) { return '<tr><td style="white-space:nowrap">' + fmtTgl(c.tanggal) + '</td><td>' + esc(c.aturan) + '</td><td>' + esc(c.kategori) + '</td><td>' + bertanda(c.poin) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (cat.length > tampil.length ? '<p class="redup" style="font-size:9.5pt">…dan ' + (cat.length - tampil.length) + ' catatan sebelumnya (lihat Kartu Rekam Jejak).</p>' : '') : '') +
    (s.surat.length ? '<h3 class="rapor-sub">Surat Panggilan & Tindak Lanjut</h3><table class="tabel"><thead><tr><th>Nomor / Tanggal</th><th>Tingkat</th><th>Kehadiran</th><th>Hasil</th></tr></thead><tbody>' +
      s.surat.map(function (x) { return '<tr><td>' + esc(x.nomor) + '<br><small>' + fmtTgl(x.tanggal) + '</small></td><td>' + esc(x.tingkat) + '</td><td>' + esc(x.hadir || 'Belum dicatat') + '</td><td>' + esc(x.status || '-') + (x.hasil ? '<br><small>' + esc(x.hasil) + '</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
    ttdRapor(d, ttd);
}
Cetak.rapor = function (d, daftar, ttd) {
  var self = this, isi = daftar.map(function (s, i) { return '<div class="rapor-hal' + (i ? ' hal-baru' : '') + '">' + self.kop() + raporHtml(d, s, ttd) + '</div>'; }).join('');
  this.buka(isi, daftar.length === 1 ? 'Rapor ' + daftar[0].nama + ' Smt ' + d.smt : 'Rapor Kelas ' + d.kelas + ' Smt ' + d.smt + ' ' + d.ta.replace('/', '-'));
};
Cetak.raporKelas = function (d, ttd) {
  var per = d.ringkas.predikat;
  this.buka(this.kop() + '<h1>Rekap Rapor Kedisiplinan Kelas ' + esc(d.kelas) + '</h1><div class="sub-cetak">' + esc(d.label) + ' · Wali kelas: ' + esc(d.wali.nama || '-') + '</div>' +
    '<table class="tabel"><thead><tr><th>No</th><th>NIS</th><th>Nama Siswa</th><th>Poin Awal</th><th>Kebaikan</th><th>Pelanggaran</th><th>Poin Akhir</th><th>Predikat</th></tr></thead><tbody>' +
    d.siswa.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.nis) + '</td><td>' + esc(s.nama) + '</td><td>' + s.poinAwal + '</td><td>' + s.nBaik + ' (' + bertanda(s.poinBaik) + ')</td><td>' + s.nPel + ' (' + s.poinPel + ')</td><td><b>' + s.poinAkhir + '</b></td><td>' + s.predikat + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<p style="font-size:10pt;margin-top:10px">Jumlah siswa ' + d.ringkas.jumlah + ' · rata-rata poin akhir ' + d.ringkas.rata + ' · Sangat Baik ' + per['Sangat Baik'] + ', Baik ' + per['Baik'] + ', Cukup ' + per['Cukup'] + ', Perlu Bimbingan ' + per['Perlu Bimbingan'] + '.</p>' +
    '<p style="font-size:9.5pt" class="redup">Predikat: Sangat Baik ≥ 90 poin · Baik ≥ batas wali kelas · Cukup ≥ batas BK · di bawahnya Perlu Bimbingan.</p>' + ttdRapor(d, ttd, true),
  'Rekap Rapor ' + d.kelas + ' Smt ' + d.smt);
};
