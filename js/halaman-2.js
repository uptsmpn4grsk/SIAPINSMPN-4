/* =====================================================================
 * halaman-2.js — Rekap & Siswa Teladan, Surat Panggilan, Unggah Berkas,
 * Pengaturan (Master Aturan, Pengguna, Kelas, Umum, Keamanan), dan Cetak.
 * ===================================================================== */
'use strict';

/* =========================== REKAP =========================== */
function rentangRekap(kunci) {
  var y = Number(String(Sesi.boot.branding.tahunAjaran || '').slice(0, 4)) || new Date().getFullYear(), now = new Date();
  var bln = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2);
  return {
    ta: { dari: y + '-07-01', sampai: (y + 1) + '-06-30', label: 'Tahun Ajaran ' + y + '/' + (y + 1) },
    ganjil: { dari: y + '-07-01', sampai: y + '-12-31', label: 'Semester Ganjil ' + y + '/' + (y + 1) },
    genap: { dari: (y + 1) + '-01-01', sampai: (y + 1) + '-06-30', label: 'Semester Genap ' + y + '/' + (y + 1) },
    bulan: { dari: bln + '-01', sampai: bln + '-31', label: BLN_P[now.getMonth()] + ' ' + now.getFullYear() },
    semua: { dari: '2000-01-01', sampai: '2100-12-31', label: 'Semua waktu (kelas 7–9)' }
  }[kunci || 'ta'];
}
function payloadRekap() { var st = HST.rekap || {}, r = rentangRekap(st.rentang); return { dari: r.dari, sampai: r.sampai, kelas: st.kelas || '', angkatan: st.angkatan || '' }; }
Router.daftar('rekap', {
  judul: 'Rekap', kerangka: Rangka.dashboard,
  muat: function () { return [['rekap.data', payloadRekap()]].concat(Sesi.boot && Sesi.boot.izin.konfirmasi ? [['laporan.list', {}]] : []); },
  render: function (ctx) {
    var st = ctx.hst(); st.mode = st.mode || 'siswa'; st.rentang = st.rentang || 'ta'; st.urut = st.urut || { kol: '', arah: 1 };
    var lap = Sesi.boot.izin.konfirmasi;
    return Promise.all([Q('rekap.data', payloadRekap()), lap ? Q('laporan.list', {}) : null]).then(function (hh) {
      if (ctx.basi()) return;
      var d = hh[0], L = hh[1];
      var r = rentangRekap(st.rentang), tab = function (m, l) { return '<button data-aksi="mode" data-m="' + m + '" class="' + (st.mode === m ? 'aktif' : '') + '">' + l + '</button>'; };
      var sel = function (id, aksi, opsi, nilai, lbl) { return '<div class="field"><label for="' + id + '" style="font-weight:500;font-size:13px;color:var(--teks-2)">' + lbl + '</label><select class="inp" id="' + id + '" data-change="' + aksi + '" style="height:46px">' + opsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === nilai ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; };
      var warnaKat = ['var(--primer)', 'var(--primer-3)', '#A9BEFF', '#C1121F', '#F59E0B', '#14B8A6', '#8B5CF6'];
      var iMin = d.grafikKelas.reduce(function (m, g, i, a) { return g.rata < a[m].rata ? i : m; }, 0);
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Rekap Kedisiplinan & Prestasi</h1>' + (L ? '<p><a href="#" data-aksi="keLaporan" style="font-weight:600;white-space:nowrap">' + ikon('summarize', 'k') + ' Laporan Bulanan Kepala Sekolah</a></p>' : '') + '</div><div class="tab-grup">' + tab('siswa', 'Per Siswa') + tab('kelas', 'Per Kelas') + tab('angkatan', 'Per Angkatan') + '</div></div>' +
        (d.arsipSampai && r.dari <= d.arsipSampai ? '<div class="info-bar">' + ikon('inventory_2', 'k') + '<span>Catatan sampai ' + fmtTgl(d.arsipSampai, true) + ' sudah diarsipkan, jadi tidak ikut dihitung di rekap ini. Poin siswa tetap utuh; rincian lama ada di spreadsheet arsip.</span></div>' : '') +
        '<section class="kartu" style="padding:20px 24px;margin-bottom:24px"><div class="baris r-filter">' +
        sel('rKelas', 'fKelas', [['', 'Semua Kelas']].concat(d.pilihan.kelas.map(function (k) { return [k, 'Kelas ' + k]; })), st.kelas || '', 'Kelas') +
        sel('rRentang', 'fRentang', [['ta', rentangRekap('ta').label], ['ganjil', rentangRekap('ganjil').label], ['genap', rentangRekap('genap').label], ['bulan', 'Bulan ini (' + rentangRekap('bulan').label + ')'], ['semua', 'Semua waktu']], st.rentang, 'Rentang Tanggal') +
        sel('rAngkatan', 'fAngkatan', [['', 'Semua Angkatan']].concat(d.pilihan.angkatan.map(function (a) { return [a, 'Angkatan ' + a]; })), st.angkatan || '', 'Angkatan') +
        '<button class="tbl lembut" data-aksi="reset" style="height:46px">' + ikon('refresh') + ' Reset Filter</button></div></section>' +
        '<div class="grid g-rekap"><section class="kartu"><div class="kartu-kepala"><div><h2>Rata-rata Poin per Kelas</h2></div><span class="redup">' + esc(r.label) + '</span></div>' +
        (d.grafikKelas.length ? grafikBatang({ data: d.grafikKelas.map(function (g) { return { label: g.kelas, nilai: g.rata }; }), tinggi: 250, nilaiAtas: d.grafikKelas.length <= 14, sorot: iMin, aria: 'Rata-rata poin per kelas' }) +
          (d.grafikKelas.length > 1 ? '<p class="catatan-grafik"><i></i>Rata-rata terendah: Kelas ' + esc(d.grafikKelas[iMin].kelas) + ' (' + esc(d.grafikKelas[iMin].rata) + ' poin)</p>' : '') : kosong('Belum ada data', '', 'insert_chart')) + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><div><h2>Kategori Pelanggaran</h2></div></div>' +
        (d.kasus ? '<div style="display:flex;align-items:center;gap:26px;flex-wrap:wrap;justify-content:center">' + donat({ segmen: d.kategori.map(function (k, i) { return { nilai: k.jumlah, warna: warnaKat[i % warnaKat.length] }; }), tengah: angka(d.kasus), bawah: 'Kasus', ukuran: 170, tebal: 26, besarTeks: 26 }) +
          '<div class="legenda" style="flex:1;min-width:180px;margin:0">' + d.kategori.slice(0, 7).map(function (k, i) { return '<div><span><span class="titik-st" style="background:' + warnaKat[i % warnaKat.length] + '"></span>' + esc(k.kategori) + '</span><b>' + k.persen + '%</b></div>'; }).join('') + '</div></div>'
          : kosong('Tidak ada pelanggaran', 'Belum ada pelanggaran terkonfirmasi pada rentang ini.', 'verified')) + '</section></div>' +
        '<section class="kartu jarak"><div class="kartu-kepala"><div><h2>' + ikon('military_tech') + 'Kandidat Siswa Teladan Kelas 9</h2><p>Urut poin tertinggi, lalu pelanggaran paling sedikit · Tahun Ajaran ' + esc(d.tahunAjaran) + '</p></div><div class="kanan">' + (d.teladan.length ? '<button class="tbl kecil garis" data-aksi="cetakTeladan">' + ikon('print', 'k') + ' Cetak</button>' : '') + '</div></div>' +
        (d.teladan.length ? '<div class="teladan">' + d.teladan.map(function (t, i) { var kls = ['emas', 'perak', 'perunggu'][i] || ''; return '<a class="t" href="#/siswa/' + encodeURIComponent(t.nis) + '" style="color:inherit"><span class="no ' + kls + '">' + (i < 3 ? ikon('workspace_premium', 'k') : i + 1) + '</span><div style="min-width:0"><b>' + (i + 1) + '. ' + esc(t.nama) + '</b><small>Kelas ' + esc(t.kelas) + ' • NIS ' + esc(t.nis) + '</small></div><div class="skor"><b>' + t.poin + ' Poin</b><br><small>' + (i === 0 ? 'Teladan Utama' : i === 1 ? 'Teladan II' : i === 2 ? 'Teladan III' : t.pelanggaran ? t.pelanggaran + ' poin pelanggaran' : 'Tanpa pelanggaran') + '</small></div></a>'; }).join('') + '</div>'
          : kosong('Belum ada siswa kelas 9', 'Kandidat teladan muncul dari siswa aktif kelas 9.', 'military_tech')) + '</section>' +
        '<section class="kartu jarak"><div class="kartu-kepala"><div><h2>' + (st.mode === 'siswa' ? 'Tabel Rekap Data Siswa' : st.mode === 'kelas' ? 'Tabel Rekap per Kelas' : 'Tabel Rekap per Angkatan') + '</h2></div><div class="kanan">' +
        (st.mode === 'siswa' ? '<div class="cari" style="width:260px"><input data-input="cariRekap" placeholder="Cari nama atau NIS…" value="' + esc(st.cari || '') + '" style="height:44px;border-radius:12px" aria-label="Cari di rekap">' + ikon('search', 'k') + '</div>' : '') +
        '<button class="tbl kecil hijau-garis" data-aksi="excel">' + ikon('grid_on', 'k') + ' Unduh Excel</button><button class="tbl kecil merah-garis" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button></div></div><div id="tabelRekap"></div></section>' +
        (L ? kartuLaporan(L, st) : '');
      function kolom() {
        if (st.mode === 'siswa') return [['nis', 'NIS'], ['nama', 'Nama Siswa'], ['kelas', 'Kelas'], ['prestasi', 'Poin Prestasi'], ['pelanggaran', 'Poin Pelanggaran'], ['poin', 'Poin Saat Ini'], ['label', 'Status']];
        return [['kunci', st.mode === 'kelas' ? 'Kelas' : 'Angkatan'], ['jumlah', 'Jumlah Siswa'], ['rata', 'Rata-rata Poin'], ['prestasi', 'Total Prestasi'], ['pelanggaran', 'Total Pelanggaran'], ['perhatian', 'Perlu Perhatian']];
      }
      function baris() {
        var rows = (st.mode === 'siswa' ? d.siswa : st.mode === 'kelas' ? d.kelas : d.angkatan).slice(), q = String(st.cari || '').toLowerCase();
        if (st.mode === 'siswa' && q) rows = rows.filter(function (x) { return (x.nama + ' ' + x.nis).toLowerCase().indexOf(q) > -1; });
        if (st.urut.kol) rows.sort(function (a, b) { var x = a[st.urut.kol], y = b[st.urut.kol]; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })) * st.urut.arah; });
        return rows;
      }
      function tabel() {
        var rows = baris(), k = kolom(), tampil = rows.slice(0, st.tampil || 150);
        $('#tabelRekap').innerHTML = rows.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' + k.map(function (c) { return '<th class="urut" data-aksi="urut" data-k="' + c[0] + '">' + c[1] + ' ' + ikon('swap_vert') + '</th>'; }).join('') + '</tr></thead><tbody>' +
          tampil.map(function (x) {
            return '<tr>' + k.map(function (c) {
              var v = x[c[0]];
              if (c[0] === 'nama') return '<td><a href="#/siswa/' + encodeURIComponent(x.nis) + '" style="color:inherit;font-weight:600">' + esc(v) + '</a></td>';
              if (c[0] === 'prestasi') return '<td class="angka-plus">+' + v + '</td>';
              if (c[0] === 'pelanggaran') return '<td' + (v >= 50 ? ' class="angka-min"' : '') + '>' + v + '</td>';
              if (c[0] === 'label') return '<td>' + statusTenang(v) + '</td>';
              if (c[0] === 'poin') return '<td>' + pilPoin(v, false) + '</td>';
              if (c[0] === 'rata') return '<td><b>' + v + '</b></td>';
              return '<td>' + esc(v) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>' + (rows.length > tampil.length ? '<div class="lebih"><button class="tbl lembut" data-aksi="lebihRekap">Tampilkan lebih banyak (' + (rows.length - tampil.length) + ' lagi)</button></div>' : '')
          : kosong('Tidak ada data', 'Ubah filter untuk melihat rekap.', 'table_view');
      }
      ctx.aksi('mode', function (el) { st.mode = el.getAttribute('data-m'); st.urut = { kol: '', arah: 1 }; $$('[data-aksi=mode]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); Router.tampilkan({ diam: true }); });
      ctx.aksi('fKelas', function (el) { st.kelas = el.value; Router.muatUlang(); });
      ctx.aksi('fAngkatan', function (el) { st.angkatan = el.value; Router.muatUlang(); });
      ctx.aksi('fRentang', function (el) { st.rentang = el.value; Router.muatUlang(); });
      ctx.aksi('reset', function () { st.kelas = ''; st.angkatan = ''; st.rentang = 'ta'; st.cari = ''; Router.muatUlang(); });
      ctx.aksi('cariRekap', function (el) { st.cari = el.value; st.tampil = 150; tabel(); });
      ctx.aksi('urut', function (el) { var k = el.getAttribute('data-k'); st.urut = { kol: k, arah: st.urut.kol === k ? -st.urut.arah : 1 }; tabel(); });
      ctx.aksi('lebihRekap', function () { st.tampil = (st.tampil || 150) + 300; tabel(); });
      ctx.aksi('excel', function () {
        var k = kolom(), rows = baris(), btn = $('[data-aksi=excel]'); btn.classList.add('sibuk');
        muatSkrip('js/vendor/xlsx.mini.min.js').then(function () {
          var aoa = [[namaSekolah() + ' — Rekap ' + (st.mode === 'siswa' ? 'per Siswa' : st.mode === 'kelas' ? 'per Kelas' : 'per Angkatan')], ['Periode: ' + r.label + (st.kelas ? ' · Kelas ' + st.kelas : '') + (st.angkatan ? ' · Angkatan ' + st.angkatan : '')], [], k.map(function (c) { return c[1]; })]
            .concat(rows.map(function (x) { return k.map(function (c) { return x[c[0]]; }); }));
          var ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new();
          ws['!cols'] = k.map(function (c) { return { wch: c[0] === 'nama' ? 32 : 16 }; });
          XLSX.utils.book_append_sheet(wb, ws, 'Rekap'); XLSX.writeFile(wb, 'Rekap SIAPIN ' + st.mode + ' ' + tglLokal() + '.xlsx');
        }).catch(galatKeToast).then(function () { btn.classList.remove('sibuk'); });
      });
      ctx.aksi('pdf', function () { Cetak.rekap(kolom(), baris(), st, r, d); });
      ctx.aksi('cetakTeladan', function () { Cetak.teladan(d); });
      if (L) aksiLaporan(ctx, L, st);
      ctx.nanti(tabel);
    });
  }
});

/* ---------- Laporan bulanan kepala sekolah (v1.2) ---------- */
function kartuLaporan(L, st) {
  var bln = st.bulanLap && L.pilihan.some(function (p) { return p.kunci === st.bulanLap; }) ? st.bulanLap : (L.pilihan.some(function (p) { return p.kunci === L.bulanLalu; }) ? L.bulanLalu : (L.pilihan[0] || {}).kunci);
  var status = !L.emailKepala ? '<span class="lencana l-kuning" style="height:auto;padding:6px 12px;white-space:normal">Email kepala sekolah belum diisi (Pengaturan → Pengaturan Umum)</span>'
    : !L.otomatis ? '<span class="lencana l-abu">Pengiriman otomatis dimatikan</span>'
    : !L.pemicu ? '<span class="lencana l-kuning" style="height:auto;padding:6px 12px;white-space:normal">Pengiriman otomatis belum aktif: jalankan setupAppEnvironment sekali di Apps Script</span>'
    : '<span class="lencana l-hijau" style="height:auto;padding:6px 12px;white-space:normal">Otomatis tiap tanggal 1 (±06.00) ke ' + esc(L.emailKepala) + '</span>';
  return '<section class="kartu jarak" id="kartuLaporan"><div class="kartu-kepala"><div><h2>' + ikon('summarize') + 'Laporan Bulanan Kepala Sekolah</h2><p>PDF ringkasan per kelas: pelanggaran, kebaikan, siswa perlu perhatian, surat panggilan & tindak lanjutnya.</p></div>' + status + '</div>' +
    (L.pilihan.length ? '<div class="baris isi-tombol lap-aksi"><div class="field"><label for="lapBulan">Bulan</label><select class="inp" id="lapBulan" data-change="lapBulan">' + L.pilihan.map(function (p) { return '<option value="' + p.kunci + '"' + (p.kunci === bln ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('') + '</select></div>' +
      '<button class="tbl garis" data-aksi="lapBuat" data-kirim="">' + ikon('picture_as_pdf') + ' Buat & Unduh PDF</button>' +
      (L.bolehKirim ? '<button class="tbl" data-aksi="lapBuat" data-kirim="1"' + (L.emailKepala ? '' : ' disabled title="Isi email kepala sekolah dulu"') + '>' + ikon('send') + ' Buat & Kirim ke Kepala Sekolah</button>' : '') + '</div>' : '') +
    (L.laporan.length ? '<div class="tabel-bungkus" style="margin-top:18px"><table class="tabel"><thead><tr><th>Bulan</th><th>Ringkasan</th><th>Dibuat</th><th>Dikirim</th><th class="kanan">Aksi</th></tr></thead><tbody>' + L.laporan.map(function (x) {
      var r = x.ringkas || {};
      return '<tr><td style="white-space:nowrap"><b>' + esc(x.label) + '</b></td><td><small>' + angka(r.siswa || 0) + ' siswa · ' + angka(r.nPel || 0) + ' pelanggaran · ' + angka(r.nBaik || 0) + ' kebaikan · ' + angka(r.surat || 0) + ' surat</small></td>' +
        '<td><small>' + esc(x.dibuat_at) + '<br><span class="redup">' + esc(x.dibuat_oleh) + '</span></small></td><td>' + (x.kirim_at ? '<small>' + esc(x.kirim_at) + '<br><span class="redup">' + esc(x.kirim_ke) + '</span></small>' : lencana('Belum dikirim', 'abu')) + '</td>' +
        '<td class="kanan" style="white-space:nowrap"><button class="ikon-tbl" title="Unduh PDF" aria-label="Unduh PDF" data-aksi="lapUnduh" data-id="' + x.id + '" style="color:var(--primer-teks)">' + ikon('download') + '</button>' +
        (L.bolehKirim && L.emailKepala ? '<button class="ikon-tbl" title="Kirim ke kepala sekolah" aria-label="Kirim ke kepala sekolah" data-aksi="lapKirim" data-id="' + x.id + '" data-l="' + esc(x.label) + '">' + ikon('send') + '</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="bantu" style="margin-top:14px">Belum ada laporan. Laporan bulan lalu dibuat otomatis tiap tanggal 1, atau buat sekarang dengan tombol di atas.</p>') + '</section>';
}
function bukaPdf(r) { var blob = base64KeBlob(r.data, r.mime), url = URL.createObjectURL(blob), w = window.open(url, '_blank'); if (!w) unduhBlob(blob, r.nama); setTimeout(function () { URL.revokeObjectURL(url); }, 60000); }
function aksiLaporan(ctx, L, st) {
  ctx.aksi('keLaporan', function (el, e) { if (e) e.preventDefault(); var k = $('#kartuLaporan'); if (k) k.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  ctx.aksi('lapBulan', function (el) { st.bulanLap = el.value; });
  ctx.aksi('lapBuat', function (el) {
    var kirim = !!el.getAttribute('data-kirim'), bulan = $('#lapBulan').value, label = $('#lapBulan').selectedOptions[0].textContent;
    var jalan = function () {
      el.classList.add('sibuk'); toast((kirim ? 'Membuat & mengirim' : 'Membuat') + ' laporan ' + label + '…', 'info');
      T('laporan.buat', { bulan: bulan, kirim: kirim }, { sesudah: [['laporan.list', {}]], batasMs: 120000 }).then(function (r) {
        if (r.terkirim) toast('Laporan ' + label + ' terkirim ke ' + r.terkirim + '.', 'sukses', 5000); else { bukaPdf(r); toast('Laporan ' + label + ' siap.', 'sukses'); }
        Router.tampilkan({ diam: true, tetapGulir: true });
      }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
    };
    if (!kirim) return jalan();
    Modal.konfirmasi('Kirim laporan ' + esc(label) + '?', 'Laporan PDF dibuat ulang dengan data terbaru lalu dikirim ke <b>' + esc(L.emailKepala) + '</b>.', { ya: 'Kirim' }).then(function (ya) { if (ya) jalan(); });
  });
  ctx.aksi('lapUnduh', function (el) { el.classList.add('sibuk'); API.panggil('laporan.unduh', { id: el.getAttribute('data-id') }, { batasMs: 90000 }).then(bukaPdf).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); }); });
  ctx.aksi('lapKirim', function (el) {
    var id = el.getAttribute('data-id');
    Modal.konfirmasi('Kirim ulang laporan ' + esc(el.getAttribute('data-l')) + '?', 'PDF yang tersimpan dikirim ke <b>' + esc(L.emailKepala) + '</b>.', { ya: 'Kirim' }).then(function (ya) {
      if (ya) { el.classList.add('sibuk'); T('laporan.kirim', { id: id }, { sesudah: [['laporan.list', {}]], batasMs: 90000 }).then(function (r) { toast('Terkirim ke ' + r.terkirim + '.', 'sukses'); Router.tampilkan({ diam: true, tetapGulir: true }); }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); }); }
    });
  });
}

/* =========================== SURAT PANGGILAN =========================== */
Router.daftar('surat', {
  judul: 'Surat Panggilan', segarDiam: true,
  muat: function () { return [['surat.list', {}]]; },
  render: function (ctx) {
    var st = ctx.hst(); st.tab = st.tab || 'rekomendasi'; st.form = st.form || {};
    var iz = Sesi.boot.izin;
    return Promise.all([Q('surat.list', {}), muatSkrip('js/vendor/qrcode.js').catch(function () { }), Aset.ttd()]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ttdUrl = h[2] || '', semua = d.draf.concat(d.terbit), pilih = semua.filter(function (x) { return x.id === st.pilih; })[0] || (st.tab !== 'diterbitkan' ? d.draf[0] : d.terbit[0]);
      if (pilih) st.pilih = pilih.id;
      var tab = function (t, l) { return '<button data-aksi="tab" data-t="' + t + '" class="' + (st.tab === t ? 'aktif' : '') + '">' + l + '</button>'; };
      var kiri = '';
      if (st.tab === 'rekomendasi') {
        /* v1.7: rekomendasi sebagai daftar (bukan kartu di dalam kartu) */
        kiri = '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('assignment_late') + 'Rekomendasi Panggilan</h2><span class="redup">' + d.rekomendasi.length + ' siswa</span></div>' +
          (d.rekomendasi.length ? '<div class="rek-daftar">' + d.rekomendasi.map(function (r) {
            var bk = r.tingkat === 'BK & Kesiswaan';
            return '<div class="rek-baris">' + avatar(r.nama, r.foto, 'kecil', r.poin) + '<div class="rek-nama"><a href="#/siswa/' + encodeURIComponent(r.nis) + '"><b>' + esc(r.nama) + '</b></a><small>Kelas ' + esc(r.kelas) + ' · <span class="tanda ' + (bk ? 't-merah' : 't-kuning') + '"><i></i>Panggil ' + esc(r.tingkat) + '</span></small></div>' +
              '<div class="rek-poin">' + poinTenang(r.poin) + '<small>poin</small></div>' +
              (iz.draf ? '<button class="tbl kecil garis" data-aksi="buatDraf" data-nis="' + esc(r.nis) + '" data-t="' + esc(r.tingkat) + '">' + (r.draf ? 'Lanjutkan draf' : 'Buat draf') + '</button>' : '<a class="tbl kecil garis" href="#/siswa/' + encodeURIComponent(r.nis) + '">Lihat</a>') + '</div>';
          }).join('') + '</div>' : kosong('Tidak ada rekomendasi', 'Semua siswa berada di atas batas poin, atau sudah dipanggil.', 'verified')) + '</section>' +
          '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('send') + 'Riwayat Surat Diterbitkan</h2><a href="#" data-aksi="tab" data-t="diterbitkan" style="font-weight:500;letter-spacing:.03em">Lihat Semua</a></div>' + tabelTerbit(d.terbit.slice(0, 5)) + '</section>';
      } else if (st.tab === 'draf') {
        kiri = '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('drafts') + 'Draf Surat</h2><span class="redup">' + d.draf.length + ' draf</span></div>' +
          (d.draf.length ? d.draf.map(function (x) { return '<div class="catatan-mini" style="box-shadow:none;background:' + (x.id === st.pilih ? 'var(--lembut)' : 'var(--lembut-2)') + ';cursor:pointer" data-aksi="pilih" data-id="' + x.id + '"><div style="display:flex;gap:12px;align-items:center">' + avatar(x.nama, '', '', x.poin) + '<div><b>' + esc(x.nama) + '</b><small>Kelas ' + esc(x.kelas) + ' · ' + x.poin + ' poin · Panggil ' + esc(x.tingkat) + '</small></div></div>' + (iz.draf ? '<button class="tbl mini merah-garis" data-aksi="batalDraf" data-id="' + x.id + '">Batalkan</button>' : '') + '</div>'; }).join('')
            : kosong('Belum ada draf', 'Buat draf dari tab Rekomendasi.', 'drafts')) + '</section>';
      } else {
        var daftarTerbit = st.fTL === 'belum' ? d.terbit.filter(function (x) { return !x.tl; }) : d.terbit;
        kiri = '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('send') + 'Surat Diterbitkan</h2><div class="chips">' +
          '<button class="chip' + (st.fTL !== 'belum' ? ' aktif' : '') + '" data-aksi="fTL" data-v="">Semua (' + d.terbit.length + ')</button>' +
          '<button class="chip' + (st.fTL === 'belum' ? ' aktif' : '') + '" data-aksi="fTL" data-v="belum">Belum ditindaklanjuti (' + (d.belumTL || 0) + ')</button></div></div>' +
          (daftarTerbit.length || st.fTL !== 'belum' ? tabelTerbit(daftarTerbit) : kosong('Semua surat sudah ditindaklanjuti', 'Hasil pertemuan dengan orang tua sudah tercatat.', 'task_alt')) + '</section>';
      }
      function tabelTerbit(rows) {
        if (!rows.length) return kosong('Belum ada surat terbit', '', 'mail');
        return '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Nomor & Tanggal</th><th>Nama Siswa</th><th>Tindak Lanjut</th><th class="kanan">Aksi</th></tr></thead><tbody>' + rows.map(function (x) {
          return '<tr' + (x.id === st.pilih ? ' class="baris-pilih"' : '') + '><td style="white-space:nowrap"><b style="font-weight:500">' + esc(x.nomor) + '</b><br><small class="redup">' + fmtTgl(String(x.terbit_at).slice(0, 10)) + '</small></td><td>' + esc(x.nama) + '<br><small class="redup">Kelas ' + esc(x.kelas) + '</small></td><td>' + lencanaTL(x.tl && x.tl.hadir) + '</td><td class="kanan" style="white-space:nowrap">' +
            (bolehTL ? '<button class="ikon-tbl" title="Isi tindak lanjut" aria-label="Isi tindak lanjut" data-aksi="tindak" data-id="' + x.id + '" style="color:var(--primer-teks)">' + ikon('fact_check') + '</button>' : '') + '<button class="ikon-tbl" title="Pratinjau" data-aksi="pilih" data-id="' + x.id + '">' + ikon('visibility') + '</button><button class="ikon-tbl" title="Unduh PDF" data-aksi="unduhPdf" data-id="' + x.id + '">' + ikon('picture_as_pdf') + '</button>' +
            (x.hp_ortu ? '<a class="ikon-tbl" title="Kirim WhatsApp ke orang tua" target="_blank" rel="noopener" href="' + waLink(x.hp_ortu, pesanWa(x, d.kop)) + '">' + ikon('chat') + '</a>' : '') +
            (iz.terbit ? '<button class="ikon-tbl" title="Hapus surat" aria-label="Hapus surat" data-aksi="hapusSurat" data-id="' + x.id + '" style="color:var(--merah)">' + ikon('delete') + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }
      var bolehTL = iz.draf || Sesi.me.peran === 'Wali Kelas';
      var kanan = '<section class="kartu" style="position:sticky;top:100px"><div class="kartu-kepala"><h2>' + ikon('description') + 'Pratinjau ' + (pilih && pilih.status === 'Diterbitkan' ? 'Surat' : 'Draf Surat') + ' (A4)</h2>' +
        (pilih ? (pilih.status === 'Diterbitkan' ? lencana('Diterbitkan', 'hijau') : pilih.hari_tanggal ? lencana('Siap Terbit', 'biru') : lencana('Lengkapi jadwal', 'kuning')) : '') + '</div>' +
        (pilih ? suratHtml(pilih, d.kop, { ubah: pilih.status === 'Draf' && iz.draf, form: st.form[pilih.id], ttdUrl: ttdUrl }) +
          '<div style="display:flex;gap:12px;margin-top:20px;flex-wrap:wrap">' +
          (pilih.status === 'Draf' && iz.terbit ? '<button class="tbl" style="flex:1" data-aksi="terbitkan">' + ikon('send') + ' Terbitkan</button>' : '') +
          (pilih.status === 'Draf' && iz.draf && !iz.terbit ? '<button class="tbl" style="flex:1" data-aksi="simpanDraf">' + ikon('check') + ' Simpan Draf</button>' : '') +
          (pilih.status === 'Diterbitkan' ? '<button class="tbl" style="flex:1" data-aksi="unduhPdf" data-id="' + pilih.id + '">' + ikon('picture_as_pdf') + ' Unduh PDF</button>' : '') +
          '<button class="tbl garis" data-aksi="cetakSurat">' + ikon('print') + ' Cetak</button>' +
          (pilih.status === 'Diterbitkan' && iz.terbit ? '<button class="tbl merah-garis" data-aksi="hapusSurat" data-id="' + pilih.id + '">' + ikon('delete') + ' Hapus Surat</button>' : '') + '</div>' +
          (pilih.status === 'Diterbitkan' ? ringkasTL(pilih, bolehTL) : '') +
          (pilih.status === 'Draf' && iz.draf && !iz.terbit ? '<p class="bantu" style="margin-top:10px">Surat diterbitkan oleh Kesiswaan atau Admin.</p>' : '') +
          (d.kop.templateKustom ? '<p class="bantu" style="margin-top:10px">PDF resmi memakai template Word yang diunggah; pratinjau ini mengikuti format bawaan.</p>' : '')
          : kosong('Belum ada surat dipilih', iz.draf ? 'Klik "Buat Draf" pada rekomendasi untuk menyiapkan surat.' : 'Pilih surat dari daftar untuk melihat pratinjau.', 'description')) + '</section>';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Surat Panggilan</h1></div><div class="tab-grup">' + tab('rekomendasi', 'Rekomendasi') + tab('draf', 'Draf' + (d.draf.length ? ' (' + d.draf.length + ')' : '')) + tab('diterbitkan', 'Diterbitkan') + '</div></div>' +
        '<div class="grid g-surat"><div>' + kiri + '</div>' + kanan + '</div>';
      function nilaiForm() { var f = {}; $$('[data-isi]', ctx.el).forEach(function (i) { f[i.getAttribute('data-isi')] = i.value; }); return f; }
      ctx.aksi('tab', function (el) { st.tab = el.getAttribute('data-t'); if (st.tab === 'diterbitkan') st.pilih = d.terbit[0] && d.terbit[0].id; Router.tampilkan({ diam: true }); });
      ctx.aksi('pilih', function (el, e) { if (e.target.closest('[data-aksi=batalDraf]')) return; st.pilih = el.getAttribute('data-id'); Router.tampilkan({ diam: true, tetapGulir: true }); });
      ctx.aksi('isiSurat', function (el) { if (!pilih) return; st.form[pilih.id] = nilaiForm(); if (el.type === 'date') { var t = $('[data-isi=hari_tanggal]', ctx.el); if (t && el.value) { var dt = new Date(el.value + 'T00:00:00'); t.value = HARI[dt.getDay()] + ', ' + fmtTgl(el.value, true); st.form[pilih.id].hari_tanggal = t.value; } } });
      ctx.aksi('buatDraf', function (el) {
        el.classList.add('sibuk');
        T('surat.draf', { nis: el.getAttribute('data-nis'), tingkat: el.getAttribute('data-t') }, { sesudah: [['surat.list', {}]] }).then(function (r) { st.pilih = r.id; st.tab = 'draf'; toast('Draf dibuat. Lengkapi hari/tanggal pertemuan.', 'sukses'); Router.tampilkan({ diam: true }); })
          .catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
      });
      ctx.aksi('simpanDraf', function (el) {
        el.classList.add('sibuk'); var f = nilaiForm(); f.id = pilih.id;
        T('surat.draf', f, { sesudah: [['surat.list', {}]] }).then(function () { delete st.form[pilih.id]; toast('Draf disimpan.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
      });
      ctx.aksi('batalDraf', function (el) {
        var id = el.getAttribute('data-id');
        Modal.konfirmasi('Batalkan draf?', 'Draf surat ini akan dibatalkan dan siswa kembali muncul di rekomendasi bila poinnya masih di bawah batas.', { ya: 'Batalkan draf', bahaya: true })
          .then(function (ya) { if (ya) T('surat.batal', { id: id }, { sesudah: [['surat.list', {}]] }).then(function () { if (st.pilih === id) st.pilih = null; toast('Draf dibatalkan.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
      });
      ctx.aksi('terbitkan', function (el) {
        var f = nilaiForm();
        if (!String(f.hari_tanggal || pilih.hari_tanggal || '').trim()) { toast('Isi hari/tanggal pertemuan terlebih dahulu.', 'galat'); var i = $('[data-isi=tgl_pilih]', ctx.el); if (i) i.focus(); return; }
        Modal.konfirmasi('Terbitkan surat?', 'Surat untuk <b>' + esc(pilih.nama) + '</b> akan diberi nomor resmi, dibuatkan PDF ber-QR, dan tidak dapat diubah lagi.', { ya: 'Terbitkan' }).then(function (ya) {
          if (!ya) return; el.classList.add('sibuk'); el.innerHTML = ikon('sync') + ' Menerbitkan…';
          f.id = pilih.id; f.asal = location.origin + location.pathname;
          T('surat.terbitkan', f, { sesudah: [['surat.list', {}], ['badge.cek', {}]], lengkap: true, batasMs: 90000 }).then(function (res) {
            var b = res.sesudah && res.sesudah[1]; if (b && b.ok) Shell.badge(b.data);
            delete st.form[pilih.id]; st.tab = 'diterbitkan'; st.pilih = res.data.id;
            toast('Surat terbit: ' + res.data.nomor, 'sukses', 5000); if (res.data.peringatan) toast(res.data.peringatan, 'peringatan', 8000);
            Router.tampilkan({ diam: true });
          }).catch(function (e) { el.classList.remove('sibuk'); el.innerHTML = ikon('send') + ' Terbitkan'; galatKeToast(e); });
        });
      });
      ctx.aksi('unduhPdf', function (el) { unduhSurat(el.getAttribute('data-id'), el); });
      ctx.aksi('hapusSurat', function (el) {
        var x = d.terbit.filter(function (y) { return y.id === el.getAttribute('data-id'); })[0]; if (!x) return;
        Modal.konfirmasi('Hapus surat ' + esc(x.nomor) + '?', 'Surat untuk <b>' + esc(x.nama) + '</b> (kelas ' + esc(x.kelas) + ') beserta PDF-nya dihapus permanen, dan kode QR-nya tidak berlaku lagi. Nomor urut ini tidak dipakai ulang. Gunakan untuk surat percobaan atau salah terbit.<br><br>Ketik <b>HAPUS</b> untuk melanjutkan:',
          { ya: 'Hapus permanen', bahaya: true, isiTambah: '<input class="inp" id="kHapusSurat" autocomplete="off" placeholder="HAPUS" style="margin-top:10px">', ambil: function (m) { var v = $('#kHapusSurat', m).value.trim(); if (v.toUpperCase() !== 'HAPUS') { toast('Ketik HAPUS untuk melanjutkan.', 'galat'); return null; } return v; } })
          .then(function (v) { if (v) T('surat.hapus', { id: x.id, konfirmasi: v }, { sesudah: [['surat.list', {}], ['badge.cek', {}]] }).then(function () { if (st.pilih === x.id) st.pilih = null; toast('Surat ' + x.nomor + ' dihapus.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
      });
      ctx.aksi('fTL', function (el) { st.fTL = el.getAttribute('data-v'); Router.tampilkan({ diam: true, tetapGulir: true }); });
      ctx.aksi('tindak', function (el) {
        var x = d.terbit.filter(function (y) { return y.id === el.getAttribute('data-id'); })[0]; if (!x) return;
        st.pilih = x.id; formTindak(x, function () { Router.tampilkan({ diam: true, tetapGulir: true }); });
      });
      ctx.aksi('cetakSurat', function () { var x = Object.assign({}, pilih, st.form[pilih.id] || {}); Cetak.surat(x, d.kop, ttdUrl); });
    });
  }
});
/* ---------- Tindak lanjut surat (v1.2) ---------- */
var TL_WARNA = { 'Hadir': 'hijau', 'Diwakilkan': 'biru', 'Tidak Hadir': 'merah', 'Dijadwalkan Ulang': 'kuning' };
function lencanaTL(hadir) { return hadir ? lencana(hadir, TL_WARNA[hadir] || 'abu') : lencana('Belum diisi', 'abu'); }
function ringkasTL(x, boleh) {
  var t = x.tl, baris = function (l, v) { return v ? '<div><small class="redup">' + l + '</small><div style="white-space:pre-line">' + esc(v) + '</div></div>' : ''; };
  return '<div class="tl-kotak"><div class="tl-kepala"><b>' + ikon('fact_check', 'k') + ' Tindak Lanjut Pertemuan</b>' + lencanaTL(t && t.hadir) + '</div>' +
    (t ? '<div class="tl-isi">' + baris('Tanggal pertemuan', fmtTgl(t.tanggal, true)) + baris('Yang hadir', t.wakil) + baris('Hasil pertemuan', t.hasil) + baris('Kesepakatan', t.kesepakatan) +
      baris('Status', t.status) + '<small class="redup">Dicatat ' + esc(t.oleh) + ' · ' + esc(t.at) + '</small></div>'
      : '<p class="bantu" style="margin:6px 0 0">Setelah bertemu orang tua/wali, catat kehadiran, hasil pertemuan, dan kesepakatannya di sini.</p>') +
    (boleh ? '<button class="tbl ' + (t ? 'garis' : '') + ' penuh" style="margin-top:12px" data-aksi="tindak" data-id="' + x.id + '">' + ikon(t ? 'edit' : 'fact_check') + (t ? ' Ubah Tindak Lanjut' : ' Isi Tindak Lanjut') + '</button>' : '') + '</div>';
}
function formTindak(x, selesai) {
  var t = x.tl || {}, pilihHadir = t.hadir || '';
  var opsi = ['Hadir', 'Diwakilkan', 'Tidak Hadir', 'Dijadwalkan Ulang'];
  var m = Modal.buka({ judul: 'Tindak Lanjut Surat Panggilan', lebar: true, tanpaFokus: true,
    isi: '<p class="bantu" style="margin:0 0 14px">' + esc(x.nama) + ' · Kelas ' + esc(x.kelas) + ' · ' + esc(x.nomor) + '</p>' +
      '<form class="form" id="fTindak"><div class="field"><label>Kehadiran orang tua/wali</label><div class="chips" id="tlHadir">' + opsi.map(function (o) { return '<button type="button" class="chip' + (o === pilihHadir ? ' aktif' : '') + '" data-v="' + o + '">' + o + '</button>'; }).join('') + '</div><span class="galat-field" id="gHadir"></span></div>' +
      '<div class="baris"><div class="field"><label for="tlTgl">Tanggal pertemuan</label><input class="inp" id="tlTgl" type="date" max="' + tglLokal() + '" value="' + esc(t.tanggal || tglLokal()) + '"></div>' +
      '<div class="field"><label for="tlWakil">Yang hadir</label><input class="inp" id="tlWakil" maxlength="120" placeholder="mis. Ibu kandung (Sri Wahyuni)" value="' + esc(t.wakil || '') + '"></div></div>' +
      '<div class="field"><label for="tlHasil">Hasil pertemuan</label><textarea class="inp" id="tlHasil" rows="3" maxlength="2000" placeholder="Ringkasan pembicaraan dengan orang tua/wali">' + esc(t.hasil || '') + '</textarea><span class="galat-field" id="gHasil"></span></div>' +
      '<div class="field"><label for="tlSepakat">Kesepakatan / rencana tindak lanjut</label><textarea class="inp" id="tlSepakat" rows="3" maxlength="2000" placeholder="mis. Siswa datang tepat waktu; wali kelas memantau 1 bulan">' + esc(t.kesepakatan || '') + '</textarea></div>' +
      '<div class="field"><label for="tlStatus">Status</label><select class="inp" id="tlStatus"><option value="">Otomatis (sesuai kehadiran)</option>' + ['Selesai', 'Perlu Pemantauan', 'Perlu Panggilan Lanjutan'].map(function (o) { return '<option' + (t.status === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div></form>',
    kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" data-simpan>' + ikon('check') + ' Simpan</button>' });
  $$('#tlHadir .chip', m).forEach(function (b) { b.onclick = function () { pilihHadir = b.getAttribute('data-v'); $$('#tlHadir .chip', m).forEach(function (c) { c.classList.toggle('aktif', c === b); }); $('#gHadir', m).textContent = ''; }; });
  $('[data-simpan]', m).onclick = function () {
    var btn = this, data = { id: x.id, hadir: pilihHadir, tanggal: $('#tlTgl', m).value, wakil: $('#tlWakil', m).value, hasil: $('#tlHasil', m).value, kesepakatan: $('#tlSepakat', m).value, status: $('#tlStatus', m).value };
    if (!data.hadir) { $('#gHadir', m).textContent = 'Pilih kehadiran.'; return; }
    if ((data.hadir === 'Hadir' || data.hadir === 'Diwakilkan') && !data.hasil.trim()) { $('#gHasil', m).textContent = 'Tulis hasil pertemuan.'; $('#tlHasil', m).focus(); return; }
    btn.classList.add('sibuk');
    T('surat.tindak', data, { sesudah: [['surat.list', {}]] }).then(function () { Modal.tutup(); toast('Tindak lanjut tersimpan.', 'sukses'); if (selesai) selesai(); })
      .catch(function (e) { btn.classList.remove('sibuk'); galatKeToast(e); });
  };
}
function pesanWa(x, kop) {
  return 'Assalamualaikum Bapak/Ibu orang tua/wali dari ' + x.nama + ' (kelas ' + x.kelas + ').\n\nBersama ini kami sampaikan Surat Panggilan nomor ' + x.nomor + ' dari ' + kop.namaSekolah + '. Mohon kehadiran Bapak/Ibu pada:\n• Hari/Tanggal: ' + x.hari_tanggal + '\n• Pukul: ' + x.pukul + '\n• Tempat: ' + x.tempat + '\n• Keperluan: ' + x.keperluan + '\n\nTerima kasih.';
}
function unduhSurat(id, el) {
  if (el) el.classList.add('sibuk'); toast('Menyiapkan PDF…', 'info');
  API.panggil('surat.unduh', { id: id, asal: location.origin + location.pathname }, { batasMs: 90000 }).then(function (r) {
    var blob = base64KeBlob(r.data, r.mime), url = URL.createObjectURL(blob), w = window.open(url, '_blank');
    if (!w) unduhBlob(blob, r.nama); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }).catch(galatKeToast).then(function () { if (el) el.classList.remove('sibuk'); });
}
function qrSvg(teks) {
  if (!window.qrcode) return '';
  try { var q = qrcode(0, 'M'); q.addData(teks); q.make(); return q.createSvgTag({ cellSize: 3, margin: 1, scalable: true }); } catch (e) { return ''; }
}
/* v1.5: daftar pelanggaran (No, Tanggal, Pelanggaran, Poin) — sama dengan PDF */
function rincianPel(p) {
  if (!p) return '<p class="rincian-ket">Rincian pelanggaran tercantum pada PDF surat.</p>';
  if (!p.n) return '<p class="rincian-ket">Tidak ada catatan pelanggaran.</p>';
  return '<table class="rincian-pel"><thead><tr><th>No</th><th>Tanggal</th><th>Pelanggaran</th><th>Poin</th></tr></thead><tbody>' +
    p.daftar.map(function (d, i) { return '<tr><td>' + (i + 1) + '</td><td>' + fmtTgl(d[0], true) + '</td><td>' + esc(d[1]) + '</td><td>' + d[2] + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<p class="rincian-ket">' + (p.n > p.daftar.length ? 'Ditampilkan ' + p.daftar.length + ' pelanggaran terakhir dari ' + p.n + ' pelanggaran. ' : '') + 'Jumlah poin pelanggaran: ' + p.poin + ' poin.</p>';
}
function suratHtml(x, kop, o) {
  o = o || {}; var f = Object.assign({}, x, o.form || {});
  var isian = function (k, ph) { return o.ubah ? '<input class="isi-surat" data-isi="' + k + '" data-input="isiSurat" value="' + esc(f[k] || '') + '" placeholder="' + esc(ph) + '">' : esc(f[k] || '-'); };
  var url = (kop.frontendUrl || (location.origin + location.pathname)).replace(/[#?].*$/, '');
  var qr = x.status === 'Diterbitkan' && x.kode ? qrSvg(url + '#/verifikasi?i=' + encodeURIComponent(x.id) + '&k=' + x.kode) : '';
  var tgl = x.terbit_at ? fmtTgl(String(x.terbit_at).slice(0, 10), true) : fmtTgl(tglLokal(), true);
  return '<div class="kertas">' + (x.status !== 'Diterbitkan' ? '<div class="watermark">DRAF</div>' : '') +
    '<div class="kop">' + Aset.img('logo', 'alt=""') + '<div><small>' + esc(kop.kop1) + '</small><small>' + esc(kop.kop2) + '</small><b>' + esc(String(kop.namaSekolah).toUpperCase()) + '</b><small style="letter-spacing:.02em">' + esc(kop.alamat || '') + '</small></div></div>' +
    '<div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap"><div>Nomor: <b>' + esc(x.nomor || '…/…/…/' + new Date().getFullYear()) + '</b><br>Hal: <b>Panggilan Orang Tua / Wali Siswa</b></div><div>' + esc(kop.kota) + ', ' + tgl + '</div></div>' +
    '<p style="margin-top:14px">Yth. Bapak/Ibu Orang Tua/Wali dari:</p><div class="data"><table><tr><td>Nama</td><td>: <b>' + esc(x.nama) + '</b></td></tr><tr><td>NIS</td><td>: ' + esc(x.nis) + '</td></tr><tr><td>Kelas</td><td>: ' + esc(x.kelas) + '</td></tr><tr><td>Poin saat ini</td><td>: <b style="color:#BA1A1A">' + esc(x.poin) + ' Poin</b></td></tr></table></div>' +
    '<p>Dengan hormat, berdasarkan catatan kedisiplinan sekolah, putra/putri Bapak/Ibu tercatat melakukan pelanggaran tata tertib sebagai berikut:</p>' + rincianPel(x.pel) +
    '<p>Sehubungan dengan hal tersebut, kami mengharap kehadiran Bapak/Ibu pada:</p>' +
    '<div class="jadwal"><table><tr><td>Hari/Tanggal</td><td>: ' + (o.ubah ? '<input type="date" class="isi-surat" style="min-width:150px" data-isi="tgl_pilih" data-input="isiSurat" aria-label="Pilih tanggal"> ' : '') + isian('hari_tanggal', 'Senin, 20 Oktober 2026') + '</td></tr><tr><td>Pukul</td><td>: ' + isian('pukul', kop.pukul) + '</td></tr><tr><td>Tempat</td><td>: ' + isian('tempat', kop.tempat) + '</td></tr><tr><td>Keperluan</td><td>: ' + isian('keperluan', 'Pembinaan kedisiplinan siswa') + '</td></tr></table></div>' +
    '<p>Demikian surat panggilan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>' +
    '<div class="ttd"><div class="qr">' + (qr || '<span style="width:72px;height:72px;border:1px dashed #bbb;border-radius:8px;display:grid;place-items:center;color:#999;font-size:10px;text-align:center">QR saat<br>terbit</span>') + '<div><b>Verifikasi Digital</b><br>SIAPIN</div></div><div style="text-align:center">Kepala Sekolah,' + (o.ttdUrl ? '<img class="ttd-img" src="' + esc(o.ttdUrl) + '" alt="Tanda tangan kepala sekolah">' : '<br><br><br>') + '<b style="text-decoration:underline">' + esc(kop.kepala || '……………………………') + '</b><br>NIP. ' + esc(kop.nip || '-') + '</div></div></div>';
}

/* =========================== UNGGAH BERKAS =========================== */
var TEMPLATE_EXCEL = {
  siswa: [['NIS', 'NISN', 'Nama Siswa', 'JK', 'Kelas', 'Angkatan', 'Nama Orang Tua', 'No HP Ortu', 'Status'], ['2024001', '0094827101', 'Ahmad Fauzan Pratama', 'L', '7A', '2024', 'Bapak Fauzi', '081234567890', 'Aktif']],
  aturan: [['Kode', 'Jenis', 'Kategori', 'Butir', 'Poin', 'Keterangan'], ['P-001', 'Pelanggaran', 'Kedisiplinan', 'Terlambat masuk sekolah', 5, ''], ['K-001', 'Kebaikan', 'Prestasi', 'Juara lomba tingkat kabupaten', 25, '']],
  pengguna: [['Email', 'Nama', 'Peran', 'Kelas', 'NIP', 'HP'], ['guru@sekolah.sch.id', 'Ibu Siti Aminah, S.Pd', 'Wali Kelas', '7A', '', '']]
};
Router.daftar('unggah', {
  judul: 'Unggah Berkas', segarDiam: false,
  render: function (ctx) {
    var st = ctx.hst(), adm = Sesi.boot.izin.admin;
    var kartu = function (id, ik, judul, fmt, accept, banyak, catatan) {
      return '<section class="kartu unggah-kartu"><div class="kepala-u"><span class="ikon-kotak">' + ikon(ik) + '</span><div><h3>' + judul + '</h3><small>Maksimal 10 MB per berkas</small></div><span class="lencana l-biru format">' + fmt + '</span></div>' +
        '<label class="dropzone" data-dz="' + id + '"><span class="bulat" style="background:transparent">' + ikon('cloud_upload', 'b') + '</span><b>Seret & lepas berkas di sini</b><small>atau klik untuk memilih berkas (' + fmt + ')</small><input type="file" accept="' + accept + '"' + (banyak ? ' multiple' : '') + ' data-change="pilih_' + id + '" aria-label="' + judul + '"></label>' + (catatan || '') + '</section>';
    };
    ctx.el.innerHTML = '<div class="kepala"><div><h1>Unggah Berkas</h1></div><span class="redup">Maksimal 10 MB per berkas</span></div>' +
      '<div class="unggah-grid">' +
      kartu('aturan', 'table_view', 'Panduan Poin', '.xlsx', '.xlsx,.xls,.csv', false, '<button class="tautan-kecil" data-aksi="templat" data-j="aturan">' + ikon('download', 'k') + ' Unduh contoh format</button>') +
      kartu('siswa', 'groups', 'Data Siswa', '.xlsx', '.xlsx,.xls,.csv', false, '<button class="tautan-kecil" data-aksi="templat" data-j="siswa">' + ikon('download', 'k') + ' Unduh contoh format</button>') +
      kartu('template', 'description', 'Template Surat', '.docx', '.docx', false, '<button class="tautan-kecil" data-aksi="penanda">' + ikon('info', 'k') + ' Daftar penanda {{…}} yang dikenali</button>') +
      kartu('foto', 'photo_library', 'Foto Siswa', '.jpg, .png', 'image/*', true, '<p class="bantu" style="margin-top:12px">Beri nama berkas sesuai NIS, mis. <b>2024001.jpg</b>. Boleh pilih banyak sekaligus.</p>') +
      '<section class="kartu unggah-kartu lebar"><div class="kepala-u"><span class="ikon-kotak">' + ikon('image') + '</span><div><h3>Logo & Aset Sekolah</h3><small>Gambar yang sedang dipakai tampil di bawah. Klik atau seret gambar baru untuk mengganti.</small></div><span class="lencana l-biru format">.png, .jpg</span></div>' +
      '<div class="aset-grid">' + kotakAset('logo', 'Logo sekolah', 'Menu kiri, halaman masuk, dashboard, kop surat', 'shield') + kotakAset('gedung', 'Gambar gedung sekolah', 'Dashboard & halaman masuk', 'school') +
      kotakAset('ttd', 'Tanda tangan / QR kepala sekolah', 'Surat Panggilan (PDF & cetak). Tidak dibagikan publik', 'edit') + '</div></section>' +
      (adm ? kartu('pengguna', 'manage_accounts', 'Data Pengguna', '.xlsx', '.xlsx,.xls,.csv', false, '<button class="tautan-kecil" data-aksi="templat" data-j="pengguna">' + ikon('download', 'k') + ' Unduh contoh format</button>') : '') +
      '</div><div id="hasilUnggah"></div>' +
      (adm ? '<section class="kartu jarak"><div class="kartu-kepala"><div><h2>' + ikon('sync') + 'Impor dari Spreadsheet Aplikasi Lama</h2><p>Data lama hanya DIBACA, tidak diubah. Lembar siswa, panduan poin, dan pengguna dikenali otomatis dari judul kolom. Aman diulang (tidak membuat data ganda).</p></div></div>' +
        '<div class="baris isi-tombol"><div class="field"><label for="srcLama">URL atau ID Google Sheets lama</label><input class="inp" id="srcLama" placeholder="https://docs.google.com/spreadsheets/d/…" value="' + esc(st.sumber || '') + '"></div><button class="tbl" data-aksi="pindaiLama" style="height:52px">' + ikon('search') + ' Pindai</button></div><div id="hasilLama"></div></section>' : '');
    function pasangSeret() {
      $$('.dropzone', ctx.el).forEach(function (dz) {
        var inp = $('input', dz);
        ['dragenter', 'dragover'].forEach(function (e) { dz.addEventListener(e, function (ev) { ev.preventDefault(); dz.classList.add('seret'); }); });
        ['dragleave', 'drop'].forEach(function (e) { dz.addEventListener(e, function () { dz.classList.remove('seret'); }); });
        dz.addEventListener('drop', function (ev) { ev.preventDefault(); var fn = ctx.handler[inp.getAttribute('data-change')]; if (fn) fn({ files: ev.dataTransfer.files, value: '' }); });
      });
    }
    /* ---- Excel → baris JSON (deteksi baris judul otomatis, semua lembar) ---- */
    function bacaExcel(file, jenis) {
      return muatSkrip('js/vendor/xlsx.mini.min.js').then(function () { return file.arrayBuffer(); }).then(function (buf) {
        var wb = XLSX.read(buf, { type: 'array', cellDates: true }), rows = [];
        var kunci = { siswa: ['nis', 'nama', 'namasiswa', 'kelas', 'nisn'], aturan: ['poin', 'butir', 'jenis', 'kode', 'skor', 'namaaturan', 'uraian'], pengguna: ['email', 'peran', 'role', 'nama'] }[jenis];
        wb.SheetNames.forEach(function (nm) {
          var ws = wb.Sheets[nm]; if (ws['!ref']) { var rg = XLSX.utils.decode_range(ws['!ref']); if (rg.e.c > 40) { rg.e.c = 40; ws['!ref'] = XLSX.utils.encode_range(rg); } }   // abaikan kolom kosong berformat (ribuan kolom)
          var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
          if (jenis === 'siswa') { var blok = bacaDaftarRombel(aoa, nm); if (blok.length) { Array.prototype.push.apply(rows, blok); return; } }
          var hi = -1; for (var i = 0; i < Math.min(12, aoa.length); i++) { var cocok = aoa[i].filter(function (c) { return kunci.indexOf(String(c).toLowerCase().replace(/[^a-z0-9]/g, '')) > -1; }).length; if (cocok >= 2) { hi = i; break; } }
          if (hi < 0) return;
          var head = aoa[hi].map(function (h) { return String(h).trim(); }), adaJenis = head.some(function (h) { return /^jenis$|^tipe$/i.test(h); });
          var jenisLembar = /langgar/i.test(nm) ? 'Pelanggaran' : /baik|prestasi|positif/i.test(nm) ? 'Kebaikan' : '';
          aoa.slice(hi + 1).forEach(function (r, j) {
            if (!r.join('').trim()) return; var o = { __baris: hi + j + 2, __lembar: nm };
            head.forEach(function (h, k) { if (h) o[h] = r[k]; });
            if (jenis === 'aturan' && !adaJenis && jenisLembar) o.Jenis = jenisLembar;
            rows.push(o);
          });
        });
        if (!rows.length) throw new Error('Judul kolom tidak dikenali. Gunakan contoh format (unduh contoh format).');
        return rows;
      });
    }
    /* Format "DAFTAR NAMA SISWA" per rombel (tiap blok: KELAS : 7 ( TUJUH ) … A, judul 2 baris NOMOR/URT·INDK·NISN, NAMA SISWA, L/P) */
    function bacaDaftarRombel(aoa, nm) {
      var hasil = [], kelas = '', kol = null, norm = function (v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      var tingkat = function (v) { var s = String(v || '').toUpperCase(), m = s.match(/\b([789])\b/) || s.match(/\b(VIII|VII|IX)\b/); return m ? ({ VII: '7', VIII: '8', IX: '9' }[m[1]] || m[1]) : ''; };
      for (var i = 0; i < aoa.length; i++) {
        var r = aoa[i], n = r.map(norm), ik = n.indexOf('KELAS');
        if (n.some(function (x) { return x.indexOf('JUMLAH') === 0; })) { kol = null; continue; }        // akhir daftar kelas (baris di bawahnya: rekap L/P, mutasi keluar)
        if (ik > -1 && n.indexOf('NAMASISWA') === -1) {                                                    // baris identitas blok: KELAS : 7 ( TUJUH ) … A
          var t = '', huruf = '';
          for (var j = ik + 1; j < r.length; j++) { var v = String(r[j] || '').trim(); if (!v) continue; if (!t) { t = tingkat(v); continue; } if (/^[A-Za-z]{1,2}$/.test(v)) { huruf = v.toUpperCase(); break; } }
          if (t) { kelas = t + huruf; kol = null; }
          continue;
        }
        if (n.indexOf('NAMASISWA') > -1 && aoa[i + 1]) {                                                    // judul 2 baris
          var n2 = aoa[i + 1].map(norm), cari = function (daftar) { for (var x = 0; x < n2.length; x++) if (daftar.indexOf(n2[x]) > -1) return x; for (var y = 0; y < n.length; y++) if (daftar.indexOf(n[y]) > -1) return y; return -1; };
          kol = { urt: cari(['URT', 'NO', 'NOMOR', 'NOURUT']), nis: cari(['INDK', 'INDUK', 'NOINDUK', 'NIS', 'NIPD']), nisn: cari(['NISN']), nama: n.indexOf('NAMASISWA'), jk: cari(['LP', 'JK', 'JENISKELAMIN']) };
          i++; continue;
        }
        if (!kol || !kelas || kol.nis < 0) continue;
        var nama = String(r[kol.nama] || '').trim(), nis = String(r[kol.nis] || '').trim();
        if (!nama || !nis || (kol.urt > -1 && !/^\d+\.?$/.test(String(r[kol.urt] || '').trim()))) continue;
        hasil.push({ __baris: i + 1, __lembar: nm, NIS: nis, NISN: kol.nisn > -1 ? String(r[kol.nisn] || '').trim() : '', Nama: nama, Kelas: kelas, JK: kol.jk > -1 ? r[kol.jk] : '' });
      }
      return hasil;
    }
    function pratinjau(jenis, file) {
      var el = $('#hasilUnggah'); el.innerHTML = '<section class="kartu jarak"><div class="rangka judul"></div><div class="rangka kotak"></div></section>';
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      bacaExcel(file, jenis).then(function (rows) {
        st.impor = { jenis: jenis, rows: rows, nama: file.name, timpa: st.impor && st.impor.jenis === jenis ? st.impor.timpa : false };
        return API.panggil('impor.pindai', { jenis: jenis, rows: rows, timpa: st.impor.timpa });
      }).then(function (v) { st.hasil = v; gambarPratinjau(); }).catch(function (e) { el.innerHTML = '<section class="kartu jarak">' + kosong('Berkas tidak dapat dibaca', e.message, 'error') + '</section>'; });
    }
    function gambarPratinjau() {
      var v = st.hasil, i = st.impor, rk = v.ringkas, judulKolom = { siswa: ['NIS', 'NISN', 'Nama Siswa', 'Kelas'], aturan: ['Kode', 'Jenis', 'Nama Aturan', 'Poin'], pengguna: ['Email', 'Nama', 'Peran', 'Kelas'] }[i.jenis];
      var nilai = function (dt) { return i.jenis === 'siswa' ? [dt.id, dt.nisn, dt.nama, dt.kelas] : i.jenis === 'aturan' ? [dt.id || '(otomatis)', dt.jenis, dt.nama, bertanda(dt.poin)] : [dt.id, dt.nama, dt.peran, dt.kelas]; };
      var tampil = st.semuaBaris ? v.baris : v.baris.slice(0, 200);
      $('#hasilUnggah').innerHTML = '<section class="kartu jarak"><div class="kartu-kepala"><div><h2>Pratinjau Impor Excel</h2><p>Hasil validasi otomatis dari berkas <b>' + esc(i.nama) + '</b></p></div><div class="kanan"><span class="lencana l-biru">' + rk.valid + ' Baris Valid</span>' + (rk.bermasalah ? '<span class="lencana l-merah">' + rk.bermasalah + ' Baris Bermasalah</span>' : '') +
        '<button class="tbl" data-aksi="jalankanImpor"' + (rk.valid ? '' : ' disabled') + '>' + ikon('check_circle') + ' Impor Data Valid</button></div></div>' +
        '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin-bottom:14px"><label class="centang"><input type="checkbox" data-change="timpa"' + (i.timpa ? ' checked' : '') + '> Perbarui data yang sudah ada' + (i.jenis === 'siswa' ? ' (nama, kelas, orang tua…)' : '') + '</label>' +
        '<span class="redup">Akan ditambah: <b>' + rk.ditambah + '</b> · diperbarui: <b>' + rk.diperbarui + '</b> · dilewati: <b>' + rk.dilewati + '</b>' + (rk.kelasBaru && rk.kelasBaru.length ? ' · kelas baru: <b>' + esc(rk.kelasBaru.join(', ')) + '</b>' : '') + '</span></div>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Baris</th>' + judulKolom.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '<th>Status Validasi</th><th>Keterangan</th></tr></thead><tbody>' +
        tampil.map(function (b) { return '<tr class="' + (b.status !== 'Valid' ? 'bermasalah' : '') + '"><td>' + b.no + '</td>' + nilai(b.data).map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '<td>' + lencanaStatus(b.status) + '</td><td>' + esc(b.alasan || b.aksi || '-') + (b.peringatan ? '<br><small style="color:var(--kuning)">' + esc(b.peringatan) + '</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (v.baris.length > tampil.length ? '<div class="lebih"><button class="tbl lembut" data-aksi="semuaBaris">Tampilkan semua ' + v.baris.length + ' baris</button></div>' : '') + '</section>';
    }
    function unggahFoto(files) {
      files = Array.prototype.slice.call(files || []); if (!files.length) return;
      var el = $('#hasilUnggah'), hasil = [], i = 0;
      el.innerHTML = '<section class="kartu jarak"><div class="kartu-kepala"><h2>Unggah Foto Siswa</h2><span class="redup" id="progFoto">0 / ' + files.length + '</span></div><div class="progres"><i id="barFoto" style="width:0"></i></div><div id="logFoto" style="margin-top:14px"></div></section>';
      function lanjut() {
        if (i >= files.length) { toast('Unggah foto selesai.', 'sukses'); Data.tandaiBasi(); return; }
        var paket = files.slice(i, i + 4); i += paket.length;
        Promise.all(paket.map(function (f) { var nis = (f.name.match(/\d{3,20}/) || [''])[0]; return kecilkanGambar(f, 600, .85).then(function (g) { return { nis: nis, mime: g.mime, data: g.data, nama: f.name }; }); }))
          .then(function (b) { return T('berkas.unggah', { jenis: 'foto', berkas: b.filter(function (x) { return x.nis; }) }).then(function (r) { b.filter(function (x) { return !x.nis; }).forEach(function (x) { r.gagal.push({ nis: x.nama, alasan: 'Nama berkas tidak memuat NIS' }); }); return r; }); })
          .then(function (r) {
            r.berhasil.forEach(function (n) { hasil.push('<div class="pesan-salah" style="color:var(--hijau)">' + ikon('check_circle', 'k') + 'NIS ' + esc(n) + ' berhasil</div>'); });
            r.gagal.forEach(function (g) { hasil.push('<div class="pesan-salah">' + ikon('error', 'k') + esc(g.nis) + ': ' + esc(g.alasan) + '</div>'); });
          }).catch(function (e) { hasil.push('<div class="pesan-salah">' + ikon('error', 'k') + esc(e.message) + '</div>'); })
          .then(function () { var p = $('#progFoto'); if (!p) return; p.textContent = i + ' / ' + files.length; $('#barFoto').style.width = Math.round(i / files.length * 100) + '%'; $('#logFoto').innerHTML = hasil.join(''); lanjut(); });
      }
      lanjut();
    }
    var NAMA_ASET = { logo: 'Logo', gedung: 'Gambar gedung', ttd: 'Tanda tangan' };
    function kotakAset(jenis, judul, dipakai, ik) {
      var br = Sesi.boot.branding, ada = jenis === 'logo' ? br.logoId : jenis === 'gedung' ? br.gedungId : br.ttd;
      var tanpa = jenis === 'gedung' && ada === '-', sendiri = !!ada && !tanpa, tampil = jenis === 'ttd' ? sendiri : !tanpa;
      var isi = jenis === 'ttd' ? (ada ? '<span class="rangka" style="width:100%;height:100%"></span>' : '<span class="bulat" style="background:transparent">' + ikon(ik, 'b') + '</span><small>Belum ada</small>')
        : tanpa ? '<span class="bulat" style="background:transparent">' + ikon('image', 'b') + '</span><small>Tidak ditampilkan</small>' : Aset.img(jenis, 'alt="' + judul + '"');
      return '<div class="aset"><label class="dropzone aset-pratinjau ' + jenis + '" id="pv_' + jenis + '">' + isi + '<input type="file" accept="' + (jenis === 'gedung' ? 'image/*' : 'image/png,image/jpeg,image/webp') + '" data-change="pilih_' + jenis + '" aria-label="' + judul + '"></label>' +
        '<b>' + judul + '</b><small>' + dipakai + (jenis !== 'ttd' && !ada ? ' · <i>memakai gambar bawaan</i>' : tanpa ? ' · <i>tidak ditampilkan</i>' : '') + '</small>' +
        '<div class="aset-aksi"><label class="tbl mini lembut" style="position:relative">' + ikon('upload_file', 'k') + (tampil ? ' Ganti' : ' Unggah') + '<input type="file" accept="image/*" data-change="pilih_' + jenis + '" style="position:absolute;inset:0;opacity:0;cursor:pointer" aria-label="Pilih ' + judul + '"></label>' +
        (jenis === 'gedung' && !tanpa && Sesi.boot.izin.admin ? '<button class="tbl mini garis" data-aksi="aturGedung">' + ikon('tune', 'k') + ' Atur</button>' : '') +
        (sendiri || (jenis === 'gedung' && !tanpa) ? '<button class="tbl mini merah-garis" data-aksi="hapusAset" data-j="' + jenis + '">' + ikon('delete', 'k') + ' Hapus</button>' : '') +
        (tanpa ? '<button class="tbl mini garis" data-aksi="gedungBawaan">Pakai gambar bawaan</button>' : '') + '</div></div>';
    }
    function unggahAset(jenis, f) {
      if (!f) return; if (f.size > 10 * 1048576) return toast('Ukuran melebihi 10 MB.', 'galat');
      var siap = jenis === 'gedung' ? kecilkanGambar(f, 1920, .86) : (f.type === 'image/png' && f.size < 700 * 1024 ? bacaBerkas(f).then(function (d) { return { data: d, mime: 'image/png' }; }) : kecilkanGambar(f, jenis === 'logo' ? 512 : 700, .9, true));
      toast('Mengunggah ' + NAMA_ASET[jenis].toLowerCase() + '…', 'info');
      Aset._ttd = null; siap.then(function (g) { return T('berkas.unggah', { jenis: jenis, mime: g.mime, data: g.data, nama: f.name }, { sesudah: [['auth.boot', {}]], lengkap: true }); })
        .then(function (res) { var b = res.sesudah && res.sesudah[0]; if (b && b.ok) Sesi.terapkanBoot(b.data); try { localStorage.removeItem('siapin_cfg'); } catch (e) { } toast(NAMA_ASET[jenis] + ' diperbarui. ' + (jenis === 'ttd' ? 'Dipakai di surat berikutnya.' : 'Lihat di menu kiri, dashboard, dan halaman masuk.'), 'sukses', 5000); Router.tampilkan({ diam: true, tetapGulir: true }); })
        .catch(galatKeToast);
    }
    ctx.aksi('pilih_ttd', function (el) { unggahAset('ttd', el.files[0]); el.value = ''; });
    function terapkanAset(res, pesan) { var b = res.sesudah && res.sesudah[0]; if (b && b.ok) Sesi.terapkanBoot(b.data); try { localStorage.removeItem('siapin_cfg'); } catch (e) { } toast(pesan, 'sukses'); Router.tampilkan({ diam: true, tetapGulir: true }); }
    ctx.aksi('hapusAset', function (el) {
      var j = el.getAttribute('data-j'), br = Sesi.boot.branding;
      var pesan = j === 'ttd' ? 'Surat berikutnya dicetak tanpa gambar tanda tangan (ruang tanda tangan basah tetap tersedia).'
        : j === 'gedung' ? 'Foto gedung tidak ditampilkan lagi di dashboard dan halaman masuk. Anda bisa mengunggah foto baru atau memakai gambar bawaan kapan saja.' : 'Aplikasi kembali memakai logo bawaan.';
      Modal.konfirmasi('Hapus ' + NAMA_ASET[j].toLowerCase() + '?', pesan, { ya: 'Hapus', bahaya: true }).then(function (ya) {
        if (!ya) return; Aset._ttd = null;
        T('aset.hapus', { jenis: j }, { sesudah: [['auth.boot', {}]], lengkap: true }).then(function (res) { terapkanAset(res, NAMA_ASET[j] + ' dihapus.'); }).catch(galatKeToast);
      });
    });
    ctx.aksi('gedungBawaan', function () {
      T('aset.hapus', { jenis: 'gedung', bawaan: true }, { sesudah: [['auth.boot', {}]], lengkap: true }).then(function (res) { terapkanAset(res, 'Memakai foto gedung bawaan.'); }).catch(galatKeToast);
    });
    /* v1.6: atur posisi & kejelasan foto gedung sebagai latar dashboard dan halaman masuk */
    ctx.aksi('aturGedung', function () {
      var br = Object.assign({}, Sesi.boot.branding), m = Modal.buka({ judul: 'Atur foto gedung', lebar: 720,
        isi: '<p class="bantu" style="margin:0 0 14px">Foto gedung tampil sebagai latar sapaan di dashboard dan di halaman masuk. Geser untuk memilih bagian foto yang terlihat dan seberapa jelas fotonya.</p>' +
          '<div id="pratGedung"></div>' +
          '<div class="baris" style="margin-top:16px"><div class="field"><label for="gPos">Bagian foto yang terlihat <output id="oPos"></output></label><input type="range" id="gPos" min="0" max="100" step="1" value="' + (br.gedungPosisi == null ? 50 : br.gedungPosisi) + '"><span class="bantu rentang"><span>Atas</span><span>Bawah</span></span></div>' +
          '<div class="field"><label for="gKej">Kejelasan foto <output id="oKej"></output></label><input type="range" id="gKej" min="15" max="100" step="1" value="' + (br.gedungKejelasan || 55) + '"><span class="bantu rentang"><span>Samar</span><span>Jelas</span></span></div></div>',
        kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" data-aksi-modal="simpanGedung">Simpan tampilan</button>' });
      var gambar = function () {
        br.gedungPosisi = Number($('#gPos', m).value); br.gedungKejelasan = Number($('#gKej', m).value);
        $('#oPos', m).textContent = br.gedungPosisi + '%'; $('#oKej', m).textContent = br.gedungKejelasan + '%';
        $('#pratGedung', m).innerHTML = sapaDashboard('Contoh tampilan sapaan di dashboard dengan foto gedung sekolah sebagai latar.', '#/unggah', 0, br);
      };
      ['input', 'change'].forEach(function (ev) { $('#gPos', m).addEventListener(ev, gambar); $('#gKej', m).addEventListener(ev, gambar); });
      gambar();
      $('[data-aksi-modal="simpanGedung"]', m).onclick = function (e) {
        var t = e.currentTarget; t.classList.add('sibuk');
        T('pengaturan.simpan', { nilai: { GEDUNG_POSISI: String(br.gedungPosisi), GEDUNG_KEJELASAN: String(br.gedungKejelasan) } }, { sesudah: [['auth.boot', {}]], lengkap: true })
          .then(function (res) { Modal.tutup(); terapkanAset(res, 'Tampilan foto gedung disimpan.'); }).catch(function (er) { t.classList.remove('sibuk'); galatKeToast(er); });
      };
    });
    ctx.aksi('pilih_aturan', function (el) { if (el.files[0]) pratinjau('aturan', el.files[0]); el.value = ''; });
    ctx.aksi('pilih_siswa', function (el) { if (el.files[0]) pratinjau('siswa', el.files[0]); el.value = ''; });
    ctx.aksi('pilih_pengguna', function (el) { if (el.files[0]) pratinjau('pengguna', el.files[0]); el.value = ''; });
    ctx.aksi('pilih_foto', function (el) { unggahFoto(el.files); el.value = ''; });
    ctx.aksi('pilih_logo', function (el) { unggahAset('logo', el.files[0]); el.value = ''; });
    ctx.aksi('pilih_gedung', function (el) { unggahAset('gedung', el.files[0]); el.value = ''; });
    ctx.aksi('pilih_template', function (el) {
      var f = el.files[0]; el.value = ''; if (!f) return;
      if (!/\.docx$/i.test(f.name)) return toast('Template harus berformat .docx (Word).', 'galat');
      toast('Mengunggah & mengonversi template…', 'info');
      bacaBerkas(f).then(function (d) { return T('berkas.unggah', { jenis: 'template', nama: f.name, data: d }, { batasMs: 90000 }); }).then(function (r) {
        $('#hasilUnggah').innerHTML = '<section class="kartu jarak"><div class="kartu-kepala"><h2>' + ikon('check_circle') + 'Template surat aktif</h2></div><p>Penanda yang ditemukan: ' + (r.penanda.length ? r.penanda.map(function (p) { return '<code>{{' + esc(p) + '}}</code>'; }).join(' ') : '<b>tidak ada</b>') + '</p>' +
          (r.tidakDikenal.length ? '<p class="pesan-salah" style="margin-top:10px">' + ikon('warning', 'k') + 'Tidak dikenali (akan tetap tertulis apa adanya): ' + r.tidakDikenal.map(esc).join(', ') + '</p>' : '') + '<p class="bantu" style="margin-top:10px">Format Word bisa sedikit berubah setelah dikonversi ke Google Docs. Terbitkan satu surat percobaan untuk memeriksa hasil PDF.</p></section>';
        toast('Template surat diperbarui.', 'sukses');
      }).catch(galatKeToast);
    });
    ctx.aksi('timpa', function (el) { st.impor.timpa = el.checked; API.panggil('impor.pindai', { jenis: st.impor.jenis, rows: st.impor.rows, timpa: el.checked }).then(function (v) { st.hasil = v; gambarPratinjau(); }).catch(galatKeToast); });
    ctx.aksi('semuaBaris', function () { st.semuaBaris = true; gambarPratinjau(); });
    ctx.aksi('jalankanImpor', function (el) {
      el.classList.add('sibuk');
      T('impor.jalankan', { jenis: st.impor.jenis, rows: st.impor.rows, timpa: st.impor.timpa }, { batasMs: 120000, sesudah: [['auth.boot', {}]], lengkap: true }).then(function (res) {
        var r = res.data, b = res.sesudah && res.sesudah[0]; if (b && b.ok) Sesi.terapkanBoot(b.data);
        toast('Impor selesai: ' + r.ditambah + ' ditambah, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati.', 'sukses', 6000);
        $('#hasilUnggah').innerHTML = '<section class="kartu jarak">' + kosong('Impor ' + st.impor.nama + ' selesai', r.ditambah + ' ditambah · ' + r.diperbarui + ' diperbarui · ' + r.dilewati + ' dilewati · ' + r.bermasalah + ' bermasalah tidak diimpor.', 'task_alt', '<a class="tbl jarak" href="#/' + (st.impor.jenis === 'siswa' ? 'siswa' : 'pengaturan') + '">Lihat data</a>') + '</section>';
        st.impor = null;
      }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
    });
    ctx.aksi('templat', function (el) {
      var j = el.getAttribute('data-j');
      muatSkrip('js/vendor/xlsx.mini.min.js').then(function () {
        var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(TEMPLATE_EXCEL[j]); ws['!cols'] = TEMPLATE_EXCEL[j][0].map(function () { return { wch: 22 }; });
        XLSX.utils.book_append_sheet(wb, ws, j === 'aturan' ? 'Panduan Poin' : j === 'siswa' ? 'Data Siswa' : 'Pengguna');
        XLSX.writeFile(wb, 'Contoh ' + (j === 'aturan' ? 'Panduan Poin' : j === 'siswa' ? 'Data Siswa' : 'Pengguna') + ' SIAPIN.xlsx');
      }).catch(galatKeToast);
    });
    ctx.aksi('penanda', function () {
      Modal.buka({ judul: 'Penanda template surat', isi: '<p class="bantu" style="margin-bottom:12px">Tulis penanda ini di dokumen Word. Saat surat diterbitkan, penanda diganti otomatis.</p><div class="tabel-bungkus"><table class="tabel"><tbody>' +
        [['{{nomor_surat}}', 'Nomor surat'], ['{{tanggal}}', 'Tanggal terbit'], ['{{kota}}', 'Kota'], ['{{nama}}', 'Nama siswa'], ['{{nis}} / {{nisn}}', 'NIS / NISN'], ['{{kelas}}', 'Kelas'], ['{{poin}}', 'Poin saat ini'], ['{{kategori}}', 'Wali Kelas / BK & Kesiswaan'], ['{{hari_tanggal}}', 'Hari/tanggal pertemuan'], ['{{pukul}}', 'Jam pertemuan'], ['{{tempat}}', 'Tempat'], ['{{keperluan}}', 'Keperluan'], ['{{nama_ortu}}', 'Nama orang tua'], ['{{wali_kelas}}', 'Nama wali kelas'], ['{{kepala_sekolah}} / {{nip_kepala}}', 'Penanda tangan'], ['{{nama_sekolah}} / {{alamat_sekolah}}', 'Identitas sekolah'], ['{{kop_1}} / {{kop_2}}', 'Baris kop'], ['{{tahun_ajaran}}', 'Tahun ajaran'], ['{{logo}}', 'Gambar logo (paragraf sendiri)'], ['{{qr}}', 'Kode QR verifikasi (paragraf sendiri)'], ['{{ttd}}', 'Tanda tangan / QR kepala sekolah (paragraf sendiri)']]
          .map(function (r) { return '<tr><td><code>' + esc(r[0]) + '</code></td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' });
    });
    ctx.aksi('pindaiLama', function (el) {
      st.sumber = $('#srcLama').value.trim(); if (!st.sumber) return toast('Tempel URL spreadsheet lama.', 'galat');
      el.classList.add('sibuk'); $('#hasilLama').innerHTML = '<div class="rangka kotak jarak"></div>';
      API.panggil('impor.lamaPindai', { sumber: st.sumber, timpa: !!st.timpaLama }).then(function (r) {
        st.lembarLama = r.lembar.map(function (l) { return l.nama; });
        $('#hasilLama').innerHTML = r.lembar.length ? '<div class="tabel-bungkus jarak"><table class="tabel"><thead><tr><th></th><th>Lembar</th><th>Jenis</th><th>Valid</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th><th>Bermasalah</th></tr></thead><tbody>' +
          r.lembar.map(function (l) { return '<tr><td><input type="checkbox" checked data-lembar="' + esc(l.nama) + '" aria-label="Pilih lembar"></td><td><b>' + esc(l.nama) + '</b></td><td>' + esc(l.jenis) + '</td><td>' + l.ringkas.valid + '</td><td>' + l.ringkas.ditambah + '</td><td>' + l.ringkas.diperbarui + '</td><td>' + l.ringkas.dilewati + '</td><td>' + (l.ringkas.bermasalah ? '<span class="angka-min" title="' + esc(l.contohMasalah.map(function (m) { return 'Baris ' + m.no + ': ' + m.alasan; }).join('\n')) + '">' + l.ringkas.bermasalah + '</span>' : 0) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:14px"><label class="centang"><input type="checkbox" id="timpaLama"' + (st.timpaLama ? ' checked' : '') + '> Perbarui data yang sudah ada</label><button class="tbl" data-aksi="jalankanLama">' + ikon('sync') + ' Jalankan Impor</button></div>'
          : kosong('Tidak ada lembar yang dikenali di ' + r.sumber, 'Pastikan judul kolom memuat NIS/Nama/Kelas (siswa), Butir/Poin (panduan), atau Email/Peran (pengguna).', 'table_view');
      }).catch(function (e) { $('#hasilLama').innerHTML = ''; galatKeToast(e); }).then(function () { el.classList.remove('sibuk'); });
    });
    ctx.aksi('jalankanLama', function (el) {
      var lembar = $$('[data-lembar]').filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-lembar'); });
      if (!lembar.length) return toast('Pilih minimal satu lembar.', 'galat');
      Modal.konfirmasi('Jalankan impor?', 'Data dari ' + lembar.length + ' lembar akan dimasukkan ke SIAPIN. Spreadsheet lama tidak diubah.', { ya: 'Impor' }).then(function (ya) {
        if (!ya) return; el.classList.add('sibuk');
        T('impor.lamaJalankan', { sumber: st.sumber, lembar: lembar, timpa: $('#timpaLama').checked }, { batasMs: 180000 }).then(function (r) {
          $('#hasilLama').innerHTML = '<div class="kartu-panel" style="box-shadow:none;background:var(--hijau-bg)"><b>' + ikon('check_circle', 'k') + ' Impor dari ' + esc(r.sumber) + ' selesai</b>' + Object.keys(r.laporan).map(function (k) { var x = r.laporan[k]; return '<div class="redup">' + esc(k) + ': ' + x.ditambah + ' ditambah · ' + x.diperbarui + ' diperbarui · ' + x.dilewati + ' dilewati · ' + x.bermasalah + ' bermasalah</div>'; }).join('') + '</div>';
          toast('Impor selesai.', 'sukses');
        }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
      });
    });
    ctx.nanti(function () {
      pasangSeret(); if (st.hasil && st.impor) gambarPratinjau();
      if (Sesi.boot.branding.ttd) Aset.ttd().then(function (u) { var el = $('#pv_ttd .rangka'); if (el) el.outerHTML = u ? '<img src="' + esc(u) + '" alt="Tanda tangan kepala sekolah">' : '<small>Tidak dapat dimuat</small>'; });
    });
  }
});

/* =========================== PENGATURAN =========================== */
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: Rangka.tabel,
  muat: function () {
    var t = (HST.pengaturan || {}).tab || 'aturan';
    return [['aturan.list', {}]].concat(t === 'pengguna' ? [['pengguna.list', {}], ['kelas.list', {}]] : t === 'kelas' ? [['kelas.list', {}], ['pengguna.list', {}]] : t === 'umum' || t === 'keamanan' ? [['pengaturan.get', {}]] : t === 'arsip' ? [['arsip.info', {}], ['lulusan.info', {}]] : []);
  },
  render: function (ctx) {
    var st = ctx.hst(), adm = Sesi.boot.izin.admin; st.tab = adm ? (st.tab || 'aturan') : 'aturan'; st.jenis = st.jenis || '';
    var muat = this.muat();
    return Promise.all(muat.map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var tab = function (t, l) { return '<button data-aksi="tab" data-t="' + t + '" class="' + (st.tab === t ? 'aktif' : '') + '">' + l + '</button>'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + (adm ? 'Pengaturan Sistem' : 'Master Aturan') + '</h1></div>' +
        (adm ? '<div class="tab-grup">' + tab('aturan', 'Master Aturan') + tab('pengguna', 'Pengguna' + ((Sesi.boot.badge || {}).pendaftar ? ' <span class="lencana-tab">' + Sesi.boot.badge.pendaftar + '</span>' : '')) + tab('kelas', 'Kelas') + tab('umum', 'Pengaturan Umum') + tab('arsip', 'Arsip & Cadangan') + tab('keamanan', 'Keamanan') + '</div>' : '') + '</div><div id="isiTab"></div>';
      var isi = { aturan: tabAturan, pengguna: tabPengguna, kelas: tabKelas, umum: tabUmum, arsip: tabArsip, keamanan: tabKeamanan }[st.tab];
      isi(ctx, st, h);
      ctx.aksi('tab', function (el) { st.tab = el.getAttribute('data-t'); Router.muatUlang(); });
    });
  }
});
function tabAturan(ctx, st, h) {
  var adm = Sesi.boot.izin.admin, semua = h[0];
  $('#isiTab', ctx.el).innerHTML = '<section class="kartu"><div class="kartu-kepala"><div><h2>Master Aturan</h2></div><div class="kanan"><div class="cari" style="width:240px"><input data-input="cariAturan" placeholder="Cari aturan…" value="' + esc(st.cari || '') + '" style="height:44px;border-radius:12px" aria-label="Cari aturan">' + ikon('search', 'k') + '</div>' +
    '<div class="chips">' + [['', 'Semua'], ['Pelanggaran', 'Pelanggaran'], ['Kebaikan', 'Kebaikan']].map(function (j) { return '<button class="chip' + (st.jenis === j[0] ? ' aktif' : '') + '" data-aksi="jenisAturan" data-v="' + j[0] + '">' + j[1] + '</button>'; }).join('') + '</div>' +
    (adm ? '<button class="tbl" data-aksi="tambahAturan">' + ikon('add') + ' Tambah Aturan</button>' : '') + '</div></div><div id="daftarAturan"></div></section>';
  function gambar() {
    var q = String(st.cari || '').toLowerCase(), rows = semua.filter(function (a) { return (!st.jenis || a.jenis === st.jenis) && (!q || (a.kode + ' ' + a.nama + ' ' + a.kategori).toLowerCase().indexOf(q) > -1); });
    $('#daftarAturan').innerHTML = rows.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Kode</th><th>Jenis</th><th>Nama Aturan</th><th>Poin</th><th>Kategori</th>' + (adm ? '<th class="kanan"><span class="sr">Aksi</span></th>' : '') + '</tr></thead><tbody>' +
      rows.map(function (a) { return '<tr data-baris-aturan="' + esc(a.kode) + '"' + (a.aktif ? '' : ' class="nonaktif"') + '><td class="redup" style="white-space:nowrap">' + esc(a.kode) + '</td><td style="white-space:nowrap">' + jenisTenang(a.jenis) + '</td><td>' + esc(a.nama) + (a.aktif ? '' : ' <span class="tag-redup">Nonaktif</span>') + (a.ket ? '<br><small class="redup">' + esc(a.ket) + '</small>' : '') + '</td><td><b class="' + (a.poin < 0 ? 'angka-min' : 'angka-plus') + '">' + bertanda(a.poin) + '</b></td><td>' + esc(a.kategori) + '</td>' +
        (adm ? '<td class="kanan"><button class="ikon-tbl" data-aksi="menuAturan" data-k="' + esc(a.kode) + '" aria-label="Aksi untuk ' + esc(a.kode) + '" title="Ubah, nonaktifkan, atau hapus">' + ikon('more_horiz') + '</button></td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>'
      : kosong('Belum ada aturan', adm ? 'Tambah aturan atau impor Panduan Poin dari menu Unggah Berkas.' : '', 'list_alt');
  }
  function form(a) {
    var baru = !a; a = a || { jenis: 'Pelanggaran', poin: '', kategori: '' };
    var kat = {}; semua.forEach(function (x) { if (x.kategori) kat[x.kategori] = 1; });
    var m = Modal.buka({ judul: baru ? 'Tambah Aturan' : 'Ubah Aturan ' + a.kode, isi: '<form class="form" id="fAturan" data-submit="simpanAturan"><div class="baris"><div class="field"><label for="aJenis">Jenis</label><select class="inp" id="aJenis"><option' + (a.jenis === 'Pelanggaran' ? ' selected' : '') + '>Pelanggaran</option><option' + (a.jenis === 'Kebaikan' ? ' selected' : '') + '>Kebaikan</option></select></div>' +
      '<div class="field"><label for="aKode">Kode <span class="opsi">(kosong = otomatis)</span></label><input class="inp" id="aKode" value="' + esc(a.kode || '') + '"' + (baru ? '' : ' readonly') + ' placeholder="P-011"></div></div>' +
      '<div class="field"><label for="aNama">Nama aturan <span class="wajib">*</span></label><input class="inp" id="aNama" required value="' + esc(a.nama || '') + '"></div>' +
      '<div class="baris"><div class="field"><label for="aPoin">Bobot poin <span class="wajib">*</span></label><input class="inp" id="aPoin" type="number" min="1" required value="' + (a.poin ? Math.abs(a.poin) : '') + '"><span class="bantu">Pelanggaran otomatis mengurangi, kebaikan menambah.</span></div>' +
      '<div class="field"><label for="aKat">Kategori</label><input class="inp" id="aKat" list="dlKat" value="' + esc(a.kategori || '') + '"><datalist id="dlKat">' + Object.keys(kat).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="field"><label for="aKet">Keterangan</label><input class="inp" id="aKet" value="' + esc(a.ket || '') + '"></div></form>',
      kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" type="submit" form="fAturan">Simpan</button>' });
    Global.simpanAturan = function () {
      var t = $('button[type=submit]', m); t.classList.add('sibuk');
      T('aturan.simpan', { baru: baru, kode: $('#aKode').value, jenis: $('#aJenis').value, nama: $('#aNama').value, poin: $('#aPoin').value, kategori: $('#aKat').value, ket: $('#aKet').value }, { sesudah: [['aturan.list', {}]] })
        .then(function (r) { Modal.tutup(); toast('Aturan ' + r.kode + ' disimpan.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
    };
  }
  var cari = function (k) { return semua.filter(function (a) { return a.kode === k; })[0]; };
  ctx.aksi('cariAturan', function (el) { st.cari = el.value; gambar(); });
  ctx.aksi('jenisAturan', function (el) { st.jenis = el.getAttribute('data-v'); $$('[data-aksi=jenisAturan]').forEach(function (b) { b.classList.toggle('aktif', b === el); }); gambar(); });
  ctx.aksi('tambahAturan', function () { form(null); });
  ctx.aksi('ubahAturan', function (el) { form(cari(el.getAttribute('data-k'))); });
  ctx.aksi('menuAturan', function (el) {   // v1.7: tiga aksi per baris dipadatkan ke satu menu
    var a = cari(el.getAttribute('data-k')); if (!a) return; var k = esc(a.kode);
    menuPop(el, '<button data-aksi="ubahAturan" data-k="' + k + '">' + ikon('edit') + 'Ubah aturan</button>' +
      '<button data-aksi="statusAturan" data-k="' + k + '">' + ikon(a.aktif ? 'block' : 'check_circle') + (a.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button><hr>' +
      '<button data-aksi="hapusAturan" data-k="' + k + '" style="color:var(--merah)">' + ikon('delete') + 'Hapus permanen</button>');
  });
  ctx.aksi('hapusAturan', function (el) {
    var a = cari(el.getAttribute('data-k'));
    Modal.konfirmasi('Hapus aturan ' + esc(a.kode) + '?', '"' + esc(a.nama) + '" dihapus permanen dari katalog. Catatan lama yang memakai aturan ini tetap tersimpan beserta poinnya. Bila hanya ingin menyembunyikan sementara, pilih Nonaktifkan.', { ya: 'Hapus permanen', bahaya: true })
      .then(function (ya) { if (ya) T('aturan.hapus', { kode: a.kode }, { sesudah: [['aturan.list', {}]] }).then(function (r) { toast('Aturan ' + r.kode + ' dihapus.' + (r.dipakai ? ' ' + r.dipakai + ' catatan lama tetap tersimpan.' : ''), 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
  });
  ctx.aksi('statusAturan', function (el) {
    var a = cari(el.getAttribute('data-k'));
    T('aturan.simpan', { kode: a.kode, jenis: a.jenis, nama: a.nama, poin: a.poin, kategori: a.kategori, ket: a.ket, aktif: !a.aktif }, { sesudah: [['aturan.list', {}]] })
      .then(function () { toast('Aturan ' + a.kode + (a.aktif ? ' dinonaktifkan.' : ' diaktifkan.'), 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast);
  });
  ctx.nanti(gambar);
}
function tabPengguna(ctx, st, h) {
  var semua = h[1], kelas = h[2];
  var tunggu = semua.filter(function (u) { return u.status === 'Menunggu'; }).sort(function (a, b) { return String(a.dibuat).localeCompare(String(b.dibuat)); });
  var daftar = semua.filter(function (u) { return u.status !== 'Menunggu'; });
  var kartuTunggu = tunggu.length ? '<section class="kartu kartu-tunggu"><div class="kartu-kepala"><div><h2>Menunggu persetujuan <span class="lencana-tab">' + tunggu.length + '</span></h2><p>Mendaftar sendiri dari halaman masuk. Periksa nama dan tugasnya, lalu setujui atau tolak.</p></div></div>' +
    '<div class="daftar-tunggu">' + tunggu.map(function (u) {
      return '<div class="baris-tunggu"><div class="siswa-sel">' + avatar(u.nama) + '<div><b>' + esc(u.nama) + '</b><small>' + esc(u.email) + (u.punyaSandi ? ' · kata sandi' : ' · akun Google') + '</small></div></div>' +
        '<div class="minta"><span>' + esc(u.peran) + (u.kelas ? ' · ' + esc(u.kelas) : '') + '</span><small>Daftar ' + fmtTgl(String(u.dibuat).slice(0, 10)) + (u.nip ? ' · NIP ' + esc(u.nip) : '') + '</small></div>' +
        '<div class="aksi-tunggu"><button class="tbl mini garis merah-garis" data-aksi="tolakPengguna" data-e="' + esc(u.email) + '">Tolak</button><button class="tbl mini" data-aksi="setujuiPengguna" data-e="' + esc(u.email) + '">' + ikon('check', 'k') + ' Setujui</button></div></div>';
    }).join('') + '</div></section>' : '';
  $('#isiTab', ctx.el).innerHTML = kartuTunggu + '<section class="kartu"><div class="kartu-kepala"><div><h2>Pengguna & Hak Akses</h2><p>Hanya akun di daftar ini yang dapat masuk. Masuk dengan Google memakai email yang sama, atau dengan kata sandi yang diatur Admin.</p></div><div class="kanan"><a class="tbl garis kecil" href="#/unggah">' + ikon('upload_file', 'k') + ' Impor .xlsx</a><button class="tbl" data-aksi="tambahPengguna">' + ikon('person_add') + ' Tambah Pengguna</button></div></div>' +
    (daftar.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Pengguna</th><th>Peran</th><th>Kelas</th><th>Masuk</th><th class="kanan"><span class="sr">Aksi</span></th></tr></thead><tbody>' +
      daftar.map(function (u) { return '<tr data-baris-pengguna="' + esc(u.email) + '"' + (u.status === 'Aktif' ? '' : ' class="nonaktif"') + '><td><div class="siswa-sel">' + avatar(u.nama) + '<div><b>' + esc(u.nama) + '</b>' + (u.status === 'Aktif' ? '' : ' <span class="tag-redup">' + esc(u.status) + '</span>') + '<small>' + esc(u.email) + '</small></div></div></td><td>' + esc(u.peran) + '</td><td>' + esc(u.kelasEfektif.join(', ') || '-') + '</td><td><small class="redup">Google' + (u.punyaSandi ? ' · Sandi ✓' : '') + '</small></td>' +
        '<td class="kanan"><button class="ikon-tbl" data-aksi="menuPengguna" data-e="' + esc(u.email) + '" aria-label="Aksi untuk ' + esc(u.nama) + '" title="Ubah, kata sandi, atau hapus">' + ikon('more_horiz') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada pengguna', '', 'group')) + '</section>';
  function form(u, setujui) {
    var baru = !u; u = u || { peran: 'Guru Mapel', status: 'Aktif', kelas: '' };
    if (setujui) u = Object.assign({}, u, { status: 'Aktif' });
    var m = Modal.buka({ judul: setujui ? 'Setujui Pendaftar' : baru ? 'Tambah Pengguna' : 'Ubah Pengguna', isi: '<form class="form" id="fPeng" data-submit="simpanPengguna">' +
      '<div class="field"><label for="pEmail">Email atau username <span class="wajib">*</span></label><input class="inp" id="pEmail" autocapitalize="none" spellcheck="false" required value="' + esc(u.email || '') + '"' + (baru ? '' : ' readonly') + ' placeholder="nama@gmail.com atau siti.aminah"><span class="bantu">Email bisa masuk dengan Google atau kata sandi. Username masuk dengan kata sandi.</span></div>' +
      '<div class="field"><label for="pNama">Nama lengkap & gelar</label><input class="inp" id="pNama" value="' + esc(u.nama || '') + '" placeholder="Ibu Siti Aminah, S.Pd"></div>' +
      '<div class="baris"><div class="field"><label for="pPeran">Peran</label><select class="inp" id="pPeran">' + ['Admin', 'Kesiswaan', 'BK', 'Wali Kelas', 'Guru Mapel'].map(function (p) { return '<option' + (u.peran === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="pKelas">Kelas diampu <span class="opsi">(pisah koma)</span></label><input class="inp" id="pKelas" value="' + esc(u.kelas || '') + '" placeholder="7A, 7B"><span class="bantu">Wali Kelas: kelas walinya. Guru Mapel: kelas yang diajar (kosong = semua).</span></div></div>' +
      '<div class="baris"><div class="field"><label for="pNip">NIP</label><input class="inp" id="pNip" value="' + esc(u.nip || '') + '"></div><div class="field"><label for="pHp">No. HP</label><input class="inp" id="pHp" value="' + esc(u.hp || '') + '"></div></div>' +
      '<div class="baris"><div class="field"><label for="pStatus">Status</label><select class="inp" id="pStatus"><option' + (u.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option' + (u.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif</option>' + (u.status === 'Menunggu' ? '<option>Menunggu</option>' : '') + '</select></div>' +
      (baru ? '<div class="field"><label for="pSandi">Kata sandi awal <span class="opsi">(opsional)</span></label><input class="inp" id="pSandi" type="text" autocomplete="off" placeholder="min. 8, huruf & angka"></div>' : '') + '</div></form>',
      kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" type="submit" form="fPeng">Simpan</button>' });
    Global.simpanPengguna = function () {
      var t = $('button[type=submit]', m); t.classList.add('sibuk');
      T('pengguna.simpan', { email: $('#pEmail').value, nama: $('#pNama').value, peran: $('#pPeran').value, kelas: $('#pKelas').value, nip: $('#pNip').value, hp: $('#pHp').value, status: $('#pStatus').value, sandi: baru ? $('#pSandi').value : '' }, { sesudah: [['pengguna.list', {}], ['kelas.list', {}]] })
        .then(function (r) { Modal.tutup(); toast((setujui ? 'Pendaftar disetujui dan sudah bisa masuk.' : 'Pengguna disimpan.') + teksDilepas(r && r.dilepas), 'sukses', r && r.dilepas && r.dilepas.length ? 8000 : undefined); Setelah.cekBadge && Setelah.cekBadge(); Router.tampilkan({ diam: true }); }).catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
    };
  }
  var cari = function (e) { return semua.filter(function (u) { return u.email === e; })[0]; };
  ctx.aksi('setujuiPengguna', function (el) { form(cari(el.getAttribute('data-e')), true); });
  ctx.aksi('tolakPengguna', function (el) {
    var u = cari(el.getAttribute('data-e'));
    Modal.konfirmasi('Tolak pendaftar?', 'Pendaftaran <b>' + esc(u.nama) + '</b> (' + esc(u.email) + ') dihapus. Yang bersangkutan bisa mendaftar ulang bila perlu.', { ya: 'Tolak pendaftaran', bahaya: true })
      .then(function (ya) { if (ya) T('pengguna.hapus', { email: u.email }, { sesudah: [['pengguna.list', {}]] }).then(function () { toast('Pendaftaran ' + u.nama + ' ditolak.', 'sukses'); Setelah.cekBadge && Setelah.cekBadge(); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
  });
  ctx.aksi('tambahPengguna', function () { form(null); });
  ctx.aksi('ubahPengguna', function (el) { form(cari(el.getAttribute('data-e'))); });
  ctx.aksi('menuPengguna', function (el) {   // v1.7: aksi per baris dalam satu menu
    var u = cari(el.getAttribute('data-e')); if (!u) return; var e = esc(u.email);
    menuPop(el, '<button data-aksi="ubahPengguna" data-e="' + e + '">' + ikon('edit') + 'Ubah pengguna</button><button data-aksi="sandiPengguna" data-e="' + e + '">' + ikon('key') + 'Atur kata sandi</button>' +
      (u.email !== Sesi.me.email ? '<hr><button data-aksi="hapusPengguna" data-e="' + e + '" style="color:var(--merah)">' + ikon('delete') + 'Hapus pengguna</button>' : ''));
  });
  ctx.aksi('hapusPengguna', function (el) {
    var u = cari(el.getAttribute('data-e'));
    Modal.konfirmasi('Hapus pengguna?', '<b>' + esc(u.nama) + '</b> (' + esc(u.email) + ') dihapus permanen dan langsung keluar dari semua perangkat. Catatan yang pernah dibuatnya tetap tersimpan. Untuk menonaktifkan sementara, cukup ubah statusnya menjadi Nonaktif.', { ya: 'Hapus permanen', bahaya: true })
      .then(function (ya) { if (ya) T('pengguna.hapus', { email: u.email }, { sesudah: [['pengguna.list', {}], ['kelas.list', {}]] }).then(function () { toast(u.nama + ' dihapus.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
  });
  ctx.aksi('sandiPengguna', function (el) {
    var u = cari(el.getAttribute('data-e'));
    Modal.konfirmasi('Atur kata sandi', 'Kata sandi baru untuk <b>' + esc(u.nama) + '</b>. Sampaikan langsung ke yang bersangkutan (tidak dikirim lewat email).', { ya: 'Simpan', isiTambah: '<div class="field" style="margin-top:14px"><label for="sbBaru">Kata sandi baru</label><input class="inp" id="sbBaru" type="text" autocomplete="off" placeholder="min. 8 karakter, huruf & angka"></div>' + (u.punyaSandi ? '<label class="centang" style="margin-top:12px"><input type="checkbox" id="sbHapus"> Hapus kata sandi (hanya masuk dengan Google)</label>' : ''), ambil: function (m) { return { sandi: $('#sbBaru', m).value, hapus: $('#sbHapus', m) && $('#sbHapus', m).checked }; } })
      .then(function (r) { if (r) T('pengguna.sandi', { email: u.email, sandi: r.sandi, hapus: r.hapus }, { sesudah: [['pengguna.list', {}]] }).then(function () { toast('Kata sandi diperbarui.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
  });
}
function tabKelas(ctx, st, h) {
  var kelas = h[1], peng = h[2] || [];
  $('#isiTab', ctx.el).innerHTML = '<section class="kartu"><div class="kartu-kepala"><div><h2>Kelas & Wali Kelas</h2><p>Kelas dibuat otomatis saat impor data siswa. Atur wali kelas dan guru mapel di sini.</p></div><div class="kanan"><button class="tbl garis" data-aksi="naikKelas">' + ikon('upgrade') + ' Kenaikan Kelas</button>' + (kelas.length ? '<button class="tbl garis" data-aksi="aturWali">' + ikon('swap_vert') + ' Atur Wali Kelas</button>' : '') + '<button class="tbl" data-aksi="tambahKelas">' + ikon('add') + ' Tambah Kelas</button></div></div>' +
    (kelas.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Kelas</th><th>Siswa Aktif</th><th>Wali Kelas</th><th>Guru Mapel</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
      kelas.map(function (k) { return '<tr><td><b>' + esc(k.kode) + '</b></td><td>' + k.siswa + '</td><td>' + (k.wali_email ? esc(k.wali_nama || k.wali_email) + '<br><small class="redup">' + esc(k.wali_email) + '</small>' : '<span class="redup">Belum diatur</span>') + '</td><td>' + (k.guru_email ? k.guru_email.split(',').length + ' guru' : '-') + '</td><td>' + lencana(k.aktif ? 'Aktif' : 'Nonaktif', k.aktif ? 'hijau' : 'abu') + '</td><td class="kanan"><button class="ikon-tbl" data-aksi="ubahKelas" data-k="' + esc(k.kode) + '" aria-label="Ubah" style="color:var(--primer-teks)">' + ikon('edit') + '</button><button class="ikon-tbl" data-aksi="hapusKelas" data-k="' + esc(k.kode) + '" aria-label="Hapus" title="Hapus kelas" style="color:var(--merah)">' + ikon('delete') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada kelas', 'Impor data siswa untuk membuat kelas otomatis.', 'school')) + '</section>';
  function form(k) {
    var baru = !k; k = k || { aktif: true, guru_email: '' };
    var opsi = '<option value="">— Belum diatur —</option>' + peng.filter(function (u) { return u.status === 'Aktif'; }).map(function (u) { return '<option value="' + esc(u.email) + '"' + (u.email === k.wali_email ? ' selected' : '') + '>' + esc(u.nama) + ' (' + esc(u.peran) + ')</option>'; }).join('');
    var m = Modal.buka({ judul: baru ? 'Tambah Kelas' : 'Ubah Kelas ' + k.kode, isi: '<form class="form" id="fKelas" data-submit="simpanKelas"><div class="field"><label for="kKode">Kode kelas</label><input class="inp" id="kKode" required placeholder="7A" value="' + esc(k.kode || '') + '"' + (baru ? '' : ' readonly') + '></div>' +
      '<div class="field"><label for="kWali">Wali kelas</label><select class="inp" id="kWali">' + opsi + '</select></div>' +
      '<div class="field"><label for="kGuru">Email guru mapel <span class="opsi">(pisah koma)</span></label><textarea class="inp" id="kGuru" style="min-height:80px">' + esc(k.guru_email || '') + '</textarea></div>' +
      '<label class="centang"><input type="checkbox" id="kAktif"' + (k.aktif ? ' checked' : '') + '> Kelas aktif</label></form>',
      kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" type="submit" form="fKelas">Simpan</button>' });
    Global.simpanKelas = function () {
      var t = $('button[type=submit]', m); t.classList.add('sibuk');
      T('kelas.simpan', { kode: $('#kKode').value, wali_email: $('#kWali').value, guru_email: $('#kGuru').value, aktif: $('#kAktif').checked }, { sesudah: [['kelas.list', {}], ['pengguna.list', {}], ['auth.boot', {}]] })
        .then(function (r) { Modal.tutup(); toast('Kelas disimpan.' + (r && r.dilepas ? ' ' + r.dilepas + ' tidak lagi menjadi wali ' + r.kode + '.' : ''), 'sukses', r && r.dilepas ? 7000 : undefined); Router.tampilkan({ diam: true }); }).catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
    };
  }
  ctx.aksi('tambahKelas', function () { form(null); });
  ctx.aksi('aturWali', function () { formAturWali(kelas, peng); });   // v1.8 K2
  ctx.aksi('ubahKelas', function (el) { form(kelas.filter(function (k) { return k.kode === el.getAttribute('data-k'); })[0]); });
  ctx.aksi('hapusKelas', function (el) {
    var k = kelas.filter(function (x) { return x.kode === el.getAttribute('data-k'); })[0];
    if (k.siswa) return toast('Kelas ' + k.kode + ' masih berisi ' + k.siswa + ' siswa aktif. Pindahkan, ubah status, atau hapus siswanya terlebih dahulu.', 'peringatan', 6000);
    Modal.konfirmasi('Hapus kelas ' + esc(k.kode) + '?', 'Kelas dihapus permanen dari daftar. Riwayat siswa dan catatan tidak terpengaruh.', { ya: 'Hapus', bahaya: true })
      .then(function (ya) { if (ya) T('kelas.hapus', { kode: k.kode }, { sesudah: [['kelas.list', {}], ['auth.boot', {}]] }).then(function () { toast('Kelas ' + k.kode + ' dihapus.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast); });
  });
  ctx.aksi('naikKelas', function (el) {
    el.classList.add('sibuk');
    Q('siswa.list', {}, { paksa: true }).then(function (semua) { el.classList.remove('sibuk'); formNaikKelas(semua, kelas); }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
  });
}
/* v1.8 W1: kalimat "kelas … sebelumnya diampu …, sekarang dilepas" */
function teksDilepas(d) {
  if (!d || !d.length) return '';
  return ' ' + d.map(function (x) { return x.nama + ' tidak lagi menjadi wali ' + x.kelas; }).join(', ') + '.';
}
/* ---------- [REV 2026-12-30] v1.8 K2: Atur Wali Kelas (tahun pelajaran baru) ----------
 * Semua kelas dalam satu layar. Bawaan: wali tetap. "Ikut naik": wali kelas 7 & 8 naik bersama siswanya, wali kelas 9 → kelas 7 huruf sama.
 * Memilih guru yang sudah dipilih di kelas lain = keduanya ditukar. Guru Mapel terpilih jadi Wali Kelas; wali tanpa kelas jadi Guru Mapel. */
function formAturWali(kelas, peng) {
  var urut = function (a, b) { return String(a).localeCompare(String(b), 'id', { numeric: true }); };
  var aktif = (kelas || []).filter(function (k) { return k.aktif; }).sort(function (a, b) { return urut(a.kode, b.kode); });
  if (!aktif.length) return toast('Belum ada kelas aktif.', 'peringatan');
  var info = {}; (peng || []).forEach(function (u) { info[u.email] = u; });
  var awal = {}, baru = {}, catat = {};
  aktif.forEach(function (k) { awal[k.kode] = k.wali_email || ''; baru[k.kode] = awal[k.kode]; if (k.wali_email && !info[k.wali_email]) info[k.wali_email] = { email: k.wali_email, nama: k.wali_nama || k.wali_email, peran: '', status: 'Aktif' }; });
  var waliKelasNonaktif = {}; (kelas || []).forEach(function (k) { if (!k.aktif && k.wali_email) waliKelasNonaktif[k.wali_email] = 1; });
  var calon = Object.keys(info).map(function (e) { return info[e]; }).filter(function (u) { return u.status === 'Aktif' && u.peran !== 'Admin'; });
  var grup = [['Wali Kelas', calon.filter(function (u) { return u.peran === 'Wali Kelas'; })], ['Guru Mapel', calon.filter(function (u) { return u.peran === 'Guru Mapel'; })], ['Lainnya', calon.filter(function (u) { return u.peran !== 'Wali Kelas' && u.peran !== 'Guru Mapel'; })]];
  grup.forEach(function (g) { g[1].sort(function (a, b) { return urut(a.nama, b.nama); }); });
  var nama = function (e) { return e ? (info[e] ? info[e].nama : e) : ''; };
  var opsi = function (v) {
    return '<option value="">— Belum diatur —</option>' + grup.filter(function (g) { return g[1].length; }).map(function (g) {
      return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (u) { return '<option value="' + esc(u.email) + '"' + (u.email === v ? ' selected' : '') + '>' + esc(u.nama) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  };
  var m = Modal.buka({ judul: 'Atur Wali Kelas', lebar: true, tanpaFokus: true, tetap: true,
    isi: '<p class="bantu" style="margin:0 0 14px">Pilih wali untuk setiap kelas. Bawaan: wali tetap. Memilih guru yang sudah dipilih di kelas lain akan menukar keduanya.</p>' +
      '<div class="aw-alat"><button class="tbl garis kecil" data-aw-aksi="naik">' + ikon('upgrade', 'k') + ' Wali ikut naik bersama siswa</button><button class="tbl hantu kecil" data-aw-aksi="ulang">' + ikon('undo', 'k') + ' Kembalikan seperti sekarang</button></div>' +
      '<div class="aw-daftar" id="awDaftar"></div><div class="aw-ringkas" id="awRingkas"></div>',
    kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" data-aw-simpan>' + ikon('check', 'k') + ' Simpan wali kelas</button>' });
  function gambar() {
    $('#awDaftar', m).innerHTML = aktif.map(function (k) {
      var ubah = baru[k.kode] !== awal[k.kode];
      return '<div class="aw-baris' + (ubah ? ' berubah' : '') + '"><div class="aw-kelas"><b>' + esc(k.kode) + '</b><small>' + k.siswa + ' siswa</small></div>' +
        '<div class="aw-lama"><small>Sekarang</small><span>' + (awal[k.kode] ? esc(nama(awal[k.kode])) : '<i class="redup">Belum diatur</i>') + '</span></div><span class="nk-panah" aria-hidden="true">→</span>' +
        '<div class="aw-baru"><select class="inp kecil-inp" data-aw="' + esc(k.kode) + '" aria-label="Wali baru kelas ' + esc(k.kode) + '">' + opsi(baru[k.kode]) + '</select>' + (catat[k.kode] && ubah ? '<small class="aw-catat">' + esc(catat[k.kode]) + '</small>' : '') + '</div></div>';
    }).join('');
    ringkas();
  }
  function hitung() {
    var berubah = aktif.filter(function (k) { return baru[k.kode] !== awal[k.kode]; }).map(function (k) { return k.kode; });
    var pegang = {}; aktif.forEach(function (k) { if (baru[k.kode]) (pegang[baru[k.kode]] = pegang[baru[k.kode]] || []).push(k.kode); });
    var disentuh = {}; berubah.forEach(function (k) { if (awal[k]) disentuh[awal[k]] = 1; if (baru[k]) disentuh[baru[k]] = 1; });
    var jadiWali = [], jadiGuru = [];
    Object.keys(disentuh).forEach(function (e) {
      var u = info[e]; if (!u) return; var punya = !!pegang[e] || !!waliKelasNonaktif[e];
      if (punya && u.peran === 'Guru Mapel') jadiWali.push(u.nama); else if (!punya && u.peran === 'Wali Kelas') jadiGuru.push(u.nama);
    });
    return { berubah: berubah, kosong: aktif.filter(function (k) { return !baru[k.kode]; }).map(function (k) { return k.kode; }),
      ganda: Object.keys(pegang).filter(function (e) { return pegang[e].length > 1; }).map(function (e) { return nama(e) + ' (' + pegang[e].join(', ') + ')'; }), jadiWali: jadiWali, jadiGuru: jadiGuru };
  }
  function ringkas() {
    var h = hitung();
    $('#awRingkas', m).innerHTML = '<div class="nk-ringkas" style="margin-top:0"><span class="lencana l-biru">' + h.berubah.length + ' kelas berganti wali</span>' + (h.kosong.length ? '<span class="lencana l-kuning">' + h.kosong.length + ' kelas belum punya wali</span>' : '') + '</div>' +
      (h.jadiWali.length ? '<p class="aw-info">' + ikon('person_add', 'k') + '<span>Menjadi Wali Kelas: <b>' + h.jadiWali.map(esc).join(', ') + '</b></span></p>' : '') +
      (h.jadiGuru.length ? '<p class="aw-info">' + ikon('person', 'k') + '<span>Tidak lagi memegang kelas, menjadi Guru Mapel: <b>' + h.jadiGuru.map(esc).join(', ') + '</b></span></p>' : '') +
      (h.ganda.length ? '<p class="aw-info peringatan">' + ikon('warning', 'k') + '<span>Menjadi wali lebih dari satu kelas: ' + h.ganda.map(esc).join('; ') + '</span></p>' : '');
    $('[data-aw-simpan]', m).disabled = !h.berubah.length;
  }
  m.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute('data-aw')) return;
    var k = t.getAttribute('data-aw'), sebelumnya = baru[k], v = t.value; catat = {};
    if (v) { var lain = aktif.map(function (x) { return x.kode; }).filter(function (x) { return x !== k && baru[x] === v; }); if (lain.length === 1) { baru[lain[0]] = sebelumnya; catat[lain[0]] = 'Ditukar dengan ' + k; catat[k] = 'Ditukar dengan ' + lain[0]; } }
    baru[k] = v; gambar();
  });
  m.addEventListener('click', function (e) {
    var b = e.target.closest('[data-aw-aksi]'); if (!b) return; catat = {};
    if (b.getAttribute('data-aw-aksi') === 'ulang') aktif.forEach(function (k) { baru[k.kode] = awal[k.kode]; });
    else aktif.forEach(function (k) {
      var x = String(k.kode).match(/^(\d+)(.*)$/); if (!x) return;
      var t = Number(x[1]), asal = (t <= 7 ? 9 : t - 1) + x[2];
      baru[k.kode] = awal[asal] !== undefined ? awal[asal] : '';
      if (awal[asal] !== undefined && baru[k.kode]) catat[k.kode] = 'Dari ' + asal;
    });
    gambar();
  });
  $('[data-aw-simpan]', m).onclick = function () {
    var btn = this, h = hitung(), peta = {}; h.berubah.forEach(function (k) { peta[k] = baru[k]; });
    if (!h.berubah.length) return;
    btn.classList.add('sibuk');
    T('wali.atur', { peta: peta }, { sesudah: [['kelas.list', {}], ['pengguna.list', {}]] }).then(function (r) {
      Modal.tutup(); Router.tampilkan({ diam: true });
      toast('Wali kelas diperbarui untuk ' + r.berubah + ' kelas.' + (r.jadiWali.length ? ' Menjadi Wali Kelas: ' + r.jadiWali.join(', ') + '.' : '') + (r.jadiGuru.length ? ' Menjadi Guru Mapel: ' + r.jadiGuru.join(', ') + '.' : ''), 'sukses', 9000);
    }).catch(function (e) { btn.classList.remove('sibuk'); galatKeToast(e); });
  };
  gambar();
}
/* ---------- Kenaikan kelas & kelulusan (v1.3): peta per kelas + pengecualian per siswa ---------- */
function formNaikKelas(semua, daftarKelas) {
  var aktif = semua.filter(function (s) { return s.status === 'Aktif'; }), ta = Sesi.boot.branding.tahunAjaran || '', y = Number(String(ta).slice(0, 4)) || new Date().getFullYear();
  var taBaru = (y + 1) + '/' + (y + 2), perKelas = {};
  aktif.forEach(function (s) { (perKelas[s.kelas] = perKelas[s.kelas] || []).push(s); });
  var kodeKelas = Object.keys(perKelas).sort(function (a, b) { var ta2 = (a.match(/^\d+/) || [0])[0], tb = (b.match(/^\d+/) || [0])[0]; return ta2 - tb || a.localeCompare(b); });
  if (!kodeKelas.length) return toast('Tidak ada siswa aktif.', 'peringatan');
  var bawaan = function (k) { var t = Number((k.match(/^\d+/) || [0])[0]); return !t ? k : t >= 9 ? 'Lulus' : k.replace(/^\d+/, String(t + 1)); };
  var peta = {}, khusus = {}, pilihKelas = kodeKelas[0];
  kodeKelas.forEach(function (k) { peta[k] = bawaan(k); });
  var semuaKode = {}; (daftarKelas || []).forEach(function (k) { semuaKode[k.kode] = 1; }); kodeKelas.forEach(function (k) { semuaKode[k] = 1; var b = bawaan(k); if (b !== 'Lulus') semuaKode[b] = 1; });
  var opsiKelas = Object.keys(semuaKode).filter(function (k) { return /^[789]/.test(k); }).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); });
  var normKe = function (v) { v = String(v || '').trim(); if (/^lulus$/i.test(v)) return 'Lulus'; var s = v.toUpperCase().replace(/KELAS/g, '').replace(/[\s\-_.\/]/g, ''), m = s.match(/^(VIII|VII|IX)(.*)$/); if (m) s = { VII: '7', VIII: '8', IX: '9' }[m[1]] + m[2]; return s; };
  var tujuanSiswa = function (s) { return khusus[s.nis] && khusus[s.nis].ke ? khusus[s.nis].ke : peta[s.kelas]; };
  var m = Modal.buka({ judul: 'Kenaikan Kelas & Kelulusan', lebar: true, tanpaFokus: true, tetap: true,
    isi: '<p class="bantu" style="margin:0 0 16px">Tahun pelajaran <b>' + esc(ta) + '</b> → <b>' + esc(taBaru) + '</b>. Lakukan sekali di akhir tahun pelajaran. Riwayat poin semua siswa tetap tersimpan.</p>' +
      '<datalist id="dlKelasNaik">' + opsiKelas.concat(['Lulus']).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>' +
      '<h3 class="nk-judul">1. Tujuan per kelas</h3><p class="bantu" style="margin:0 0 10px">Bawaan: 7→8, 8→9 (huruf rombel tetap), kelas 9 → Lulus. Ubah bila perlu, mis. 7A → 8C.</p><div class="nk-peta">' +
      kodeKelas.map(function (k) { return '<label class="nk-k"><span><b>' + esc(k) + '</b><small>' + perKelas[k].length + ' siswa</small></span><span class="nk-panah">→</span><input class="inp" list="dlKelasNaik" data-peta="' + esc(k) + '" value="' + esc(peta[k]) + '" aria-label="Tujuan kelas ' + esc(k) + '"></label>'; }).join('') + '</div>' +
      '<h3 class="nk-judul">2. Pengecualian per siswa <span class="lencana l-biru" id="nkJumlahKhusus">0 siswa</span></h3><p class="bantu" style="margin:0 0 10px">Pilih kelas, lalu atur siswa yang tidak naik, pindah rombel, atau tidak lulus. Siswa lain mengikuti tujuan kelasnya.</p>' +
      '<div class="baris" style="margin-bottom:10px"><div class="field"><label for="nkKelas">Kelas</label><select class="inp" id="nkKelas">' + kodeKelas.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="nkCari">Cari nama</label><input class="inp" id="nkCari" placeholder="Ketik nama siswa…" autocomplete="off"></div></div><div id="nkSiswa"></div>' +
      '<h3 class="nk-judul">3. Keterangan kelulusan</h3><div class="field"><input class="inp" id="nkKetLulus" value="Lulus Tahun Pelajaran ' + esc(ta) + '" maxlength="200" aria-label="Keterangan kelulusan"><span class="bantu">Dipakai untuk semua siswa yang lulus, kecuali yang diberi keterangan sendiri di atas. Lulusan langsung masuk ke Pengaturan → Arsip &amp; Cadangan → Arsip Lulusan.</span></div>' +
      '<div class="nk-ringkas" id="nkRingkas"></div>' +
      '<div class="field" style="margin-top:12px"><label for="nkKonf">Ketik <b>NAIK KELAS</b> untuk memproses</label><input class="inp" id="nkKonf" autocomplete="off" placeholder="NAIK KELAS"></div>',
    kaki: '<button class="tbl garis" data-tutup>Batal</button><button class="tbl" data-proses>' + ikon('upgrade') + ' Proses Kenaikan Kelas</button>' });
  function ringkas() {
    var n = { naik: 0, tidak: 0, lulus: 0 };
    aktif.forEach(function (s) { var ke = tujuanSiswa(s), t0 = Number((s.kelas.match(/^\d+/) || [0])[0]), t1 = Number((String(ke).match(/^\d+/) || [0])[0]); if (ke === 'Lulus') n.lulus++; else if (t1 > t0) n.naik++; else n.tidak++; });
    $('#nkRingkas', m).innerHTML = '<span class="lencana l-biru">' + n.naik + ' naik kelas</span><span class="lencana l-kuning">' + n.tidak + ' tidak naik / tetap</span><span class="lencana l-hijau">' + n.lulus + ' lulus</span>';
    $('#nkJumlahKhusus', m).textContent = Object.keys(khusus).length + ' siswa';
  }
  function gambarSiswa() {
    var q = String($('#nkCari', m).value || '').toLowerCase(), daftar = (q ? aktif.filter(function (s) { return String(s.nama).toLowerCase().indexOf(q) > -1; }) : perKelas[pilihKelas] || []).slice(0, 80);
    $('#nkSiswa', m).innerHTML = daftar.length ? '<div class="tabel-bungkus nk-tabel"><table class="tabel"><thead><tr><th>Nama Siswa</th><th>Kelas</th><th>Poin</th><th>Tujuan</th><th>Keterangan</th></tr></thead><tbody>' + daftar.map(function (s) {
      var k = khusus[s.nis] || {}, ke = k.ke || '', ikut = peta[s.kelas];
      var opsi = '<option value="">Ikut kelas (→ ' + esc(ikut) + ')</option><option value="' + esc(s.kelas) + '"' + (ke === s.kelas ? ' selected' : '') + '>Tidak naik (tetap ' + esc(s.kelas) + ')</option>' +
        opsiKelas.filter(function (o) { return o !== s.kelas; }).map(function (o) { return '<option value="' + esc(o) + '"' + (ke === o ? ' selected' : '') + '>Ke ' + esc(o) + '</option>'; }).join('') + '<option value="Lulus"' + (ke === 'Lulus' ? ' selected' : '') + '>Lulus</option>';
      return '<tr' + (k.ke ? ' class="baris-pilih"' : '') + '><td>' + esc(s.nama) + '<br><small class="redup">' + esc(s.nis) + '</small></td><td>' + esc(s.kelas) + '</td><td>' + s.poin + '</td><td><select class="inp kecil-inp" data-ke="' + esc(s.nis) + '">' + opsi + '</select></td>' +
        '<td><input class="inp kecil-inp" data-ket="' + esc(s.nis) + '" value="' + esc(k.ket || '') + '" maxlength="200" placeholder="opsional"></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="bantu">Tidak ada siswa.</p>';
  }
  $('#nkKelas', m).onchange = function () { pilihKelas = this.value; $('#nkCari', m).value = ''; gambarSiswa(); };
  $('#nkCari', m).oninput = gambarSiswa;
  m.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-peta')) { var v = normKe(t.value); peta[t.getAttribute('data-peta')] = v || t.getAttribute('data-peta'); ringkas(); }
    if (t.hasAttribute('data-ket')) { var n = t.getAttribute('data-ket'), k = khusus[n] || {}; k.ket = t.value; if (!k.ke && !k.ket) delete khusus[n]; else khusus[n] = k; ringkas(); }
  });
  m.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute('data-ke')) return;
    var n = t.getAttribute('data-ke'), k = khusus[n] || {}; k.ke = t.value; if (!k.ke && !k.ket) delete khusus[n]; else khusus[n] = k;
    t.closest('tr').classList.toggle('baris-pilih', !!k.ke); ringkas();
  });
  $('[data-proses]', m).onclick = function () {
    var btn = this, salah = Object.keys(peta).filter(function (k) { var v = peta[k]; return v !== 'Lulus' && v !== k && !/^[789][A-Z0-9]*$/.test(v); });
    if (salah.length) return toast('Tujuan kelas ' + salah.join(', ') + ' tidak dikenali. Contoh: 8A atau Lulus.', 'galat', 6000);
    if ($('#nkKonf', m).value.trim().toUpperCase() !== 'NAIK KELAS') { toast('Ketik NAIK KELAS untuk memproses.', 'galat'); $('#nkKonf', m).focus(); return; }
    var kirim = {}; Object.keys(khusus).forEach(function (n) { kirim[n] = { ke: khusus[n].ke || '', ket: khusus[n].ket || '' }; });
    btn.classList.add('sibuk');
    T('siswa.naikKelas', { konfirmasi: 'NAIK KELAS', peta: peta, khusus: kirim, ketLulus: $('#nkKetLulus', m).value }, { sesudah: [['kelas.list', {}], ['siswa.list', {}]], batasMs: 120000 }).then(function (x) {
      Modal.tutup(); Router.tampilkan({ diam: true });
      toast(x.naik + ' siswa naik kelas, ' + x.tidakNaik + ' tidak naik, ' + x.lulus + ' lulus.' + (x.lulus ? ' Lulusan ada di Pengaturan → Arsip & Cadangan.' : ''), 'sukses', 8000);
      if (Sesi.me.peran === 'Admin') Modal.konfirmasi('Kenaikan kelas selesai', 'Lanjut atur wali kelas untuk tahun pelajaran baru? Bisa juga nanti dari Pengaturan → Kelas.', { ya: 'Atur Wali Kelas' })   // v1.8 K2
        .then(function (ya) { if (ya) Promise.all([Q('kelas.list', {}, { paksa: true }), Q('pengguna.list', {}, { paksa: true })]).then(function (h) { formAturWali(h[0], h[1]); }).catch(galatKeToast); });
    }).catch(function (e) { btn.classList.remove('sibuk'); galatKeToast(e); });
  };
  gambarSiswa(); ringkas();
}
/* v1.6: pendaftaran akun mandiri dari halaman masuk */
function kartuDaftarUmum(n) {
  return '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('person_add') + 'Pendaftaran akun</h2><p>Guru dan staf bisa mendaftar sendiri dari halaman masuk. Akun baru aktif setelah Admin menyetujuinya di tab Pengguna.</p></div></div><div class="form">' +
    '<div class="baris"><div class="field"><label for="u_PENDAFTARAN_AKTIF">Tombol "Daftar" di halaman masuk</label><select class="inp" id="u_PENDAFTARAN_AKTIF" data-k="PENDAFTARAN_AKTIF"><option value="Ya"' + (n.PENDAFTARAN_AKTIF !== 'Tidak' ? ' selected' : '') + '>Tampilkan — pendaftaran dibuka</option><option value="Tidak"' + (n.PENDAFTARAN_AKTIF === 'Tidak' ? ' selected' : '') + '>Sembunyikan — hanya Admin yang menambah akun</option></select></div></div></div></section>';
}
/* v1.4: pengaturan Mode Piket di tab Pengaturan Umum */
function kartuPiketUmum(aturan, n, p) {
  var dipilih = String(n.ATURAN_PIKET || '').split(/[,;\s]+/).filter(String), oto = !dipilih.length, cek = oto ? (p.piketOtomatis || []) : dipilih;
  var aktif = aturan.filter(function (a) { return a.aktif; }).sort(function (a, b) { return (a.jenis === b.jenis ? 0 : a.jenis === 'Pelanggaran' ? -1 : 1) || String(a.kategori).localeCompare(String(b.kategori)) || String(a.kode).localeCompare(String(b.kode)); });
  var grup = {}; aktif.forEach(function (a) { var g = a.jenis + ' · ' + (a.kategori || 'Umum'); (grup[g] = grup[g] || []).push(a); });
  return '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('door_front') + 'Mode Piket</h2><p>Input cepat pelanggaran ringan oleh semua guru saat piket (terlambat, seragam, atribut).</p></div></div><div class="form">' +
    '<div class="baris"><div class="field"><label for="u_PIKET_KONFIRMASI">Status catatan Mode Piket</label><select class="inp" id="u_PIKET_KONFIRMASI" data-k="PIKET_KONFIRMASI"><option value="Ya"' + (n.PIKET_KONFIRMASI !== 'Tidak' ? ' selected' : '') + '>Langsung terkonfirmasi (poin langsung berubah)</option><option value="Tidak"' + (n.PIKET_KONFIRMASI === 'Tidak' ? ' selected' : '') + '>Menjadi usulan, dikonfirmasi Kesiswaan/BK</option></select><span class="bantu">Admin, Kesiswaan, dan BK selalu langsung terkonfirmasi.</span></div></div>' +
    '<input type="hidden" id="u_ATURAN_PIKET" data-k="ATURAN_PIKET" value="' + esc(n.ATURAN_PIKET || '') + '">' +
    '<div class="field"><span class="label">Aturan yang muncul di Mode Piket</span><details class="pilih-piket"><summary>Pilih aturan · <span id="nCekPiket">' + (oto ? 'otomatis (' + cek.length + ')' : cek.length + ' dipilih') + '</span></summary>' +
    '<div class="cek-piket" id="cekPiket">' + Object.keys(grup).map(function (g) { return '<div class="grup">' + esc(g) + '</div>' + grup[g].map(function (a) { return '<label class="centang"><input type="checkbox" value="' + esc(a.kode) + '" data-change="cekPiket"' + (cek.indexOf(a.kode) > -1 ? ' checked' : '') + '> ' + esc(a.nama) + ' <small class="redup">' + esc(a.kode) + ' · ' + bertanda(a.poin) + '</small></label>'; }).join(''); }).join('') + '</div>' +
    '<button type="button" class="tbl mini garis" data-aksi="piketOtomatis" style="margin-top:10px">' + ikon('refresh', 'k') + ' Kembalikan pilihan otomatis</button></details>' +
    '<span class="bantu">Otomatis = pelanggaran ringan (maks. −5) kategori kehadiran, ketepatan waktu, seragam, dan penampilan.</span></div></div></section>';
}
function tabUmum(ctx, st, h) {
  var p = h[1], n = p.nilai;
  var f = function (k, lbl, bantu, tipe) { return '<div class="field"><label for="u_' + k + '">' + lbl + '</label><input class="inp" id="u_' + k + '" data-k="' + k + '" type="' + (tipe || 'text') + '" value="' + esc(n[k]) + '">' + (bantu ? '<span class="bantu">' + bantu + '</span>' : '') + '</div>'; };
  $('#isiTab', ctx.el).innerHTML = '<form class="form" data-submit="simpanUmum" id="fUmum"><section class="kartu"><div class="kartu-kepala"><h2>' + ikon('school') + 'Identitas Sekolah & Kop Surat</h2></div><div class="form">' +
    '<div class="baris">' + f('NAMA_SEKOLAH', 'Nama sekolah') + f('KOTA', 'Kota') + '</div>' + f('ALAMAT_SEKOLAH', 'Alamat lengkap') +
    '<div class="baris">' + f('KOP_BARIS_1', 'Kop baris 1') + f('KOP_BARIS_2', 'Kop baris 2') + '</div>' +
    '<div class="baris r3">' + f('TAHUN_AJARAN', 'Tahun ajaran', 'Kosong = otomatis (' + esc(p.tahunAjaranEfektif) + ')') + f('KEPALA_SEKOLAH', 'Kepala sekolah') + f('NIP_KEPALA', 'NIP kepala sekolah') + '</div></div></section>' +
    '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('tune') + 'Poin & Batas Rekomendasi</h2></div><div class="baris r3">' + f('POIN_AWAL', 'Poin awal siswa baru', '', 'number') + f('BATAS_WALI', 'Batas panggil Wali Kelas', 'Poin di bawah angka ini', 'number') + f('BATAS_BK', 'Batas panggil BK & Kesiswaan', 'Harus lebih kecil dari batas wali', 'number') + '</div></section>' +
    '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('mail') + 'Surat Panggilan</h2>' + (p.template ? '<a class="tbl kecil garis" target="_blank" rel="noopener" href="' + esc(p.template.url) + '">' + ikon('open_in_new', 'k') + ' Buka template ' + (p.template.kustom ? 'unggahan' : 'bawaan') + '</a>' : '') + '</div><div class="form"><div class="baris">' + f('FORMAT_NOMOR', 'Format nomor surat', '{urut} = nomor urut per tahun · {tahun} · {bulan} (romawi)') + f('FRONTEND_URL', 'Alamat situs SIAPIN', 'Untuk QR verifikasi. Terisi otomatis.') + '</div><div class="baris">' + f('TEMPAT_PANGGILAN', 'Tempat pertemuan bawaan') + f('PUKUL_PANGGILAN', 'Jam pertemuan bawaan') + '</div></div></section>' +
    kartuDaftarUmum(n) + kartuPiketUmum(h[0] || [], n, p) +
    '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('summarize') + 'Laporan Bulanan Kepala Sekolah</h2><p>PDF ringkasan per kelas dikirim ke email kepala sekolah. Laporan juga bisa dibuat kapan saja dari menu Rekap.</p></div></div><div class="baris">' +
    f('EMAIL_KEPALA', 'Email kepala sekolah', 'Penerima laporan bulanan', 'email') +
    '<div class="field"><label for="u_LAPORAN_OTOMATIS">Kirim otomatis tiap tanggal 1</label><select class="inp" id="u_LAPORAN_OTOMATIS" data-k="LAPORAN_OTOMATIS"><option value="Ya"' + (n.LAPORAN_OTOMATIS !== 'Tidak' ? ' selected' : '') + '>Ya, kirim laporan bulan lalu (±06.00)</option><option value="Tidak"' + (n.LAPORAN_OTOMATIS === 'Tidak' ? ' selected' : '') + '>Tidak, buat manual saja</option></select></div></div>' +
    '<div class="kaki-form" style="margin-top:22px"><p>Perubahan berlaku untuk seluruh pengguna.</p><button class="tbl" type="submit">' + ikon('check') + ' Simpan Pengaturan</button></div></section></form>' +
    '<section class="kartu jarak"><div class="kartu-kepala"><h2>' + ikon('settings') + 'Pemeliharaan Data</h2></div><div style="display:flex;gap:12px;flex-wrap:wrap">' +
    '<button class="tbl garis" data-aksi="hitungUlang">' + ikon('sync') + ' Hitung ulang poin semua siswa</button><button class="tbl garis" data-aksi="segarkan">' + ikon('refresh') + ' Segarkan data dari Sheets</button>' +
    (p.keamanan.spreadsheetUrl ? '<a class="tbl garis" target="_blank" rel="noopener" href="' + esc(p.keamanan.spreadsheetUrl) + '">' + ikon('table_view') + ' Buka Spreadsheet</a>' : '') + (p.keamanan.folderUrl ? '<a class="tbl garis" target="_blank" rel="noopener" href="' + esc(p.keamanan.folderUrl) + '">' + ikon('open_in_new') + ' Folder Drive</a>' : '') +
    '</div><p class="bantu" style="margin-top:12px">Perubahan yang Anda buat langsung di Google Sheets dikenali otomatis dalam beberapa detik. Bila data di aplikasi belum sesuai, klik "Segarkan data dari Sheets". SIAPIN v' + esc(p.versi) + '.</p></section>';
  ctx.aksi('cekPiket', function () {
    var kode = $$('#cekPiket input:checked', ctx.el).map(function (i) { return i.value; });
    $('#u_ATURAN_PIKET', ctx.el).value = kode.join(', '); $('#nCekPiket', ctx.el).textContent = kode.length + ' dipilih';
  });
  ctx.aksi('piketOtomatis', function () {
    var oto = p.piketOtomatis || []; $$('#cekPiket input', ctx.el).forEach(function (i) { i.checked = oto.indexOf(i.value) > -1; });
    $('#u_ATURAN_PIKET', ctx.el).value = ''; $('#nCekPiket', ctx.el).textContent = 'otomatis (' + oto.length + ')';
  });
  ctx.aksi('simpanUmum', function (fm) {
    var nilai = {}; $$('[data-k]', fm).forEach(function (i) { nilai[i.getAttribute('data-k')] = i.value; });
    var t = $('button[type=submit]', fm); t.classList.add('sibuk');
    T('pengaturan.simpan', { nilai: nilai }, { sesudah: [['pengaturan.get', {}], ['auth.boot', {}]], lengkap: true }).then(function (res) { var b = res.sesudah && res.sesudah[1]; if (b && b.ok) Sesi.terapkanBoot(b.data); toast('Pengaturan disimpan.', 'sukses'); t.classList.remove('sibuk'); }).catch(function (e) { t.classList.remove('sibuk'); galatKeToast(e); });
  });
  ctx.aksi('hitungUlang', function (el) { el.classList.add('sibuk'); T('poin.hitungUlang', {}).then(function (r) { toast('Selesai: ' + r.diperbarui + ' siswa diperbarui.', 'sukses'); }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); }); });
  ctx.aksi('segarkan', function (el) { el.classList.add('sibuk'); T('data.segarkan', {}).then(function () { Data.hapusSemua(); toast('Data disegarkan dari Google Sheets.', 'sukses'); Router.tampilkan({ diam: true }); }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); }); });
}
/* ---------- Arsip tahun ajaran & cadangan Excel (v1.2) ---------- */
function tabArsip(ctx, st, h) {
  var a = h[1], L = h[2] || { grup: [] };
  $('#isiTab', ctx.el).innerHTML = kartuLulusan(L) + '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('download') + 'Cadangan Excel</h2><p>Unduh seluruh isi database (siswa, catatan, surat, pengguna, aturan, kelas, pengaturan, log, laporan) dalam satu berkas Excel, satu lembar per tabel.</p></div>' +
    '<button class="tbl" data-aksi="unduhCadangan">' + ikon('grid_on') + ' Unduh Cadangan (.xlsx)</button></div>' +
    '<p class="bantu">Demi keamanan, tabel kata sandi tidak ikut. Selain ini, salinan spreadsheet otomatis tetap dibuat tiap Minggu di folder Drive <b>Cadangan</b> (8 terakhir).</p></section>' +
    '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('inventory_2') + 'Arsip Tahun Ajaran</h2><p>Pindahkan catatan & log tahun ajaran yang sudah selesai ke spreadsheet arsip terpisah agar aplikasi tetap cepat. Poin siswa, grafik, dan rekam jejak tetap utuh.</p></div>' +
    '<span class="lencana l-biru" style="height:auto;padding:6px 14px">' + angka(a.catatanUtama) + ' catatan di database utama</span></div>' +
    (a.calon.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tahun Ajaran</th><th>Catatan</th><th>Terkonfirmasi</th><th>Usulan belum dikonfirmasi</th><th>Siswa</th><th class="kanan">Aksi</th></tr></thead><tbody>' + a.calon.map(function (c) {
      return '<tr><td><b>' + esc(c.ta) + '</b>' + (c.sudahAda ? '<br><small class="redup">sebagian sudah diarsipkan</small>' : '') + '</td><td>' + angka(c.catatan) + '</td><td>' + angka(c.terkonfirmasi) + '</td><td>' + (c.usulan ? '<span class="angka-min">' + angka(c.usulan) + '</span>' : '0') + '</td><td>' + angka(c.siswa) + '</td>' +
        '<td class="kanan"><button class="tbl kecil" data-aksi="arsipkan" data-ta="' + esc(c.ta) + '">' + ikon('inventory_2', 'k') + ' Arsipkan</button></td></tr>';
    }).join('') + '</tbody></table></div>'
      : kosong('Belum ada yang perlu diarsipkan', 'Semua catatan di database utama berasal dari tahun ajaran berjalan (' + esc(a.taBerjalan) + '). Arsip bisa dilakukan setelah tahun ajaran berganti.', 'inventory_2')) +
    '<p class="bantu" style="margin-top:12px">Lakukan saat aplikasi sepi (mis. awal Juli setelah kenaikan kelas). Sebelum mengarsip, unduh cadangan Excel di atas.</p></section>' +
    (a.arsip.length ? '<section class="kartu"><div class="kartu-kepala"><h2>' + ikon('folder_open') + 'Arsip yang Sudah Dibuat</h2></div><div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tahun Ajaran</th><th>Catatan</th><th>Log</th><th>Diarsipkan</th><th class="kanan">Spreadsheet</th></tr></thead><tbody>' + a.arsip.map(function (x) {
      return '<tr><td><b>' + esc(x.ta) + '</b></td><td>' + angka(x.catatan) + '</td><td>' + angka(x.log) + '</td><td><small>' + esc(x.dibuat_at) + '<br><span class="redup">' + esc(x.oleh) + '</span></small></td><td class="kanan">' + (x.url ? '<a class="tbl kecil garis" target="_blank" rel="noopener" href="' + esc(x.url) + '">' + ikon('open_in_new', 'k') + ' Buka</a>' : '-') + '</td></tr>';
    }).join('') + '</tbody></table></div></section>' : '');
  aksiLulusan(ctx, L);
  ctx.aksi('unduhCadangan', function (el) {
    el.classList.add('sibuk'); toast('Menyiapkan cadangan…', 'info');
    Promise.all([API.panggil('cadangan.data', {}, { batasMs: 120000 }), muatSkrip('js/vendor/xlsx.mini.min.js')]).then(function (h) {
      var d = h[0], wb = XLSX.utils.book_new();
      var info = XLSX.utils.aoa_to_sheet([['Cadangan SIAPIN'], ['Sekolah', d.sekolah], ['Dibuat', d.dibuat], ['Versi aplikasi', d.versi], [], ['Tabel', 'Jumlah baris']].concat(d.tabel.map(function (t) { return [t.nama, t.baris.length]; })));
      info['!cols'] = [{ wch: 22 }, { wch: 40 }]; XLSX.utils.book_append_sheet(wb, info, 'Info');
      d.tabel.forEach(function (t) {
        var ws = XLSX.utils.aoa_to_sheet([t.kolom].concat(t.baris.map(function (b) { return b.map(function (v) { return typeof v === 'string' && v.length > 32000 ? v.slice(0, 32000) : v; }); })));
        ws['!cols'] = t.kolom.map(function (k) { return { wch: /nama|keterangan|detail|hasil|kesepakatan|aturan/.test(k) ? 30 : 14 }; });
        XLSX.utils.book_append_sheet(wb, ws, t.nama.slice(0, 31));
      });
      XLSX.writeFile(wb, 'Cadangan SIAPIN ' + d.tanggal + '.xlsx');
      toast('Cadangan diunduh (' + d.tabel.length + ' tabel).', 'sukses');
    }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); });
  });
  ctx.aksi('arsipkan', function (el) {
    var ta = el.getAttribute('data-ta'), c = a.calon.filter(function (x) { return x.ta === ta; })[0];
    Modal.konfirmasi('Arsipkan tahun ajaran ' + esc(ta) + '?',
      '<b>' + angka(c.catatan) + ' catatan</b> dan log tahun itu dipindah ke spreadsheet <i>SIAPIN Arsip TA ' + esc(ta.replace('/', '-')) + '</i> di folder Drive <b>Arsip Tahun Ajaran</b>. Poin, grafik, dan rekam jejak siswa tetap utuh; rincian catatan lama tetap bisa dibuka dari halaman detail siswa.' +
      (c.usulan ? '<br><br><b style="color:var(--merah)">' + angka(c.usulan) + ' usulan belum dikonfirmasi ikut diarsipkan</b> dan tidak akan mengubah poin. Konfirmasi dulu bila perlu.' : '') +
      '<br><br>Ketik <b>ARSIP</b> untuk melanjutkan:', { ya: 'Arsipkan', isiTambah: '<input class="inp" id="kArsip" autocomplete="off" placeholder="ARSIP" style="margin-top:10px">', ambil: function (m) { var v = $('#kArsip', m).value.trim(); if (v.toUpperCase() !== 'ARSIP') { toast('Ketik ARSIP untuk melanjutkan.', 'galat'); return null; } return v; } })
      .then(function (v) {
        if (!v) return; el.classList.add('sibuk'); toast('Mengarsipkan ' + ta + '… (bisa 1–2 menit)', 'info', 8000);
        T('arsip.jalankan', { ta: ta, konfirmasi: v }, { sesudah: [['arsip.info', {}]], batasMs: 360000 }).then(function (r) {
          toast('Arsip ' + r.ta + ' selesai: ' + angka(r.catatan) + ' catatan & ' + angka(r.log) + ' log dipindah.', 'sukses', 7000); Router.tampilkan({ diam: true });
        }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
      });
  });
}
/* ---------- Arsip lulusan (v1.3) ---------- */
function kartuLulusan(L) {
  return '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('school') + 'Arsip Lulusan</h2><p>Siswa yang dinyatakan Lulus lewat Kenaikan Kelas (Pengaturan → Kelas) masuk ke sini per tahun pelajaran. Unduh rekapnya, lalu pilih <b>Simpan ke Drive</b> (data tetap di database) atau <b>Hapus dari Database</b> agar database tidak penuh.</p></div></div>' +
    (L.grup.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Tahun Lulus</th><th>Siswa</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' + L.grup.map(function (g) {
      var dihapus = !g.jumlah && g.dihapus_at;
      var status = dihapus ? lencana('Dihapus dari database', 'abu') + '<br><small class="redup">' + angka(g.terhapus) + ' siswa · ' + esc(g.dihapus_at) + '</small>'
        : lencana('Di database', 'biru') + (g.driveUrl ? '<br><small class="redup">Rekap tersimpan di Drive · ' + esc(g.disimpan_at) + '</small>' : '');
      return '<tr><td><b>' + esc(g.ta) + '</b>' + (g.kelas.length ? '<br><small class="redup">Kelas ' + esc(g.kelas.join(', ')) + '</small>' : '') + '</td><td>' + angka(g.jumlah || g.terhapus) + '</td><td>' + status + '</td>' +
        '<td class="kanan"><div class="aksi-lulus">' +
        (g.jumlah ? '<button class="tbl kecil hijau-garis" data-aksi="unduhLulusan" data-ta="' + esc(g.ta) + '">' + ikon('grid_on', 'k') + ' Unduh Rekap</button>' +
          '<button class="tbl kecil garis" data-aksi="simpanLulusan" data-ta="' + esc(g.ta) + '">' + ikon('cloud_upload', 'k') + (g.driveUrl ? ' Perbarui di Drive' : ' Simpan ke Drive') + '</button>' +
          '<button class="tbl kecil merah-garis" data-aksi="hapusLulusan" data-ta="' + esc(g.ta) + '" data-n="' + g.jumlah + '">' + ikon('delete', 'k') + ' Hapus dari Database</button>' : '') +
        (g.driveUrl ? '<a class="tbl kecil lembut" target="_blank" rel="noopener" href="' + esc(g.driveUrl) + '">' + ikon('open_in_new', 'k') + ' Buka di Drive</a>' : '') + '</div></td></tr>';
    }).join('') + '</tbody></table></div>'
      : kosong('Belum ada lulusan', 'Siswa kelas 9 masuk ke sini setelah diproses lewat Pengaturan → Kelas → Kenaikan Kelas.', 'school')) + '</section>';
}
function aksiLulusan(ctx, L) {
  ctx.aksi('unduhLulusan', function (el) {
    var ta = el.getAttribute('data-ta'); el.classList.add('sibuk');
    Promise.all([API.panggil('lulusan.data', { ta: ta }, { batasMs: 120000 }), muatSkrip('js/vendor/xlsx.mini.min.js')]).then(function (h) {
      var d = h[0], wb = XLSX.utils.book_new();
      var info = XLSX.utils.aoa_to_sheet([['Rekap Lulusan ' + d.ta], ['Sekolah', d.sekolah], ['Jumlah siswa', d.jumlah], ['Dibuat', d.dibuat]]); info['!cols'] = [{ wch: 18 }, { wch: 40 }];
      d.lembar.forEach(function (l) {
        var ws = XLSX.utils.aoa_to_sheet([l.kolom].concat(l.baris));
        ws['!cols'] = l.kolom.map(function (k) { return { wch: /Nama|Aturan|Keterangan|Hasil|Kesepakatan/.test(k) ? 32 : 14 }; });
        XLSX.utils.book_append_sheet(wb, ws, l.nama.slice(0, 31));
      });
      XLSX.utils.book_append_sheet(wb, info, 'Info');
      XLSX.writeFile(wb, 'Rekap Lulusan SIAPIN ' + d.ta.replace('/', '-') + '.xlsx');
      toast('Rekap ' + d.jumlah + ' lulusan diunduh.', 'sukses');
    }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); });
  });
  ctx.aksi('simpanLulusan', function (el) {
    var ta = el.getAttribute('data-ta'); el.classList.add('sibuk'); toast('Menyimpan rekap ke Google Drive…', 'info');
    T('lulusan.simpan', { ta: ta }, { sesudah: [['lulusan.info', {}]], batasMs: 180000 }).then(function (r) { toast('Rekap ' + r.jumlah + ' lulusan tersimpan di Drive (folder Arsip Lulusan).', 'sukses', 6000); Router.tampilkan({ diam: true, tetapGulir: true }); })
      .catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
  });
  ctx.aksi('hapusLulusan', function (el) {
    var ta = el.getAttribute('data-ta'), n = el.getAttribute('data-n');
    Modal.konfirmasi('Hapus lulusan ' + esc(ta) + ' dari database?', '<b>' + angka(n) + ' siswa lulusan</b> beserta catatan, surat panggilan, dan fotonya dihapus permanen dari database SIAPIN. Rekap lengkapnya disimpan otomatis ke Google Drive (folder <b>Arsip Lulusan</b>) sebelum dihapus. Sebaiknya unduh juga rekap Excel-nya.<br><br>Ketik <b>HAPUS</b> untuk melanjutkan:',
      { ya: 'Hapus dari database', bahaya: true, isiTambah: '<input class="inp" id="kHapusLulus" autocomplete="off" placeholder="HAPUS" style="margin-top:10px">', ambil: function (m) { var v = $('#kHapusLulus', m).value.trim(); if (v.toUpperCase() !== 'HAPUS') { toast('Ketik HAPUS untuk melanjutkan.', 'galat'); return null; } return v; } })
      .then(function (v) {
        if (!v) return; el.classList.add('sibuk'); toast('Menyimpan rekap ke Drive lalu menghapus… (bisa 1–2 menit)', 'info', 8000);
        T('lulusan.hapus', { ta: ta, konfirmasi: v }, { sesudah: [['lulusan.info', {}], ['arsip.info', {}]], batasMs: 360000 }).then(function (r) {
          toast(r.siswa + ' lulusan, ' + r.catatan + ' catatan, dan ' + r.surat + ' surat dihapus dari database. Rekap ada di Drive.', 'sukses', 8000); Router.tampilkan({ diam: true });
        }).catch(function (e) { el.classList.remove('sibuk'); galatKeToast(e); });
      });
  });
}
function tabKeamanan(ctx, st, h) {
  var k = h[1].keamanan;
  $('#isiTab', ctx.el).innerHTML = '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('admin_panel_settings') + 'Login Google</h2><p>Client ID dari Google Cloud Console (bukan rahasia). Tambahkan alamat situs ini di <b>Authorized JavaScript origins</b>.</p></div></div>' +
    '<div class="baris isi-tombol"><div class="field"><label for="cid">Google Client ID</label><input class="inp" id="cid" value="' + esc(k.googleClientId) + '" placeholder="1234567890-abc….apps.googleusercontent.com" spellcheck="false"></div><button class="tbl" data-aksi="simpanCid" style="height:52px">Simpan</button></div>' +
    '<p class="bantu" style="margin-top:10px">Origin situs ini: <code>' + esc(location.origin) + '</code> <button class="tbl mini lembut" data-aksi="salinOrigin">' + ikon('content_copy', 'k') + ' Salin</button></p></section>' +
    '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('shield') + 'Akses Darurat</h2><p>Akun cadangan (nama pengguna <code>darurat</code>) untuk masuk bila login Google bermasalah. Halaman masuknya: <code>#/darurat</code>. Ganti sandi awal dari log setup.</p></div></div>' +
    '<div class="baris isi-tombol"><div class="field"><label for="dBaru">Sandi darurat baru</label><input class="inp" id="dBaru" type="text" autocomplete="off" placeholder="minimal 12 karakter, huruf & angka"></div><button class="tbl" data-aksi="rotasiDarurat" style="height:52px">Ganti</button></div></section>' +
    '<section class="kartu"><div class="kartu-kepala"><div><h2>' + ikon('history') + 'Log Aktivitas</h2><p>150 aktivitas terakhir. Tidak memuat kata sandi atau token.</p></div><button class="tbl kecil garis" data-aksi="muatLog">' + ikon('refresh', 'k') + ' Muat</button></div><div id="isiLog"><p class="redup">Klik "Muat" untuk menampilkan log.</p></div></section>';
  ctx.aksi('simpanCid', function (el) { el.classList.add('sibuk'); var v = $('#cid').value.trim(); T('rahasia.simpan', { kunci: 'GOOGLE_CLIENT_ID', nilai: v || '__HAPUS__' }).then(function () { try { localStorage.removeItem('siapin_cfg'); } catch (e) { } toast('Client ID disimpan. Tombol Google aktif di halaman masuk.', 'sukses'); }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); }); });
  ctx.aksi('salinOrigin', function () { navigator.clipboard && navigator.clipboard.writeText(location.origin).then(function () { toast('Origin tersalin.', 'sukses'); }); });
  ctx.aksi('rotasiDarurat', function (el) { el.classList.add('sibuk'); T('darurat.rotasi', { baru: $('#dBaru').value }).then(function () { $('#dBaru').value = ''; toast('Sandi darurat diganti. Simpan di tempat aman.', 'sukses'); }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); }); });
  ctx.aksi('muatLog', function (el) {
    el.classList.add('sibuk');
    API.panggil('log.list', { limit: 150 }).then(function (rows) {
      $('#isiLog').innerHTML = rows.length ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Entitas</th><th>Detail</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(r.waktu) + '</td><td>' + esc(r.email) + '</td><td><code>' + esc(r.aksi) + '</code></td><td>' + esc(r.entitas) + '</td><td class="redup" style="max-width:320px;overflow-wrap:anywhere">' + esc(r.detail) + '</td></tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada log', '', 'history');
    }).catch(galatKeToast).then(function () { el.classList.remove('sibuk'); });
  });
}

/* =========================== CETAK (PDF via dialog cetak peramban) =========================== */
var Cetak = {
  buka: function (html, judul) {
    var c = $('#cetak'); c.innerHTML = html; document.body.classList.add('mencetak');
    var judulLama = document.title; if (judul) document.title = judul;
    var selesai = function () { document.body.classList.remove('mencetak'); c.innerHTML = ''; document.title = judulLama; window.removeEventListener('afterprint', selesai); };
    window.addEventListener('afterprint', selesai);
    setTimeout(function () { window.print(); setTimeout(function () { if (document.body.classList.contains('mencetak') && !matchMedia('print').matches) selesai(); }, 1500); }, 250);
  },
  kop: function () { return '<div class="kertas" style="padding:0"><div class="kop">' + Aset.img('logo', 'alt=""') + '<div><b>' + esc(namaSekolah().toUpperCase()) + '</b><small>SIAPIN — Sistem Aplikasi Positif dan Negatif</small></div></div></div>'; },
  rekap: function (kolom, rows, st, r) {
    var judul = 'Laporan Rekap ' + (st.mode === 'siswa' ? 'per Siswa' : st.mode === 'kelas' ? 'per Kelas' : 'per Angkatan');
    this.buka(this.kop() + '<h1>' + judul + '</h1><div class="sub-cetak">Periode: ' + esc(r.label) + (st.kelas ? ' · Kelas ' + esc(st.kelas) : '') + (st.angkatan ? ' · Angkatan ' + esc(st.angkatan) : '') + ' · Dicetak ' + fmtTgl(tglLokal(), true) + ' oleh ' + esc(Sesi.me.nama) + '</div>' +
      '<table class="tabel"><thead><tr><th>No</th>' + kolom.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td>' + kolom.map(function (c) { return '<td>' + esc(x[c[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>', judul + ' ' + tglLokal());
  },
  teladan: function (d) {
    this.buka(this.kop() + '<h1>Daftar Kandidat Siswa Teladan Kelas 9</h1><div class="sub-cetak">Tahun Ajaran ' + esc(d.tahunAjaran) + ' · Periode ' + fmtTgl(d.dari, true) + ' – ' + fmtTgl(d.sampai, true) + '</div>' +
      '<table class="tabel"><thead><tr><th>Peringkat</th><th>NIS</th><th>Nama Siswa</th><th>Kelas</th><th>Poin Saat Ini</th><th>Poin Prestasi</th><th>Poin Pelanggaran</th></tr></thead><tbody>' +
      d.teladan.map(function (t, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(t.nis) + '</td><td>' + esc(t.nama) + '</td><td>' + esc(t.kelas) + '</td><td><b>' + t.poin + '</b></td><td>+' + t.prestasi + '</td><td>' + t.pelanggaran + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p style="margin-top:14px;font-size:10pt">Kriteria: poin tertinggi, lalu jumlah pelanggaran paling sedikit, lalu poin prestasi terbanyak. Penetapan akhir oleh sekolah.</p>', 'Siswa Teladan ' + d.tahunAjaran.replace('/', '-'));
  },
  rekamJejak: function (d) {
    var s = d.siswa;
    this.buka(this.kop() + '<h1>Kartu Rekam Jejak Siswa (Kelas 7–9)</h1><div class="sub-cetak">Dicetak ' + fmtTgl(tglLokal(), true) + '</div>' +
      '<table style="margin-bottom:12px"><tr><td style="width:150px">Nama</td><td>: <b>' + esc(s.nama) + '</b></td></tr><tr><td>NIS / NISN</td><td>: ' + esc(s.nis) + ' / ' + esc(s.nisn || '-') + '</td></tr><tr><td>Kelas / Angkatan</td><td>: ' + esc(s.kelas) + ' / ' + esc(s.angkatan) + '</td></tr><tr><td>Poin saat ini</td><td>: <b>' + s.poin + '</b> dari ' + s.poin_awal + ' (kebaikan +' + d.ringkas.kebaikan + ', pelanggaran ' + d.ringkas.pelanggaran + ')</td></tr><tr><td>Wali kelas</td><td>: ' + esc(d.wali ? d.wali.nama : '-') + '</td></tr></table>' +
      '<div style="max-width:640px">' + grafikGaris({ label: d.grafik.map(function (t) { return t.label; }), seri: [{ data: d.grafik.map(function (t) { return t.poin; }), titik: true }], sumbuY: true, labelTitik: true, yMin: 0, langkahY: 20, yMaks: Math.max(120, Math.ceil((Math.max.apply(null, d.grafik.map(function (t) { return t.poin || 0; })) + 10) / 20) * 20), tinggi: 220, lebar: 640 }) + '</div>' +
      '<table class="tabel" style="margin-top:12px"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Aturan</th><th>Poin</th><th>Pencatat</th><th>Status</th></tr></thead><tbody>' +
      d.catatan.filter(function (c) { return c.status === 'Terkonfirmasi'; }).map(function (c) { return '<tr><td>' + fmtTgl(c.tanggal) + '</td><td>' + esc(c.jenis) + '</td><td>' + esc(c.aturan) + '</td><td>' + bertanda(c.poin) + '</td><td>' + esc(c.pencatat) + '</td><td>' + esc(c.status) + (c.konf_oleh ? '<br><small>oleh ' + esc(c.konf_oleh) + '</small>' : '') + '</td></tr>'; }).join('') +
      (d.arsip || []).map(function (x) { return '<tr><td>TA ' + esc(x.ta) + '</td><td>Ringkasan</td><td>' + x.nBaik + ' kebaikan, ' + x.nPel + ' pelanggaran (diarsipkan)</td><td>' + bertanda(x.kebaikan + x.pelanggaran) + '</td><td>-</td><td>Arsip</td></tr>'; }).join('') + '</tbody></table>', 'Rekam Jejak ' + s.nama);
  },
  surat: function (x, kop, ttdUrl) {
    var siap = window.qrcode ? Promise.resolve() : muatSkrip('js/vendor/qrcode.js');
    var self = this, buka = function () { self.buka(suratHtml(x, kop, { ttdUrl: ttdUrl }), 'Surat Panggilan ' + x.nama); }; siap.then(buka, buka);
  }
};
