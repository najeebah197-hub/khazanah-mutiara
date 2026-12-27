# كَنْزُ اللُّؤْلُؤِ (Khazanah Mutiara)

Himpunan permainan pembelajaran (HTML/CSS/JS sahaja, tiada langkah build).

- `js/games.js`: senarai permainan jika Google Sheet tidak disambungkan.
- `js/i18n.js`: teks tiga bahasa dan pilihan tulisan.
- `js/config.js`: URL Apps Script. Senarai permainan dan kiraan main datang daripada Google Sheet.
- `js/negara.js`: zon masa kepada negara, untuk kiraan pelawat. Nama pelawat kekal pada peranti dan tidak dihantar.
- `data/senarai.json`: salinan senarai permainan, dikemas kini oleh workflow, supaya laman terisi serta-merta.
- `contoh/`: tiga permainan contoh. Boleh dibuang selepas permainan sebenar ditambah.

Kredit: idea suis tiga mod daripada Takagi-Dev-content/Contents-Code. Kod QR: qrcode-generator (MIT, Kazuhiko Arase). Bendera: flag-icons (MIT, Panayiotis Lipiridis).
- `.github/workflows/preview.yml`: setiap 5 minit, ambil tangkapan skrin permainan yang belum ada gambar. Disimpan dalam `assets/preview/`. Untuk ambil semula: Actions > Gambar preview automatik > Run workflow.
