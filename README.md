# Vitalix — Health Records Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

A health dashboard template built with vanilla JavaScript, Tailwind CSS, and Chart.js. Explore simulated records, edit them in your browser, and export CSV files. No account, backend, or API key required.

**[Live demo](https://laluarifta.github.io/dashboard-vitalix-health-record/)** · **[Use this template](https://github.com/LALUARIFTA/dashboard-vitalix-health-record/generate)** · [Jalankan secara lokal](#jalankan-secara-lokal)

[![Buka demo Vitalix: ringkasan kesehatan, grafik analitik, dan aktivitas harian](docs/preview.png)](https://laluarifta.github.io/dashboard-vitalix-health-record/)

## Coba di demo

1. Klik ikon pencarian atau tekan `Ctrl+K` (`⌘ K` di Mac), lalu cari `HRV`.
2. Pilih **Heart Rate Variability (HRV)**. Vitalix akan membuka modul **Pulse** dan menampilkan detail rekam tersebut.
3. Tutup detail, lalu klik **Unduh CSV** di bagian bawah halaman. File berisi semua rekam di modul Pulse, bukan hanya hasil pencarian.

## Fitur

- Tujuh modul: ringkasan, SpO₂, kepadatan tulang, detak jantung, resep, neuro, dan jadwal.
- Grafik interaktif, pencarian lintas modul, filter, checklist, dan ekspor CSV.
- Tambah, edit, dan hapus rekam contoh. Perubahan tersimpan di browser yang digunakan; pilih **Reset Data Default** untuk mengembalikan data awal.

> Semua rekam, pengukuran, dan laporan perangkat adalah simulasi. Jangan masukkan data pasien sungguhan. Penyimpanan browser bukan pengganti sistem rekam medis.

## Jalankan secara lokal

Butuh Node.js 22.12 atau lebih baru dan npm. Untuk mencoba repo asli:

```sh
git clone https://github.com/LALUARIFTA/dashboard-vitalix-health-record.git
cd dashboard-vitalix-health-record
npm ci
npm run dev
```

Jika sudah membuat salinan lewat **Use this template**, jalankan dua perintah `npm` di folder salinanmu.

Buka URL yang dicetak Vite. Untuk mencoba hasil build produksi:

```sh
npm run build
npm run preview
```

## Struktur proyek

```text
.github/workflows/pages.yml  # Build dan deploy GitHub Pages
index.html                   # Kerangka halaman dan dialog
src/
  data/demo.js               # Modul dan data contoh
  scripts/dashboard.js       # Tampilan, interaksi, dan penyimpanan lokal
  scripts/charts.js          # Grafik dan konfigurasi Chart.js
  scripts/icons.js           # Ikon Lucide yang dipakai
  styles/dashboard.css       # Tailwind dan gaya dashboard
public/
  favicon.svg
  images/demo/               # Foto contoh dari Unsplash
docs/preview.png             # Cuplikan tampilan untuk README
```

Ubah [data contoh](src/data/demo.js), [warna dan font](tailwind.config.js), atau [gaya dashboard](src/styles/dashboard.css). Foto demo disimpan di proyek; ID foto pada nama file merujuk pada sumber [Unsplash](https://unsplash.com/license).

## Deploy salinan template

Di repo baru, pilih **Settings → Pages → Source → GitHub Actions**, lalu jalankan workflow **Deploy to GitHub Pages** dari tab Actions. Push berikutnya ke `main` akan menerbitkan pembaruan. Untuk hosting statis lain, unggah isi folder `dist/` setelah `npm run build`.
