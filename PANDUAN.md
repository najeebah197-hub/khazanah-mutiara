# Panduan ringkas

## 1. Terbitkan di GitHub Pages
Ekstrak ZIP. Folder yang ada `index.html` di dalamnya ialah folder yang perlu dihantar ke GitHub.

1. Cipta repository baru yang **Public** di github.com, tanpa README.
2. Buka terminal **di dalam folder itu**, kemudian jalankan satu demi satu (ganti USERNAME dan NAMA-REPO):

```bash
git init
git add .
git commit -m "Upload pertama"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

3. Di repository: **Settings > Pages > Deploy from a branch > main / (root) > Save**. Tunggu 1-2 minit.

## 2. Masukkan permainan anda
1. Buka laman, tekan **Urus permainan** di bahagian bawah.
2. Tampal pautan atau kod `<iframe>` (Canva: Share > Embed), beri nama, tekan **Tambah**.
3. Tekan **Muat turun games.js**, gantikan `js/games.js`, kemudian push semula.

Jika preview kosong, laman asal menghalang paparan embed. Simpan tangkapan skrin dalam `assets/` dan isi "Gambar preview", contohnya `assets/kuiz.png`.

## 3. Graf untuk semua pelawat (pilihan)
Tanpa langkah ini, graf hanya mengira main pada peranti masing-masing.

1. Di script.google.com, cipta projek baru dan tampal `Kode.gs`.
2. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**.
3. Salin URL `/exec` ke dalam `js/config.js`, kemudian push semula.
