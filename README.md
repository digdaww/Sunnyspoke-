# SUNNYSPOKE — Cara Menjalankan di Laptop (VS Code) & HP

1. Ekstrak seluruh isi ZIP ini ke dalam satu folder (misalnya `sunnyspoke`).
2. Karena menggunakan ES Modules (`<script type="module" src="js/game.js"></script>`), jalankan lewat server lokal:
   - **Di Laptop (VS Code):** Buka folder `sunnyspoke` di VS Code -> klik tombol **Go Live** (ekstensi Live Server) di pojok kanan bawah.
   - **Di GitHub Pages:** Upload seluruh isi folder `sunnyspoke` ke repositori GitHub, aktifkan GitHub Pages, dan langsung bisa dimainkan di HP maupun laptop.
3. **Opsional Audio CC0:** Jika kamu sudah mengunduh file audio `.mp3` dari Openverse, masukkan ke dalam folder `assets/audio/` dengan nama:
   - `bgm_lobby.mp3`, `bgm_race.mp3`
   - `sfx_pop.mp3`, `sfx_engine.mp3`, `sfx_drift.mp3`, `sfx_boost.mp3`, `sfx_hop.mp3`, `sfx_thud.mp3`, `sfx_chime.mp3`
   (Jika folder `assets/audio/` masih kosong, game otomatis memakai suara prosedural Web Audio API tanpa error).
