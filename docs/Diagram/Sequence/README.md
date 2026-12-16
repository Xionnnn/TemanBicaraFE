# Sequence Diagram TemanBicara

Dokumen ini dibuat dari Activity Diagram di `docs/Diagram/Activity/` dan inspeksi kode FE/BE pada 15 Desember 2026. Setiap file memuat satu flow, jalur sukses, cabang utama, serta titik persistensi atau endpoint yang benar-benar ada.

## Daftar flow

| No | Flow Activity | Activity Diagram | Sequence Diagram | Pemeran utama |
| ---: | --- | --- | --- | --- |
| 1 | Login | [Activity](<../Activity/Activity Diagram - Login.png>) | [01-login.md](<01-login.md>) | Pengguna |
| 2 | Register | [Activity](<../Activity/Activity Diagram - Register.png>) | [02-register.md](<02-register.md>) | Pengguna |
| 3 | Logout | [Activity](<../Activity/Activity Diagram - Logout.png>) | [03-logout.md](<03-logout.md>) | Pengguna |
| 4 | Ganti Password | [Activity](<../Activity/Activity Diagram - Ganti Password.png>) | [04-ganti-password.md](<04-ganti-password.md>) | Pengguna |
| 5 | Tambah Kelas Baru | [Activity](<../Activity/Activity Diagram - Tambah kelas baru.png>) | [05-tambah-kelas.md](<05-tambah-kelas.md>) | Guru |
| 6 | Membuat dan Mengambil Kode Kelas | [Activity](<../Activity/Activity Diagram - Membuat kode kelas.png>) | [06-kode-kelas.md](<06-kode-kelas.md>) | Guru |
| 7 | Bergabung ke Kelas | [Activity](<../Activity/Activity Diagram - Bergabung ke kelas.png>) | [07-bergabung-kelas.md](<07-bergabung-kelas.md>) | Siswa |
| 8 | Melihat Daftar Kelas Guru | [Activity](<../Activity/Activity Diagram - Melihat daftar kelas guru.png>) | [08-daftar-kelas-guru.md](<08-daftar-kelas-guru.md>) | Guru |
| 9 | Melihat Daftar Kelas Siswa | [Activity](<../Activity/Activity Diagram - Melihat daftar kelas siswa.png>) | [09-daftar-kelas-siswa.md](<09-daftar-kelas-siswa.md>) | Siswa |
| 10 | Melihat Daftar Siswa | [Activity](<../Activity/Activity Diagram - Melihat daftar siswa.png>) | [10-daftar-siswa.md](<10-daftar-siswa.md>) | Guru |
| 11 | Mengeluarkan Siswa dari Kelas | [Activity](<../Activity/Activity Diagram - Mengeluarkan siswa dari kelas.png>) | [11-keluarkan-siswa.md](<11-keluarkan-siswa.md>) | Guru |
| 12 | Keluar dari Kelas | [Activity](<../Activity/Activity Diagram - Keluar dari kelas.png>) | [12-keluar-kelas.md](<12-keluar-kelas.md>) | Siswa |
| 13 | Menghapus Kelas | [Activity](<../Activity/Activity Diagram - Menghapus kelas.png>) | [13-hapus-kelas.md](<13-hapus-kelas.md>) | Guru |
| 14 | Melihat Riwayat Kelas dan Siswa | [Activity](<../Activity/Activity Diagram - Melihat riwayat kelas dan siswa.png>) | [14-riwayat-kelas-siswa.md](<14-riwayat-kelas-siswa.md>) | Guru |
| 15 | Melihat Riwayat Gambar yang Digunakan | [Activity](<../Activity/Activity Diagram - Melihat riwayat gambar yang digunakan.png>) | [15-riwayat-penggunaan-siswa.md](<15-riwayat-penggunaan-siswa.md>) | Siswa |
| 16 | Melakukan Kustomisasi Gambar dan Kata | [Activity](<../Activity/Activity Diagram - Melakukan kustomisasi Gambar.png>) | [16-kustomisasi-gambar.md](<16-kustomisasi-gambar.md>) | Siswa |
| 17 | Membuat Kamus Baru | [Activity](<../Activity/Activity Diagram - Membuat kamus baru.png>) | [17-membuat-kamus-baru.md](<17-membuat-kamus-baru.md>) | Siswa |
| 18 | Modifikasi Kamus | [Activity](<../Activity/Activity Diagram - Modifikasi kamus.png>) | [18-modifikasi-kamus.md](<18-modifikasi-kamus.md>) | Siswa |
| 19 | Menambahkan Gambar dengan Makna Baru | [Activity](<../Activity/Activity Diagram - Menambahkan gambar dengan makna baru.png>) | [19-tambah-gambar-baru.md](<19-tambah-gambar-baru.md>) | Siswa |
| 20 | Menelusuri Katalog Gambar | [Activity](<../Activity/Activity Diagram - Menelusuri Katalog Gambar.png>) | [20-menelusuri-katalog.md](<20-menelusuri-katalog.md>) | Pengguna |
| 21 | Merangkai Kata dari Gambar | [Activity](<../Activity/Activity Diagram - Merangkai kata dari gambar.png>) | [21-merangkai-kata.md](<21-merangkai-kata.md>) | Pengguna |
| 22 | Menghapus Rangkaian Kata | [Activity](<../Activity/Activity Diagram - Menghapus rangkaian kata.png>) | [22-menghapus-rangkaian.md](<22-menghapus-rangkaian.md>) | Pengguna |
| 23 | Mendengarkan Kalimat melalui Text-to-Speech | [Activity](<../Activity/Activity Diagram - Mendengarkan kalimat.png>) | [23-mendengarkan-kalimat.md](<23-mendengarkan-kalimat.md>) | Siswa |

## Batas implementasi yang tercermin

- Katalog, kamus, asset, rangkaian kata, aktivitas siswa, dan Riwayat Penggunaan menggunakan SQLite Hot DB per akun; jalur komunikasi gambar tidak menunggu HTTP.
- Class list, roster, join code, membership, delete class, dan laporan guru memanggil Cold API dengan bearer credential. PostgreSQL dibaca/ditulis melalui handler backend.
- Mutasi aktivitas dan asset lokal memanggil `notifyDatabaseAction`; `SyncCoordinator` mencoba `POST /sync/batches` jika foreground dan API terjangkau. Kamus dan file gambar tidak diunggah.
- Laporan guru tidak membaca SQLite perangkat siswa. Backend mengagregasi `message_completed` yang sudah diterima server untuk siswa aktif sejak `joined_at` keanggotaan saat ini.
- Kode gabung kelas adalah process-local di API dan berumur sepuluh menit; kode hilang saat API restart.
- Status/hasil pada sequence diagram merepresentasikan alur kode saat ini, bukan bukti bahwa seluruh jalur sudah diuji pada perangkat fisik.

## Sumber backend utama

- `TemanBicaraAPI.MobileAPI/Controllers/Auth/AuthController.cs` dan `Classes/ClassesController.cs`
- `TemanBicaraAPI.MobileAPI/Controllers/Sync/SyncController.cs`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/`, `RequestHandlers/Classes/`, dan `RequestHandlers/Sync/`
- `docs/ActivityFlowAlignment.md`, `docs/ActivityAndPlaybackRules.md`, `docs/SyncronizationRules.md`
