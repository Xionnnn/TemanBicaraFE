# Sequence Diagram TemanBicara

Setiap Activity Diagram memiliki satu Sequence Diagram Mermaid. Pesan, validasi, urutan penyimpanan, dan respons API mengikuti implementasi TemanBicaraFE dan TemanBicaraAPI.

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
| 23 | Mendengarkan Kalimat melalui Text-to-Speech | [Activity](<../Activity/Activity Diagram - Mendengarkan kalimat.png>) | [23-mendengarkan-kalimat.md](<23-mendengarkan-kalimat.md>) | Pengguna |

## Konteks lintas flow

- Hot SQLite menyimpan katalog, kamus, aktivitas siswa, dan riwayat lokal per akun. Rangkaian kata yang sedang disusun berada di state layar. File gambar disimpan di perangkat.
- Kelas, keanggotaan, dan laporan memakai Cold API dengan bearer credential. Kode gabung berlaku sepuluh menit dan disimpan di memori proses API.
- Login eksplisit yang berhasil, konfirmasi registrasi, permintaan kelas yang dipicu pengguna, serta operasi aktivitas siswa dan aset yang relevan dapat meminta percobaan sinkronisasi. Pada flow kelas, permintaan data atau mutasi tetap berjalan sendiri. Panah asinkron ke SyncCoordinator berarti permintaan mencoba mengirim antrean, bukan konfirmasi data sudah sampai.
- SyncCoordinator membaca outbox akun aktif dan memakai `POST /sync/batches` saat kondisi memungkinkan. Backend menyimpan batch dalam transaksi. Setelah respons kosong HTTP 204, FE menghapus operasi yang dikirim dari outbox.
- Laporan guru memakai event yang sudah tersimpan di server. Cakupannya adalah siswa yang masih menjadi anggota dan aktivitas sejak `joined_at` keanggotaan saat ini.

## Sumber backend utama

- `TemanBicaraAPI.MobileAPI/Controllers/Auth/AuthController.cs` dan `Classes/ClassesController.cs`
- `TemanBicaraAPI.MobileAPI/Controllers/Sync/SyncController.cs`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/`, `RequestHandlers/Classes/`, dan `RequestHandlers/Sync/`
- `docs/ActivityFlowAlignment.md`, `docs/ActivityAndPlaybackRules.md`, `docs/SyncronizationRules.md`
