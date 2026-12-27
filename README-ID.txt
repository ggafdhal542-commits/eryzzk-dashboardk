ERYZZK DASHBOARD - PANDUAN PEMASANGAN
======================================

ISI PAKET
- server.js              Backend login, pendaftaran, sesi, dan peran akun.
- public/index.html      Tampilan dashboard.
- public/styles.css      Desain responsif ala contoh.
- public/app.js          Navigasi dan fungsi halaman/tools.
- render.yaml            Pengaturan awal deploy Render.
- .env.example           Contoh pengaturan akun Developer.

PENTING: Ini aplikasi web dengan backend Node.js. Jangan hanya upload index.html ke Vercel/hosting file statis, karena login dan pembagian role perlu server.

JALANKAN DI KOMPUTER
1. Install Node.js versi 20 atau lebih baru.
2. Salin .env.example menjadi .env.
3. Buka .env, ganti DEV_PASSWORD dengan password kuat milikmu (minimal 12 karakter).
4. Ganti SESSION_SECRET boleh diisi teks acak panjang minimal 32 karakter. Jika dikosongkan, server membuat kunci sesi acak di folder data (pastikan folder data persisten).
5. Jalankan: npm start
6. Buka: http://localhost:3000
7. Login Developer: username ERYZZK dan password yang kamu atur di .env.
8. Pengguna lain mendaftar melalui tombol DAFTAR dan otomatis menjadi MEMBER.

DEPLOY ONLINE DI RENDER
1. Ekstrak ZIP ini di komputer.
2. Upload folder proyek ke repository GitHub milikmu.
3. Di Render pilih New + > Blueprint dan sambungkan repository tersebut.
4. Render membaca render.yaml. Pada Environment, isi DEV_PASSWORD dengan password kuat milikmu.
5. Deploy. Setelah selesai, buka alamat .onrender.com yang diberikan Render.
6. Data akun disimpan di persistent disk /var/data. Jangan menghapus disk jika ingin mempertahankan akun.

PERAN & KEAMANAN
- Akun Developer dibuat dari DEV_USERNAME/DEV_PASSWORD di sisi server saat server pertama berjalan.
- Pendaftaran publik selalu menghasilkan role member; form daftar tidak menerima pilihan role.
- Endpoint admin memeriksa role dari database pada setiap permintaan.
- Password di-hash dengan scrypt dan sesi memakai cookie HttpOnly yang ditandatangani.
- Simpan .env dan password rahasia. Jangan commit .env ke GitHub.
- Backup folder data/ (atau persistent disk hosting) secara rutin.

BATASAN FITUR
- Tampilan dashboard, kategori, profil, login/daftar, logout, panel pengelolaan user, pemutar audio lokal, pratinjau video lokal, link opener, dan ekspor SVG tersedia.
- Chat saat ini adalah catatan lokal di browser, belum pesan realtime antaranggota.
- Menu downloader/kompresi/HD tertentu adalah halaman petunjuk atau placeholder, bukan layanan pengunduh/kompresi server.
- Paket ini tidak mengklaim integrasi pembayaran atau layanan pihak ketiga yang belum dikonfigurasi.

Kontak Developer: 087817942978
Developer: ERYZZK
