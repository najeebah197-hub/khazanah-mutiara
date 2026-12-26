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

## 2. Sambungkan Google Sheet (sekali sahaja)
1. Buka https://script.google.com dan tekan **New project**.
2. Padam kod yang ada, tampal semua isi `Kode.gs`, tekan **Save**.
3. Pilih fungsi **pasang**, tekan **Run** dan benarkan akses. Sheet "Khazanah Mutiara" dicipta dalam Google Drive anda; pautannya ada dalam **Execution log**.
4. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Tekan **Deploy**.
5. Salin URL yang berakhir dengan `/exec` ke dalam `js/config.js`, kemudian:

```bash
git add .
git commit -m "Sambung Google Sheet"
git push
```

## 3. Tambah permainan
Tampal **Nama** dan **Pautan** dalam satu baris Sheet. Pelawat nampak apabila laman dimuat semula. Tidak perlu GitHub atau deploy semula.

- **Dibuat dengan, Emoji, Gambar preview**: pilihan. Jika laman permainan menghalang paparan (contohnya laman terbitan Canva), gambar wakil laman itu diambil secara automatik dan permainan dibuka dalam tab baru.
- **Sembunyi**: tanda untuk sorok permainan tanpa memadamnya.
- **Kali main**: diisi secara automatik.
- Jika Google Sheet menawarkan untuk menukar pautan kepada tajuk, abaikan sahaja.
- Jika anda menukar pautan sesuatu permainan, kiraan mainnya kekal.

Kalau kod `Kode.gs` diubah kemudian: jalankan **pasang** semula, kemudian **Deploy > Manage deployments > Edit > New version**, supaya URL kekal sama.
