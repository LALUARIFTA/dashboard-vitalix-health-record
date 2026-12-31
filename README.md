# Vitalix — Health Records Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

Template frontend untuk dashboard kesehatan. Data demo dapat dijelajahi dan diedit tanpa akun, backend, atau kunci API.

**[Buka demo](https://laluarifta.github.io/dashboard-vitalix-health-record/)** · [Gunakan template di GitHub](https://github.com/LALUARIFTA/dashboard-vitalix-health-record/generate)

## Preview

![Tampilan dashboard Vitalix: kartu wellness, grafik analitik, dan aktivitas harian](docs/preview.png)

## Fitur

- Tujuh modul: ringkasan, SpO₂, kepadatan tulang, detak jantung, resep, neuro, dan jadwal.
- Grafik interaktif, pencarian lintas modul, filter, checklist, dan ekspor CSV.
- Tambah, edit, dan hapus rekam contoh. Perubahan tersimpan di browser yang digunakan; pilih **Reset Data Default** untuk mengembalikan data awal.

> Semua rekam, pengukuran, dan laporan perangkat adalah simulasi. Jangan masukkan data pasien sungguhan. Penyimpanan browser bukan pengganti sistem rekam medis.

## Jalankan secara lokal

Butuh Node.js 22.12 atau lebih baru dan npm.

```sh
npm ci
npm run dev
```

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

Ubah data contoh di `src/data/demo.js`, tema di `tailwind.config.js`, dan gaya dashboard di `src/styles/dashboard.css`. Foto demo disimpan di proyek; ID foto pada nama file merujuk pada sumber [Unsplash](https://unsplash.com/license).

## Deploy salinan template

Di repo baru, pilih **Settings → Pages → Source → GitHub Actions**, lalu jalankan workflow **Deploy to GitHub Pages** dari tab Actions. Push berikutnya ke `main` akan menerbitkan pembaruan. Untuk hosting statis lain, unggah isi folder `dist/` setelah `npm run build`.
