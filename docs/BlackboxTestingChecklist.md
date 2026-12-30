# Checklist Pengujian Blackbox TemanBicara

Disusun 10 Desember 2026 untuk pengujian fungsional aplikasi Android dari sisi
Siswa dan Guru. Dokumen ini merupakan lembar pelaksanaan uji baru: belum ada
skenario yang dijalankan atau dinyatakan lulus melalui pembuatan dokumen ini.

Pengujian dilakukan melalui input, tindakan pengguna, suara, dan keluaran layar.
Pemeriksaan source code, tabel SQLite, trigger, migrasi, dan isi antrean internal
bukan langkah utama dalam checklist ini. Untuk pemeriksaan teknis tersebut,
gunakan [TestingChecklist.md](TestingChecklist.md).

## Kategori otomasi

Setiap kasus diberi satu penanda **[A]**, **[B]**, atau **[C]** setelah judul.
Kategori menilai kelayakan otomasi untuk seluruh langkah dan hasil yang diharapkan,
bukan status pelaksanaan atau jumlah skrip yang sudah tersedia.

| Kategori | Arti | Cakupan |
| --- | --- | --- |
| **A** | Bisa diotomasi. | Input, interaksi, dan hasil objektif dapat diperiksa otomatis setelah lingkungan dasar siap. |
| **B** | Bisa diotomasi, namun perlu bantuan User. | Perlu penyiapan khusus, akses OTP, galeri/suara Android, kendali jaringan/perangkat, data awal tertentu, atau konfirmasi manual pada sebagian hasil. Bantuan yang dibutuhkan dicatat pada kasus. |
| **C** | User harus melakukan testing manual. | Hasil utama memerlukan penilaian manusia, seperti kualitas suara, keterbacaan layout, atau pengalaman TalkBack. |

- Lingkungan dasar mencakup build yang dapat dijalankan, perangkat/emulator Android
  yang dapat dikendalikan, akun uji, dan API/database uji. Kategori A tidak berarti
  fasilitas tersebut sudah terhubung atau skrip UI otomatisnya sudah dibuat.
- Kasus campuran mendapat B jika hanya sebagian langkah/hasil dapat diotomasi;
  jika penilaian manusia merupakan hasil utama, kategorinya C.
- Pengujian logika, komponen dengan mock, atau API hanya menjadi bukti bagian yang
  diperiksa. Itu tidak menggantikan hasil blackbox UI Android untuk seluruh kasus.
- Kategori terpisah dari prioritas, keberlakuan skenario, dan hasil uji. Kasus
  bersyarat tetap harus diperiksa keberlakuannya sebelum dijalankan.
- Penambahan kategori ini tidak menjalankan pengujian. Semua hasil dan checkbox
  pelaksanaan tetap seperti sebelumnya.

| Kategori | Jumlah kasus |
| --- | ---: |
| A | 35 |
| B | 58 |
| C | 5 |
| **Total** | **98** |

Jumlah di atas mempertahankan seluruh 98 ID kasus, termasuk BB-AUTH-10 yang
berstatus **Tidak berlaku** pada build saat ini. Cakupan aktif berjumlah 97 kasus.
Kategori B pada BB-AUTH-10 hanya menjelaskan kebutuhan pengujian alur legacy.

## Catatan pelaksanaan

| Informasi | Isian penguji |
| --- | --- |
| Nama penguji dan tanggal | Belum diisi |
| Versi/build atau commit FE | Belum diisi |
| Versi/build atau commit BE | Belum diisi |
| Model perangkat dan versi Android | Belum diisi |
| Jenis instalasi | Expo Go, development build, atau standalone; isi versinya |
| Ukuran layar, orientasi, dan ukuran teks sistem | Belum diisi |
| Lingkungan API dan nama database uji | Belum diisi; jangan tulis kredensial |
| Alias akun uji | Belum diisi; jangan tulis password atau OTP |
| Lokasi bukti dan daftar bug | Belum diisi |

- Centang kotak jika skenario sudah dijalankan dan hasilnya dicatat. Kotak
  tercentang dapat berstatus **Lulus** atau **Gagal**, bukan otomatis lulus.
- Status yang digunakan: **Belum diuji**, **Lulus**, **Gagal**, **Terhalang**, atau
  **Tidak berlaku**. Untuk dua status terakhir, biarkan kotak kosong dan tulis alasan.
- Pada **Aktual/bukti**, catat hasil yang terlihat, waktu kejadian, perangkat,
  screenshot/rekaman, dan ID bug jika ada. Bukti audio perlu didengarkan langsung.
- Jika satu kasus memiliki beberapa variasi input, catat hasil setiap variasi.
  Satu variasi gagal membuat kasus berstatus Gagal sampai diuji ulang.
- **P0:** fungsi komunikasi, akses akun, keamanan pemisahan akun, dan penyimpanan
  data utama. **P1:** alur fungsional dan penanganan kegagalan lainnya.
  **P2:** pemeriksaan tambahan. Prioritas bukan hasil pengujian.

## Persiapan

- [ ] Siapkan lingkungan uji dan data yang memang boleh dibuat, diubah, serta dihapus.
  Pembuatan/penghapusan kelas dan keanggotaan menggunakan API dan dapat mengubah ColdDB.
- [ ] Aplikasi dapat dibuka tanpa error bundling dan backend dapat dijangkau.
  Dependency TTS sudah terpasang. Jangan mengubah source code untuk melewati hasil gagal.
- [ ] Siapkan akun Siswa **S1/S2**, Guru **T1/T2**, serta email uji yang bisa menerima
  kode pemulihan. Gunakan username/email baru untuk setiap registrasi yang valid.
- [ ] Siapkan **Kelas A** milik T1 dan **Kelas B** milik T2 melalui aplikasi.
  Atur S1 sebagai anggota A untuk pengujian laporan, kecuali kasus meminta sebaliknya.
- [ ] Untuk mengamati pengiriman S1 sambil T1 memperbarui laporan, gunakan dua
  perangkat atau dua sesi aplikasi yang terpisah. Catat jika fasilitas ini tidak tersedia.
- [ ] Siapkan foto uji berbeda **Gambar A/B** dan label unik **KataUjiA/KataUjiB**.
  Gunakan kamus buatan sendiri untuk uji kamus kosong dan kata kustom.
- [ ] Siapkan suara Bahasa Indonesia pada pengaturan teks ke ucapan Android dan
  volume media yang terdengar. Untuk uji offline, gunakan suara dengan data offline.
- [ ] Siapkan kondisi tanpa suara Indonesia atau riwayat
  berumur lebih dari 72 jam jika skenario terkait akan diuji. Jika belum tersedia,
  catat Terhalang; jangan mengaku telah menguji kondisi tersebut.
  Akun belum terverifikasi tidak diperlukan: BB-AUTH-10 tidak berlaku pada build saat ini.
- [ ] Jalankan alur utama pada ponsel portrait dan tablet landscape. Ulangi bagian
  formulir/modal pada ukuran teks sistem besar, termasuk 200% jika tersedia.
- [ ] Untuk uji offline setelah restart, gunakan build terpasang yang dapat memuat
  aplikasi dan gambar tanpa Metro. Gangguan memuat bundle Expo Go bukan bukti gagal SQLite.
- [ ] Pastikan kondisi offline benar-benar memutus akses API. USB port forwarding
  dapat membuat API tetap terjangkau meskipun Wi-Fi/data seluler dimatikan.
- [ ] Catat keadaan awal kelas, jumlah riwayat dan statistik sebelum setiap uji.
  Gunakan selisih terhadap nilai awal, bukan menganggap semua akun masih kosong.
- [ ] Jangan uninstall atau hapus data aplikasi di tengah uji persistensi.
  Force stop dan buka ulang berbeda dengan menghapus data aplikasi.

## Batas perilaku yang menjadi acuan

- Akun baru memperoleh **98 aset builtin dalam 13 kategori**, ditambah kamus
  **asset default**. Nomor pada folder asal tidak tampil pada nama kategori.
- Kamus asset default tidak dapat dihapus dan tidak menerima penambahan kata kustom.
  Nama, sampul, warna, dan urutannya tetap dapat diedit; perlindungan mengikuti
  identitas kamus, bukan hanya nama yang sedang ditampilkan.
- Menghapus kamus biasa tidak menghapus kata/gambarnya, termasuk jika kata itu
  akhirnya tidak memiliki kamus. Kata tersebut tetap tersedia dalam Kata tersimpan.
- Kata builtin tidak dapat dihapus; nama/gambarnya dapat dipersonalisasi dan di-reset.
  Perubahan pada satu aset berlaku pada seluruh kamus lokal yang memakai aset itu.
- TTS memakai suara Indonesia pertama yang tersedia. Tombol/panel pengaturan
  suara aplikasi saat ini disembunyikan; tidak perlu mencari tombol tersebut untuk lulus.
- Riwayat Siswa menampilkan kalimat tercatat dalam **72 jam terakhir pada perangkat itu**.
  Laporan Guru menggunakan aktivitas yang sudah diterima server, untuk siswa aktif,
  sejak waktu bergabung pada keanggotaan yang sedang berlaku.
- Kolom **Tahun** pada daftar kelas Guru dan Pengaturan Kelas Siswa menampilkan
  empat digit tahun dari `class_rooms.created_at` yang dikirim API sebagai
  `createdAt` UTC. Ini adalah tahun pembuatan kelas, bukan tahun siswa bergabung
  atau tahun berjalan pada perangkat. Gunakan tahun pembuatan yang diketahui
  dari fixture/catatan awal sebagai acuan.
- Pemutaran ulang rangkaian yang sama dapat bersuara lagi tanpa menambah kalimat
  tercatat. Selesaikan seluruh urutan uji replay dalam satu kunjungan Katalog;
  membuka Riwayat di tengah urutan berarti meninggalkan sesi Katalog.
- Kalimat tercatat menunjukkan permintaan pemutaran yang diterima aplikasi,
  bukan jaminan suara selesai terdengar. Kegagalan audio setelah penerimaan tidak
  otomatis menghapus riwayat tersebut.
- Sinkronisasi mengirim sesi, event, dan metadata aset kustom setelah aksi relevan.
  Internet kembali tersambung atau aplikasi kembali ke foreground saja tidak
  memicu pengiriman. Kamus, file gambar, dan personalisasi builtin tetap lokal.
- Metadata 98 aset builtin **belum didaftarkan otomatis** ke ColdDB. Seed manual
  terpisah tersedia; melihat gambar di aplikasi bukan bukti metadata ada di ColdDB.

## A. Membuka aplikasi dan navigasi

- [ ] **BB-APP-01 (P0): Instalasi/awal penggunaan tanpa akun aktif.** **[B]**
  - **Catatan otomasi:** Perlu instalasi/build Android dengan kondisi awal tanpa sesi aktif.
  - **Langkah/input:** Buka instalasi uji yang belum mempunyai akun aktif.
  - **Diharapkan:** Layar Masuk terbuka; logo dan formulir tampil; tidak crash atau masuk memakai akun buatan/shared.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-APP-02 (P0): Memulihkan akun setelah aplikasi ditutup.** **[B]**
  - **Catatan otomasi:** Perlu perangkat/emulator untuk memeriksa pemulihan penyimpanan sesi setelah force stop.
  - **Langkah/input:** Masuk sebagai S1, tutup/force stop, lalu buka lagi dengan jaringan tersedia. Ulangi sebagai T1.
  - **Diharapkan:** Akun yang benar dipulihkan dan menu Beranda mengikuti rolenya; tidak ada sakelar Siswa/Guru.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-APP-03 (P0): Membuka kembali akun lokal saat offline.** **[B]**
  - **Catatan otomasi:** Perlu build yang dapat dibuka offline, suara Indonesia offline, dan pemutusan akses API yang nyata.
  - **Langkah/input:** Setelah S1 berhasil masuk online dan katalog pernah dimuat, jangan Logout; force stop, putus akses jaringan, lalu buka kembali build yang mendukung startup offline.
  - **Diharapkan:** Sesi S1 dipulihkan dan langsung masuk Beranda tanpa meminta username/password. Katalog, suara offline yang telah disiapkan, dan riwayat lokal dapat digunakan; data akun lain tidak muncul.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-APP-04 (P0): Navigasi menu Siswa.** **[A]**
  - **Langkah/input:** Sebagai S1, buka Katalog Gambar, Riwayat Penggunaan, dan Pengaturan Kelas; kembali ke Beranda dari masing-masing halaman.
  - **Diharapkan:** Setiap menu membuka halaman yang sesuai, tidak berhenti di placeholder, dan tombol kembali dapat digunakan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-APP-05 (P0): Navigasi menu Guru.** **[A]**
  - **Langkah/input:** Sebagai T1, buka Katalog Gambar, Pengaturan Kelas dan Siswa, daftar siswa, dan riwayat kelas; gunakan kembali/Beranda.
  - **Diharapkan:** Halaman sesuai konteks kelas/akun; menu tidak menampilkan kelas T2 sebagai milik T1.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-APP-06 (P1): Membatalkan modal dan tombol Back Android.** **[B]**
  - **Catatan otomasi:** Perlu interaksi tombol Back Android pada modal native, selain pemeriksaan draft yang dapat diotomasi.
  - **Langkah/input:** Buka modal pembuatan/perubahan, isi draft tanpa konfirmasi, lalu gunakan Batal atau Back Android. Ulangi pada dialog kelas dan kode kelas.
  - **Diharapkan:** Modal ditutup tanpa menyimpan draft atau menjalankan aksi hapus/gabung; halaman asal tetap dapat digunakan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## B. Pendaftaran, login, dan logout

- [v] **BB-AUTH-01 (P0): Pendaftaran Siswa valid.** **[A]**
  - **Langkah/input:** Pilih Siswa, isi username/email unik dan password valid beserta konfirmasinya; daftar dan konfirmasi keberhasilan.
  - **Diharapkan:** Pendaftaran berhasil; setelah konfirmasi, akun masuk ke Beranda Siswa. Pendaftaran baru normal tidak mensyaratkan layar OTP tambahan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-02 (P0): Pendaftaran Guru valid.** **[A]**
  - **Langkah/input:** Daftar dengan role Guru dan identitas uji unik; konfirmasi keberhasilan.
  - **Diharapkan:** Beranda Guru terbuka dan menyediakan pengelolaan kelas; akun tidak diperlakukan sebagai Siswa.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-03 (P1): Field wajib dan pemilihan role.** **[A]**
  - **Langkah/input:** Kirim formulir kosong; ulangi dengan satu field wajib kosong atau role belum dipilih, sementara field lainnya valid.
  - **Diharapkan:** Validasi dapat dimengerti; akun tidak dibuat dan tidak masuk ke Beranda.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-04 (P1): Batas username.** **[A]**
  - **Langkah/input:** Uji panjang 2, 3, 32, dan lebih dari 32 karakter; uji huruf/angka/garis bawah serta spasi di tengah/simbol lain. Gunakan email unik untuk variasi valid.
  - **Diharapkan:** Username valid menggunakan 3–32 huruf, angka, atau garis bawah. Input terlalu panjang dibatasi atau ditolak; input tidak valid tidak menghasilkan akun.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-05 (P1): Password, konfirmasi, dan email tidak valid.** **[A]**
  - **Langkah/input:** Dengan field lain valid, uji password 7/8/128/lebih dari 128 karakter, hanya spasi, konfirmasi berbeda, dan format email salah. Catat tiap variasi.
  - **Diharapkan:** Password valid 8–128 karakter dan bukan hanya spasi; konfirmasi harus sama; email harus valid. Input yang melewati batas dibatasi atau ditolak tanpa crash.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-06 (P1): Identitas pendaftaran sudah digunakan.** **[A]**
  - **Langkah/input:** Daftar menggunakan username yang telah terdaftar; ulangi menggunakan email yang telah terdaftar.
  - **Diharapkan:** Kesalahan ditampilkan tanpa membuat akun tambahan atau membuka akun pemilik identitas tersebut.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-07 (P0): Login valid untuk kedua role.** **[A]**
  - **Langkah/input:** Setelah logout, masuk dengan S1; logout dan masuk dengan T1 menggunakan password yang benar.
  - **Diharapkan:** Masing-masing memperoleh Beranda dan data akunnya sendiri; role tidak dapat ditukar lewat sakelar lokal.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-08 (P0): Login kosong, salah, atau akun tidak dikenal.** **[A]**
  - **Langkah/input:** Uji field kosong, username tidak dikenal, dan password salah; kemudian coba kredensial valid.
  - **Diharapkan:** Upaya tidak valid tidak memberi akses akun; pesan kesalahan muncul; percobaan valid berikutnya dapat diproses tanpa restart.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-AUTH-09 (P0): Konfirmasi logout dan data lokal.** **[B]**
  - **Catatan otomasi:** Perlu data kustom, restart Android, dan pengaturan jaringan untuk membuktikan perilaku setelah Logout.
  - **Langkah/input:** Sebagai S1 dengan data kustom, tekan Keluar Akun lalu Batal. Ulangi dan konfirmasi; tekan Back; putus jaringan dan buka ulang aplikasi. Pulihkan koneksi dan masuk kembali sebagai S1.
  - **Diharapkan:** Batal mempertahankan sesi. Konfirmasi kembali ke Masuk; Back/restart offline tidak membuka akun yang sudah Logout, dan Login setelah Logout memerlukan API. Login online ulang mempertahankan data lokal S1.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-AUTH-10 (P1, legacy): Akun lama belum terverifikasi — tidak berlaku pada build saat ini.** **[B]**
  - **Catatan otomasi:** ID dipertahankan untuk referensi hasil lama. Kategori B berlaku jika alur verifikasi email legacy diaktifkan kembali; saat ini tidak perlu menyiapkan akun atau email OTP untuk kasus ini.
  - **Langkah/input:** Tidak dijalankan pada build saat ini. Registrasi dan login normal diuji melalui BB-AUTH-01/02/07; OTP pemulihan password tetap diuji pada kelompok BB-REC.
  - **Diharapkan:** Verifikasi email tidak menjadi syarat registrasi/login normal. Kasus legacy ini dikecualikan dari cakupan aktif, bukan dianggap Lulus atau Terhalang karena fixture tidak tersedia.
  - **Hasil:** Tidak berlaku. **Aktual/bukti:** Berdasarkan cakupan yang dikonfirmasi: verifikasi email registrasi ditunda dan BE tidak mewajibkan status email terverifikasi saat login. Ini bukan hasil eksekusi pengujian.

## C. Pemulihan password

- [v] **BB-REC-01 (P0): Pemulihan password berhasil.** **[B]**
  - **Catatan otomasi:** Perlu email uji yang dapat menerima OTP dan menyerahkan kode yang diterima.
  - **Langkah/input:** Minta kode untuk email akun uji, masukkan kode valid, tetapkan password baru dan konfirmasi. Masuk dengan password lama lalu baru.
  - **Diharapkan:** Konfirmasi keberhasilan tampil; password lama ditolak dan password baru dapat digunakan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REC-02 (P1): Email kosong/tidak valid dan akun tidak dikenal.** **[A]**
  - **Langkah/input:** Minta pemulihan menggunakan email kosong, format salah, dan email uji yang tidak terdaftar.
  - **Diharapkan:** Respons ditangani dengan pesan yang dapat dipahami; formulir ganti password tidak terbuka tanpa verifikasi kode yang sah.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REC-03 (P0): Kode pemulihan tidak sah.** **[B]**
  - **Catatan otomasi:** Perlu kode email nyata beserta kondisi kedaluwarsa; mock OTP saja tidak membuktikan alur penuh.
  - **Langkah/input:** Uji kode kurang dari enam angka, salah, dan kode yang sudah kedaluwarsa; setelah itu gunakan kode baru yang valid.
  - **Diharapkan:** Kode tidak sah tidak memberikan izin mengganti password; pemulihan masih dapat diteruskan dengan kode baru yang valid.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REC-04 (P1): Kirim ulang kode dan batas permintaan.** **[B]**
  - **Catatan otomasi:** Perlu akses email untuk membandingkan kode lama dan baru serta lingkungan yang mengizinkan pengujian batas permintaan.
  - **Langkah/input:** Coba kirim ulang sebelum countdown selesai; setelah diperbolehkan, minta kode baru dan gunakan kode lama lalu baru. Jika batas server tercapai, ikuti waktu tunggu.
  - **Diharapkan:** Tombol mengikuti countdown; kode baru menggantikan kode lama; pembatasan server ditampilkan tanpa request berulang otomatis.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REC-05 (P1): Validasi password baru.** **[B]**
  - **Catatan otomasi:** Perlu menyelesaikan OTP email dahulu agar izin reset yang sah tersedia.
  - **Langkah/input:** Dengan izin reset masih berlaku, uji password kosong, kurang dari delapan karakter, hanya spasi, dan konfirmasi berbeda; lalu isi pasangan valid.
  - **Diharapkan:** Input tidak valid tidak mengganti password. Pasangan valid dapat disimpan melalui alur konfirmasi biasa.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REC-06 (P0): Izin reset kedaluwarsa dan meninggalkan halaman.** **[B]**
  - **Catatan otomasi:** Perlu izin reset dari OTP nyata dan kondisi kedaluwarsa pada alur aplikasi.
  - **Langkah/input:** Biarkan izin pada halaman Ganti Password habis, lalu submit. Pada percobaan lain, kembali ke Masuk saat pesan pengembalian sedang ditampilkan.
  - **Diharapkan:** Password tidak diganti; pesan kedaluwarsa dan pengembalian ke Lupa Password mengikuti jeda yang diinformasikan. Setelah keluar, navigasi lama tidak menarik pengguna kembali.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## D. Aset bawaan dan kamus

- [v] **BB-DICT-01 (P0): Isi awal katalog.** **[A]**
  - **Langkah/input:** Buka katalog akun baru; telusuri kategori dan seluruh halaman asset default. Cocokkan jumlah per kategori dengan [BuiltinAssets.md](BuiltinAssets.md).
  - **Diharapkan:** Ada 13 kategori tanpa nomor dan 98 gambar bawaan; asset default berisi seluruh gambar tersebut, termasuk halaman terakhir. Tidak muncul kartu dummy sebagai pengganti gambar valid.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-02 (P0): Perlindungan asset default.** **[A]**
  - **Langkah/input:** Buka pengaturan kamus asset default; periksa aksi hapus dan tambah kata. Ubah warna/urutan, simpan, lalu buka ulang pengaturannya.
  - **Diharapkan:** Tidak ada aksi hapus kamus atau penambahan kata kustom di dalamnya. Perubahan metadata yang diperbolehkan tidak menghilangkan perlindungan atau 98 asetnya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-03 (P0): Membuat kamus valid.** **[B]**
  - **Catatan otomasi:** Perlu foto uji dan pemilihan sampul melalui galeri Android.
  - **Langkah/input:** Buat kamus dengan nama unik, sampul Gambar A, dan warna valid; konfirmasi dan buka katalog komunikasi.
  - **Diharapkan:** Kamus baru berada pada posisi pertama, menggunakan sampul/warna yang dipilih, dan dapat dibuka walaupun masih kosong.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-04 (P1): Validasi kamus baru.** **[B]**
  - **Catatan otomasi:** Variasi yang memerlukan sampul valid membutuhkan foto uji/galeri; validasi teks dapat diotomasi.
  - **Langkah/input:** Dengan pemilihan gambar/penyimpanan tidak sedang berlangsung, tekan Simpan tanpa nama, dengan nama hanya spasi, tanpa sampul, dan dengan HEX warna tidak valid, satu variasi per percobaan dengan field lain valid. Setelah pesan muncul, perbaiki isian lalu simpan kembali.
  - **Diharapkan:** Tombol tetap dapat ditekan meskipun isian belum valid. Nama kosong/hanya spasi menampilkan "Isi nama kamus terlebih dahulu.", sampul kosong menampilkan "Pilih gambar kamus terlebih dahulu.", dan HEX tidak valid menampilkan "Gunakan warna dengan format #RRGGBB." Kamus tidak tersimpan sampai semua isian valid. Setelah diperbaiki, penyimpanan dapat dilakukan tanpa membuka ulang modal. Selama memilih gambar atau menyimpan, tombol dinonaktifkan sementara untuk mencegah proses ganda.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-05 (P1): Batal membuat kamus atau memilih sampul.** **[B]**
  - **Catatan otomasi:** Perlu membuka dan membatalkan pemilih gambar Android yang nyata.
  - **Langkah/input:** Buka galeri lalu batalkan; isi draft kamus kemudian Batal/Back sebelum konfirmasi.
  - **Diharapkan:** Pembatalan galeri tidak merusak form; pembatalan pembuatan tidak menambah tab atau menyimpan draft.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-06 (P1): Mengubah metadata kamus.** **[B]**
  - **Catatan otomasi:** Perlu galeri Android serta pemeriksaan file sampul setelah restart.
  - **Langkah/input:** Ubah nama, sampul ke Gambar B, dan warna kamus biasa; simpan, buka Katalog Gambar, lalu restart aplikasi.
  - **Diharapkan:** Metadata baru konsisten di pengaturan dan komunikasi serta tetap tersimpan setelah restart.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-07 (P1): Pemilih warna dan draft.** **[B]**
  - **Catatan otomasi:** Interaksi dan nilai warna dapat diotomasi; kesesuaian roda, berlian, slider, dan preview pada perangkat perlu diperiksa pengguna.
  - **Langkah/input:** Buka pemilih warna pada Buat Kamus dan Modifikasi Kamus; pilih hue pada roda, lalu ketuk/geser berlian ke putih, warna penuh, hitam, dan titik di antaranya. Setelah memilih hitam, ubah hue lalu pilih lagi warna pada berlian. Uji ketiga slider R/G/B dan tombol +/- hingga batas 0/255; saat drag pada roda, berlian, atau slider, gerakkan juga jari secara vertikal dan ke luar kontrol. Lepaskan jari, lalu coba scroll dari area di luar kontrol. Masukkan HEX, pilih saran warna, serta uji Batal dan Simpan secara terpisah.
  - **Diharapkan:** Roda mengikuti lebar container dan berlian berada di tengah. Pointer, nilai R/G/B, preview, dan HEX konsisten; hue tetap dapat dipilih saat warna hitam/putih. Drag mempertahankan kontrol yang dipilih sejak awal dan tidak menggeser layar/modal, termasuk saat bergerak vertikal atau ke luar kontrol. Setelah jari dilepas, scroll di luar kontrol kembali berfungsi. Input HEX enam digit dan template saran warna tetap tersedia dengan perilaku sebelumnya. Warna tetap solid tanpa kanal transparansi. Selesai hanya menutup pemilih; perubahan permanen mengikuti konfirmasi kamus. Batal tidak menyimpan draft.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-08 (P1): Perubahan urutan kamus.** **[A]**
  - **Langkah/input:** Pindahkan kamus ke awal/tengah/akhir; periksa daftar konfirmasi; batalkan satu percobaan dan konfirmasi percobaan lain.
  - **Diharapkan:** Batal mempertahankan urutan lama; konfirmasi menyimpan urutan yang ditampilkan tanpa kehilangan kartu atau kamus lain.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-09 (P0): Menghapus kategori/kamus biasa.** **[A]**
  - **Langkah/input:** Pada kamus biasa berisi gambar, batalkan penghapusan terlebih dahulu, lalu ulangi dan konfirmasi. Buka ulang aplikasi.
  - **Diharapkan:** Batal tidak mengubah data. Konfirmasi menghapus kamus; gambar tetap tersedia dalam Kata tersimpan dan gambar builtin tetap ada di asset default. Kamus yang dihapus tidak muncul kembali.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-DICT-10 (P0): Kata kehilangan satu-satunya kamus.** **[B]**
  - **Catatan otomasi:** Perlu foto kustom dari galeri untuk memastikan gambar tetap tersedia setelah kamus satu-satunya dihapus.
  - **Langkah/input:** Buat KataUjiA dengan foto unik hanya dalam satu kamus. Hapus kamus tersebut, buat kamus lain, lalu cari KataUjiA melalui Kata tersimpan.
  - **Diharapkan:** Kata beserta gambarnya tetap dapat dipilih dan ditambahkan kembali; hilangnya keanggotaan tidak menghapus aset atau riwayatnya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## E. Kata kustom dan Kata tersimpan

- [v] **BB-WORD-01 (P0): Menambah kata kustom.** **[B]**
  - **Catatan otomasi:** Perlu foto dari galeri Android dan pemeriksaan persistensi gambar setelah restart.
  - **Langkah/input:** Pada kamus biasa, tambahkan label unik dan Gambar A dari galeri; konfirmasi; buka komunikasi dan restart aplikasi.
  - **Diharapkan:** Kata berada di urutan pertama kamus; label dan gambar benar, tetap tersedia setelah restart, dan dapat dimasukkan ke rangkaian kalimat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-02 (P1): Field wajib kata baru.** **[B]**
  - **Catatan otomasi:** Validasi dapat diotomasi; langkah melengkapi gambar dan menyimpan memerlukan galeri Android.
  - **Langkah/input:** Coba menyimpan tanpa gambar, tanpa label, dan label hanya spasi; kemudian lengkapi form.
  - **Diharapkan:** Form tidak menyimpan kata yang tidak valid; setelah dilengkapi, penyimpanan dapat dilakukan tanpa membuka ulang modal.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-03 (P1): Aturan kata duplikat.** **[B]**
  - **Catatan otomasi:** Aturan duplikat dapat diotomasi; pembuatan kata manual pada alur penuh memerlukan foto/galeri Android.
  - **Langkah/input:** Tambahkan variasi huruf besar/kecil dan spasi tepi dari kata yang ada dalam kamus yang sama. Ulangi pembuatan manual kata bernama sama di kamus berbeda.
  - **Diharapkan:** Duplikat dalam satu kamus ditolak. Kata bernama sama boleh ada pada kamus lain dan pilihan aset yang berbeda tetap dapat dibedakan lewat gambar/konteks kamus.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-WORD-04 (P1): Pembatalan galeri dan pembuatan kata.** **[B]**
  - **Catatan otomasi:** Perlu pembatalan galeri Android dan modal aplikasi secara nyata.
  - **Langkah/input:** Isi nama, buka galeri dan batalkan; lalu pilih gambar tetapi batalkan seluruh modal sebelum menyimpan.
  - **Diharapkan:** Batal galeri mempertahankan draft sebelumnya. Batal modal tidak menambah kata atau mengubah aset tersimpan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-WORD-05 (P0): Thumbnail seluruh pilihan tersimpan.** **[B]**
  - **Catatan otomasi:** Daftar dapat diotomasi; perlu gambar kustom persisten dan pemeriksaan thumbnail yang benar-benar tampil di Android.
  - **Langkah/input:** Pada kamus kosong, buka Kata tersimpan; telusuri lebih dari lima pilihan, termasuk gambar builtin dan kustom.
  - **Diharapkan:** Semua pilihan yang memenuhi syarat dapat dijangkau. Gambar yang tersedia tampil sebagai thumbnail utuh, bukan placeholder; nama dan daftar kamusnya sesuai.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-06 (P0): Memakai kata builtin yang sudah ada.** **[A]**
  - **Langkah/input:** Pilih kata builtin dari daftar, periksa preview besar dan nama; konfirmasi, lalu lihat kata yang sama pada kamus asal dan target.
  - **Diharapkan:** Preview tampil dan pemilihan gambar terkunci. Kata ditambahkan ke target di posisi pertama tanpa menghilangkan kata pada kamus asal.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-07 (P0): Memakai kata kustom dan mengganti pilihan.** **[B]**
  - **Catatan otomasi:** Perlu dua gambar kustom untuk membuktikan pergantian preview dan penggunaan aset bersama.
  - **Langkah/input:** Pilih satu kata tersimpan, buka lagi daftar dan pilih kata kustom lain; periksa preview; konfirmasi ke target.
  - **Diharapkan:** Nama dan gambar mengikuti pilihan terakhir, bukan pilihan lama. Aset asal tetap tersedia; perubahan berikutnya pada aset bersama terlihat pada kedua kamus.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-08 (P1): Mengedit nama setelah memilih kata tersimpan.** **[B]**
  - **Catatan otomasi:** Perlu memilih gambar manual melalui galeri; pelepasan pilihan dan perubahan label dapat diotomasi.
  - **Langkah/input:** Pilih kata tersimpan, edit atau kosongkan namanya, lalu ketik kembali nama awal. Pilih gambar manual dan lanjutkan mengedit label.
  - **Diharapkan:** Edit pertama melepas pilihan dan preview tersimpan serta membuka galeri; mengetik ulang tidak memilih aset otomatis. Gambar yang dipilih manual tetap ada saat label diedit.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-09 (P0): Mengubah label aset bersama.** **[A]**
  - **Langkah/input:** Pakai satu aset pada dua kamus. Ubah label dari salah satunya; lalu coba label yang berbenturan dengan kata lain dalam salah satu kamus tersebut.
  - **Diharapkan:** Perubahan valid tampil di kedua kamus. Benturan kata ditolak tanpa menyimpan perubahan sebagian atau merusak gambar sebelumnya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-10 (P0): Mengganti gambar dan mempertahankan riwayat.** **[B]**
  - **Catatan otomasi:** Perlu dua foto, pemutaran yang diterima TTS, dan pemeriksaan gambar lama/baru pada riwayat Android.
  - **Langkah/input:** Rekam penggunaan KataUjiA dengan Gambar A; ubah gambar aset menjadi B; lihat katalog terkait dan riwayat sebelumnya.
  - **Diharapkan:** Katalog memakai gambar baru di semua kamus terkait; riwayat lama mempertahankan label/gambar saat digunakan. Rekam berikutnya memakai tampilan baru.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-11 (P0): Reset dan larangan hapus builtin.** **[B]**
  - **Catatan otomasi:** Perlu personalisasi gambar serta riwayat sebelum reset untuk membuktikan keseluruhan skenario.
  - **Langkah/input:** Personalisasikan nama/gambar builtin; buka editor dan batalkan reset; ulangi lalu konfirmasi reset. Periksa aksi hapus dan riwayat lama.
  - **Diharapkan:** Batal mempertahankan personalisasi; reset mengembalikan nama/gambar bawaan pada seluruh kamus terkait. Builtin tidak dapat dihapus dan riwayat lama tidak berubah maknanya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-WORD-12 (P0): Menghapus aset kustom.** **[B]**
  - **Catatan otomasi:** Perlu aset/foto kustom dan riwayat, lalu pemeriksaan persistensi setelah restart Android.
  - **Langkah/input:** Pakai satu aset kustom di dua kamus dan rekam penggunaannya. Batalkan hapus, lalu ulangi dan konfirmasi; restart dan periksa kedua kamus, pilihan tersimpan, serta riwayat.
  - **Diharapkan:** Setelah konfirmasi, aset hilang dari semua kamus dan pilihan tersimpan; tidak muncul kembali. Kalimat historis beserta snapshotnya tetap dapat dilihat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## F. Menyusun kalimat dan TTS

- [v] **BB-PECS-01 (P0): Navigasi kategori dan halaman gambar.** **[A]**
  - **Langkah/input:** Pilih beberapa kamus, termasuk asset default; gunakan panah kategori dan panah atas/bawah gambar hingga batas awal/akhir.
  - **Diharapkan:** Kartu sesuai kamus terpilih; halaman dapat ditelusuri seluruhnya tanpa kartu hilang/berulang karena paging; tombol batas dinonaktifkan sesuai kondisi.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-02 (P0): Urutan dan pengulangan kartu.** **[A]**
  - **Langkah/input:** Susun kartu lintas kategori, termasuk kartu yang sama dua kali; lanjutkan sampai rangkaian melebihi lebar layar.
  - **Diharapkan:** Rangkaian mengikuti urutan ketukan, mengizinkan pengulangan, dan dapat digeser tanpa mengganti atau menghilangkan kartu sebelumnya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-03 (P0): Menghapus satu kartu dari rangkaian.** **[A]**
  - **Langkah/input:** Ketuk satu kartu dalam rangkaian yang berisi pengulangan kartu tersebut.
  - **Diharapkan:** Hanya kemunculan yang diketuk terhapus; kemunculan lain, urutan kartu tersisa, dan aset katalog tetap ada.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-04 (P0): Mengosongkan rangkaian.** **[A]**
  - **Langkah/input:** Susun kalimat lalu tekan hapus semua; periksa tombol pada rangkaian kosong dan susun ulang.
  - **Diharapkan:** Semua kartu rangkaian terhapus; katalog/riwayat lama tidak terhapus; petunjuk rangkaian kosong muncul dan penyusunan berikutnya berfungsi.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-05 (P0): Suara otomatis Bahasa Indonesia.** **[C]**
  - **Catatan otomasi:** Keterdengaran, urutan ucapan, dan pelafalan label harus dinilai dengan mendengarkan audio nyata.
  - **Langkah/input:** Dengan suara Indonesia tersedia, susun Aku, mau, minum lalu tekan suara. Ulangi dengan label kustom dan label beberapa kata.
  - **Diharapkan:** Urutan suara mengikuti label efektif, termasuk label kustom; tidak perlu membuka pengaturan suara aplikasi. Status pemutaran tidak macet setelah selesai. Nilai keterdengaran dicatat dari audio nyata.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-06 (P0): Tombol suara saat kosong.** **[B]**
  - **Catatan otomasi:** Status tombol dan jumlah riwayat dapat diotomasi; perlu memastikan tidak ada audio saat kosong serta suara siap saat berisi.
  - **Langkah/input:** Buka katalog dengan rangkaian kosong, coba tombol suara; kemudian isi satu kartu dan periksa kembali.
  - **Diharapkan:** Rangkaian kosong tidak mengeluarkan suara atau membuat kalimat historis; setelah tersedia isi dan suara siap, pemutaran dapat diminta.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-07 (P0): Tekanan suara berulang saat sibuk.** **[B]**
  - **Catatan otomasi:** Ketukan dan hitungan riwayat dapat diotomasi; pengguna perlu memastikan audio tidak bertumpuk.
  - **Langkah/input:** Putar kalimat cukup panjang dan tekan suara berkali-kali selama penyiapan/pembacaan. Periksa riwayat setelah seluruh percobaan selesai.
  - **Diharapkan:** Tidak ada suara bertumpuk atau antrean pemutaran akibat ketukan tambahan; satu permintaan yang diterima hanya menghasilkan satu kalimat tercatat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-08 (P0): Memutar ulang kalimat yang tidak berubah.** **[B]**
  - **Catatan otomasi:** Hitungan replay dapat diotomasi; pengguna perlu memastikan pemutaran kedua benar-benar bersuara.
  - **Langkah/input:** Dalam satu kunjungan Katalog, putar A sampai selesai, lalu putar ulang A tanpa mengedit atau mengosongkan rangkaian. Baru setelah itu buka riwayat.
  - **Diharapkan:** Pemutaran kedua bersuara lagi, tetapi kalimat tercatat bertambah satu untuk kedua pemutaran tersebut.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-09 (P1): Perubahan rangkaian dan aturan replay.** **[B]**
  - **Catatan otomasi:** Aturan hitungan dapat diotomasi; perlu suara Indonesia siap dan penyelesaian pemutaran nyata untuk urutan alur UI.
  - **Langkah/input:** Pada kunjungan baru, putar A, ubah ke B lalu kembali A tanpa memainkan B, dan putar A. Pada kunjungan terpisah, putar A, B, A tanpa clear-all di antaranya.
  - **Diharapkan:** Urutan pertama mencatat satu kalimat; urutan kedua mencatat tiga. Pengeditan saja tidak dianggap kalimat yang diputar.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-10 (P0): Clear-all membuka pencatatan baru.** **[B]**
  - **Catatan otomasi:** Aturan clear-all dapat diotomasi; perlu suara siap untuk dua permintaan pemutaran pada alur penuh.
  - **Langkah/input:** Dalam satu kunjungan, putar A, kosongkan rangkaian, susun A yang sama dan putar lagi; baru kemudian buka riwayat.
  - **Diharapkan:** Dua permintaan tersebut tercatat sebagai dua kalimat karena ada batas clear-all di antaranya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-PECS-11 (P1): Suara Indonesia tidak tersedia.** **[B]**
  - **Catatan otomasi:** Perlu mengatur ketersediaan suara Indonesia lewat pengaturan TTS Android.
  - **Langkah/input:** Gunakan perangkat uji tanpa suara Indonesia. Buka katalog; kemudian siapkan suara melalui pengaturan Android, kembali, dan gunakan Coba lagi suara.
  - **Diharapkan:** Ada petunjuk penyiapan, bukan pemilihan bahasa lain diam-diam. Menambah kartu tetap bisa dilakukan; retry tidak memutar otomatis dan pengguna dapat mencoba suara setelah siap.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-PECS-12 (P0): Pembatalan audio dan background.** **[B]**
  - **Catatan otomasi:** Pembatalan dapat diotomasi sebagian; perlu mendengarkan penghentian audio dan memeriksa background/foreground Android.
  - **Langkah/input:** Pada percobaan terpisah selama pembacaan, tekan clear-all, kembali ke Beranda, atau pindahkan aplikasi ke background. Kembali ke aplikasi setelahnya.
  - **Diharapkan:** Audio dihentikan dan tidak melanjutkan otomatis. UI dapat dipakai kembali; kalimat yang sudah diterima sebelum pembatalan tidak wajib dihapus dari riwayat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## G. Riwayat Penggunaan Siswa

- [ ] **BB-HIST-01 (P1): Riwayat kosong.** **[A]**
  - **Langkah/input:** Dengan akun tanpa kalimat tercatat dalam 72 jam terakhir, buka Riwayat Penggunaan.
  - **Diharapkan:** Pesan belum ada riwayat ditampilkan tanpa data contoh yang menyerupai penggunaan nyata.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-HIST-02 (P0): Isi dan urutan kalimat historis.** **[B]**
  - **Catatan otomasi:** Perlu kalimat yang diterima TTS dan gambar nyata untuk membandingkan urutan, label, gambar, dan waktu pada layar.
  - **Langkah/input:** Rekam dua kalimat berbeda, termasuk kartu berulang; buka Riwayat Penggunaan setelah keluar dari Katalog.
  - **Diharapkan:** Ada dua tambahan kalimat; urutan kartu, label, gambar, dan waktu sesuai penggunaan. Kartu berulang tidak digabung menjadi satu.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-HIST-03 (P0): Pilih/hapus kartu tanpa memutar.** **[A]**
  - **Langkah/input:** Catat jumlah riwayat awal; buka Katalog, pilih beberapa kartu, hapus sebagian/semua tanpa menekan suara; kembali ke riwayat.
  - **Diharapkan:** Tidak ada tambahan kalimat tercatat hanya karena pemilihan/penghapusan kartu. Riwayat kalimat tidak disamakan dengan jumlah event pilihan kartu.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-HIST-04 (P0): Keluar dan pemulihan setelah force stop.** **[B]**
  - **Catatan otomasi:** Perlu suara siap, force stop, dan pembukaan ulang Android untuk membuktikan riwayat tetap tersimpan.
  - **Langkah/input:** Rekam satu kalimat, tambahkan kartu lain tanpa memutar, lalu force stop. Buka kembali akun yang sama, Katalog, dan Riwayat. Ulangi dengan keluar Katalog secara normal.
  - **Diharapkan:** Riwayat yang sudah tersimpan tetap ada; saat masuk Katalog kembali, rangkaian dimulai kosong dan dapat digunakan tanpa menggandakan kalimat lama.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-HIST-05 (P1): Batas waktu dan daftar panjang.** **[B]**
  - **Catatan otomasi:** Perlu fixture riwayat berumur lebih dari 72 jam dan data cukup panjang tanpa mengubah aturan aplikasi.
  - **Langkah/input:** Gunakan akun uji dengan kalimat dalam dan di luar 72 jam terakhir serta cukup data untuk Tampilkan Lebih Banyak. Telusuri semua hasil yang masih memenuhi batas.
  - **Diharapkan:** Kalimat di luar jendela tidak tampil; hasil tambahan tidak menggandakan/melewatkan kalimat. Jika usia data tidak tersedia, catat bagian batas waktu sebagai Terhalang.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## H. Kelas, kode gabung, dan keanggotaan

Jalankan uji penghapusan kelas setelah pengujian laporan untuk kelas tersebut
selesai, atau gunakan kelas uji lain agar data prasyarat tidak ikut hilang.

- [v] **BB-CLASS-01 (P0): Daftar kelas dan pemisahan Guru.** **[A]**
  - **Langkah/input:** Buka daftar kelas sebagai T1 lalu T2; sertakan Guru baru yang belum mempunyai kelas. Periksa kolom Tahun terhadap tahun pembuatan kelas yang diketahui dari fixture/catatan awal; sertakan kelas dari tahun berbeda jika tersedia.
  - **Diharapkan:** Setiap Guru melihat kelas yang dikelolanya sendiri; akun tanpa kelas mendapat keadaan kosong yang dapat ditindaklanjuti dengan Tambah Kelas. Tahun berupa empat digit dari `created_at`, bukan tanda "-", tahun bergabung, atau penggantian otomatis dengan tahun perangkat. Keterangan di bawah tabel menjelaskan tahun pembuatan kelas.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-02 (P0): Membuat kelas.** **[A]**
  - **Langkah/input:** Sebagai T1, buat kelas dengan nama uji unik, catat tahun saat pembuatan dalam UTC, konfirmasi, lalu buka ulang/refresh halaman dan login ulang. Periksa kolom Tahun pada setiap tahap.
  - **Diharapkan:** Kelas tersimpan, tetap menjadi milik T1 dan mulai tanpa siswa; bukan hanya kartu sementara di layar. Tahun langsung mengikuti tahun `created_at` kelas baru dan tetap sama setelah refresh maupun login ulang.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-03 (P1): Batal, nama kosong, dan ketukan ganda.** **[A]**
  - **Langkah/input:** Batalkan draft kelas; coba nama kosong/hanya spasi; pada percobaan valid tekan konfirmasi cepat beberapa kali.
  - **Diharapkan:** Batal/input tidak valid tidak membuat kelas. Ketukan ganda selama satu proses tidak membuat beberapa kelas atau beberapa modal keberhasilan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-04 (P0): Membuat dan mengambil kode aktif.** **[A]**
  - **Langkah/input:** Buka Tambah Siswa untuk Kelas A, catat kode/countdown, tutup dan buka kembali sebelum habis.
  - **Diharapkan:** Kode tersedia dengan masa berlaku sekitar sepuluh menit sejak dibuat. Pembukaan ulang memakai kode aktif yang sama dan sisa waktu berkurang, bukan direset.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-05 (P0): Salin kode kelas.** **[B]**
  - **Catatan otomasi:** Perlu memeriksa clipboard Android yang nyata; dua perangkat tidak otomatis berbagi clipboard.
  - **Langkah/input:** Dengan kode aktif terlihat, tekan Salin kode kelas. Tempelkan ke kolom teks pada perangkat Guru yang sama dan bandingkan dengan kode di dialog; jangan mengirim teks tersebut. Jika memakai perangkat Siswa terpisah, masukkan kode yang telah diperiksa secara manual pada perangkat Siswa. Jika berganti akun pada perangkat yang sama, kode dapat ditempelkan dari clipboard perangkat tersebut. Jika dialog kedaluwarsa, ambil kode aktif dahulu lalu ulangi penyalinan.
  - **Diharapkan:** Isi clipboard tepat sama dengan kode aktif yang ditampilkan, bukan kode lama/kosong. Selama belum kedaluwarsa atau diganti, kode dapat dipakai Siswa untuk bergabung. Tidak ada tuntutan clipboard otomatis berpindah antarperangkat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-06 (P1): Membuat kode baru.** **[A]**
  - **Langkah/input:** Catat kode lama, buat kode baru secara eksplisit, lalu coba kode lama dan baru pada Siswa yang belum bergabung.
  - **Diharapkan:** Kode berubah; kode lama ditolak dan kode baru berlaku dengan countdown baru. Tidak ada perubahan keanggotaan hanya karena kode dibuat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-07 (P1): Kode kedaluwarsa.** **[A]**
  - **Langkah/input:** Tunggu kode habis, coba salin/pakai kode lama; gunakan aksi mengambil kode aktif atau membuat kode baru yang tersedia.
  - **Diharapkan:** Kedaluwarsa jelas dan kode lama tidak diterima. Dialog dapat memperoleh kode yang dapat dipakai kembali tanpa membuka ulang seluruh aplikasi.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-08 (P0): Siswa bergabung dengan kode valid.** **[A]**
  - **Langkah/input:** Sebagai S1 yang belum menjadi anggota A, masukkan kode aktif dan konfirmasi keberhasilan; buka ulang kelas S1 dan refresh roster T1. Bandingkan Tahun pada Pengaturan Kelas Siswa dengan tahun pembuatan kelas pada daftar Guru.
  - **Diharapkan:** A muncul pada S1; S1 muncul pada roster A dan jumlah siswa bertambah satu setelah data diperbarui. Tahun di sisi Siswa sama dengan tahun pembuatan kelas di sisi Guru, bukan tahun S1 bergabung; keterangan tabel menjelaskan tahun pembuatan kelas.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-09 (P0): Kode salah dan bergabung ulang.** **[A]**
  - **Langkah/input:** Uji input kosong, format salah, kode tidak dikenal, dan kode valid untuk kelas yang sudah diikuti S1.
  - **Diharapkan:** Kode tidak valid tidak menambah keanggotaan. Penggunaan ulang kode valid tidak menggandakan S1 atau menghilangkan statistik keanggotaan aktifnya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-10 (P0): Siswa keluar kelas.** **[A]**
  - **Langkah/input:** S1 mengikuti dua kelas; batalkan keluar dari salah satunya, lalu ulangi dan konfirmasi. Perbarui daftar S1 dan roster Guru terkait.
  - **Diharapkan:** Batal mempertahankan anggota. Konfirmasi menghapus hanya keanggotaan yang dipilih; kelas lain, akun, katalog lokal, dan riwayat S1 tetap ada.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-11 (P0): Guru mengeluarkan siswa.** **[A]**
  - **Langkah/input:** T1 memilih S1 pada roster A; batalkan hapus dahulu, lalu konfirmasi; buka ulang pengaturan kelas S1.
  - **Diharapkan:** Setelah konfirmasi S1 tidak lagi menjadi anggota A; siswa lain tetap ada. Akun S1 dan data komunikasinya tidak dihapus.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-CLASS-12 (P0): Guru menghapus seluruh kelas.** **[A]**
  - **Langkah/input:** Pada kelas uji beranggota, batalkan hapus lalu ulangi dan konfirmasi. Refresh Guru dan Siswa; coba kode kelas lama.
  - **Diharapkan:** Kelas dan seluruh keanggotaannya hilang; kode lama tidak dapat dipakai; kelas lain dan akun siswa tidak terhapus. Hasil tetap sama setelah login ulang.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## I. Laporan Riwayat Kelas dan Siswa untuk Guru

Untuk BB-REPORT-02, mulai dengan statistik awal yang sudah dicatat. S1 harus
sudah menjadi anggota A sebelum membuat dua kalimat. Gunakan label builtin
persis **Aku**, **mau**, dan **minum** tanpa personalisasi terlebih dahulu:

1. S1 menyusun **Aku mau minum**, menekan suara, dan menunggu selesai.
2. S1 mengosongkan rangkaian, menyusun **Aku minum**, menekan suara, dan menunggu selesai.
3. Pastikan S1 online dan melakukan aksi relevan untuk mengirim pekerjaan tertunda.
4. T1 membuka/memperbarui riwayat A. Jangan hanya membuka Riwayat Penggunaan lokal S1.

| Ukuran | Penambahan yang diharapkan |
| --- | ---: |
| Kalimat tercatat | 2 |
| Total penggunaan kartu/kata | 5 |
| Frekuensi Aku | 2 |
| Frekuensi mau | 1 |
| Frekuensi minum | 2 |

Frekuensi dihitung per kemunculan kartu. Satu label beberapa kata tetap merupakan
satu kartu. Jika data awal tidak nol, bandingkan kenaikannya dengan tabel tersebut.

- [v] **BB-REPORT-01 (P1): Laporan tanpa siswa atau tanpa aktivitas.** **[A]**
  - **Langkah/input:** T1 membuka riwayat kelas kosong, lalu kelas beranggota yang belum mempunyai kalimat eligible di server.
  - **Diharapkan:** Pesan keadaan kosong sesuai kondisi; tidak ada grafik/data contoh yang diklaim sebagai aktivitas nyata.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REPORT-02 (P0): Perhitungan dua kalimat terkontrol.** **[B]**
  - **Catatan otomasi:** Perlu suara siap dan dua sesi Siswa/Guru untuk memverifikasi alur dari pemutaran sampai laporan.
  - **Langkah/input:** Jalankan urutan Aku mau minum / Aku minum di atas, lalu refresh laporan sebagai T1.
  - **Diharapkan:** Penambahan kalimat, total kata dan frekuensi sama dengan tabel acuan. Grafik dan tabel per siswa menggunakan angka yang konsisten.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-REPORT-03 (P0): Pilihan kartu dan preview Guru tidak menaikkan laporan.** **[B]**
  - **Catatan otomasi:** Perlu preview suara Guru dan sesi Siswa terpisah; agregasi serta otorisasi dapat diotomasi.
  - **Langkah/input:** Catat statistik; S1 memilih kartu tanpa memutar. Secara terpisah, T1 memakai Katalog dan suara dalam mode akunnya sendiri. Kirim pekerjaan S1 dan refresh laporan.
  - **Diharapkan:** Tidak ada tambahan kalimat/frekuensi kata dari pilihan saja atau preview Guru. Aktivitas tidak dikaitkan ke siswa secara palsu.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-REPORT-04 (P0): Hanya siswa yang masih aktif.** **[B]**
  - **Catatan otomasi:** Perlu aktivitas S1/S2 yang sudah terkirim sebagai data awal sebelum menguji penghapusan keanggotaan.
  - **Langkah/input:** Dengan statistik S1/S2 sudah terlihat, keluarkan S1 dari A dan refresh laporan; pertahankan S2 sebagai anggota aktif.
  - **Diharapkan:** S1 tidak lagi muncul dalam laporan A; data eligible S2 tetap ada. Riwayat lokal S1 tidak ikut hilang.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REPORT-05 (P0): Batas sejak bergabung dan bergabung kembali.** **[B]**
  - **Catatan otomasi:** Perlu aktivitas nyata sebelum/sesudah bergabung dan bergabung kembali pada sesi terpisah.
  - **Langkah/input:** Buat kalimat S2 sebelum bergabung, lalu setelah bergabung A. Keluar dan gabung kembali; lihat laporan sebelum dan setelah membuat kalimat baru pada keanggotaan kedua.
  - **Diharapkan:** Aktivitas sebelum keanggotaan aktif tidak dihitung. Bergabung kembali memulai cakupan baru; hanya aktivitas sejak bergabung kembali yang eligible.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REPORT-06 (P0): Label historis setelah edit/hapus aset.** **[B]**
  - **Catatan otomasi:** Perlu aset kustom dan aktivitas terkirim sebelum/sesudah edit label serta penghapusan.
  - **Langkah/input:** Rekam dan kirim kalimat dengan label KataUjiA; ubah label menjadi KataUjiB dan rekam lagi. Hapus aset kustom setelah data terkirim; refresh laporan.
  - **Diharapkan:** Frekuensi historis tetap memakai label saat dipakai; perubahan/hapus aset tidak mengubah seluruh masa lalu menjadi label baru atau menghapus statistik lama.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REPORT-07 (P0): Gagal memuat laporan dan pemulihan.** **[B]**
  - **Catatan otomasi:** Perlu memutus dan memulihkan akses API pada lingkungan uji tanpa mengganggu data lain.
  - **Langkah/input:** Setelah laporan pernah tampil, putus akses API pada perangkat Guru lalu refresh. Pulihkan akses dan coba lagi.
  - **Diharapkan:** Loading/kesalahan terlihat; angka lama tidak ditampilkan seolah hasil refresh berhasil. Retry menampilkan data server setelah berhasil; tidak ada data kelas/akun lain.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-REPORT-08 (P1): Peringkat panjang dan arti grafik.** **[B]**
  - **Catatan otomasi:** Perlu lebih dari 20 label dengan aktivitas eligible di server; setelah data siap, angka dan paging dapat diotomasi.
  - **Langkah/input:** Buat aktivitas eligible dengan lebih dari 20 label berbeda dan beberapa frekuensi seri; kirim lalu tampilkan hasil tambahan pada laporan Guru.
  - **Diharapkan:** Semua peringkat dapat dijangkau; jumlah kemunculan sesuai total penggunaan kata. Grafik kata teratas menunjukkan frekuensi kata, bukan jumlah kalimat; seri tidak menimbulkan angka negatif/tidak konsisten.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## J. Offline, sinkronisasi, dan pemisahan akun

Kasus pengiriman diamati melalui laporan Guru di sesi terpisah. Tindakan Guru
hanya mengirim antrean akun Guru, bukan antrean Siswa. Refresh laporan bukan
perintah untuk membaca SQLite milik perangkat Siswa.

- [v] **BB-SYNC-01 (P0): Aktivitas online sampai ke Guru.** **[B]**
  - **Catatan otomasi:** Perlu lingkungan API/database uji, suara siap, serta dua sesi Siswa/Guru untuk mengamati hasil akhir.
  - **Langkah/input:** S1 aktif di A membuat kalimat baru saat API terjangkau; lakukan aksi relevan bila ada data tertunda; T1 refresh laporan.
  - **Diharapkan:** Kalimat muncul pada riwayat lokal dan menambah laporan server setelah pengiriman berhasil. Tidak diperlukan seed event manual.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-02 (P0): Komunikasi offline.** **[B]**
  - **Catatan otomasi:** Perlu suara offline terpasang, foto kustom persisten, pemutusan akses API, dan pemeriksaan audio nyata.
  - **Langkah/input:** Setelah akun, katalog dan suara siap, putus koneksi; pilih kartu builtin/kustom, putar kalimat, dan buka riwayat lokal.
  - **Diharapkan:** Gambar, penyusunan, suara offline yang telah disiapkan, dan riwayat tetap berfungsi. Kegagalan jaringan tidak menghalangi komunikasi lokal atau mengklaim laporan Guru telah diperbarui.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-03 (P0): Internet kembali tanpa aksi, lalu aksi berikutnya.** **[B]**
  - **Catatan otomasi:** Perlu kendali jaringan Siswa dan sesi Guru terpisah agar pemulihan koneksi tidak tercampur aksi pemicu.
  - **Langkah/input:** S1 membuat kalimat offline dan tetap di Katalog. Pulihkan koneksi tanpa memilih kartu/keluar/login ulang; T1 refresh dari perangkat lain. Lalu S1 memilih kartu dan T1 refresh kembali.
  - **Diharapkan:** Pulihnya koneksi/foreground saja tidak mengirim data. Aksi S1 berikutnya memicu pengiriman tertunda; laporan akhirnya bertambah sesuai kalimat yang direkam.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-04 (P0): Internet tersedia tetapi API gagal.** **[B]**
  - **Catatan otomasi:** Perlu mengondisikan API tidak terjangkau saat jaringan perangkat tetap aktif, lalu memulihkannya.
  - **Langkah/input:** Gunakan lingkungan uji dengan API tidak dapat dijangkau sementara jaringan perangkat aktif; S1 membuat kalimat. Pulihkan API dan lakukan aksi relevan berikutnya.
  - **Diharapkan:** Data lokal tetap tersedia; tidak ada keberhasilan palsu. Setelah API pulih dan aksi dilakukan, laporan Guru menerima aktivitas tertunda tanpa mengharuskan S1 membuat ulang kalimat.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-05 (P0): Data offline bertahan setelah proses berhenti.** **[B]**
  - **Catatan otomasi:** Perlu build offline, suara siap, force stop, kendali jaringan, dan sesi Guru untuk verifikasi pengiriman.
  - **Langkah/input:** Rekam beberapa kalimat offline, force stop, buka lagi akun yang sama; periksa riwayat; pulihkan jaringan dan lakukan aksi pengiriman.
  - **Diharapkan:** Kalimat tersimpan tidak hilang dan kemudian muncul di laporan setelah berhasil dikirim, masing-masing satu kali.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-06 (P0): Antrean tidak terkirim sebagai akun lain.** **[B]**
  - **Catatan otomasi:** Perlu dua akun Siswa, satu sesi Guru, serta kendali offline/online untuk memeriksa identitas pengiriman.
  - **Langkah/input:** S1 merekam kalimat unik saat offline lalu logout; masuk sebagai S2 saat online dan gunakan aplikasi. Setelah diperiksa oleh Guru, masuk lagi sebagai S1 dan lakukan aksi pengiriman.
  - **Diharapkan:** Riwayat/katalog privat S1 tidak tampil sebagai data S2; kalimat tertunda S1 tidak dihitung atas nama S2. Ketika S1 kembali, data dapat terkirim atas nama S1.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-07 (P0): Logout tidak menghapus personalisasi lokal.** **[B]**
  - **Catatan otomasi:** Perlu foto/kamus kustom dan dua akun pada instalasi Android yang sama untuk memeriksa isolasi file.
  - **Langkah/input:** S1 membuat kamus/kata/foto unik dan riwayat, logout; masuk S2 dan periksa; kembali masuk S1 pada instalasi yang sama.
  - **Diharapkan:** S2 memperoleh data pribadinya sendiri. S1 memperoleh kembali data lokalnya, termasuk foto kustom; kesamaan aset builtin antar akun adalah hal yang diharapkan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-08 (P1): Gangguan saat pengiriman dan percobaan ulang.** **[B]**
  - **Catatan otomasi:** Perlu memicu gangguan tepat saat upload, misalnya melalui proxy/lingkungan uji yang dikendalikan.
  - **Langkah/input:** Pada lingkungan uji, ganggu koneksi saat aktivitas baru sedang dikirim; pulihkan dan lakukan aksi relevan beberapa kali; bandingkan kenaikan laporan terhadap kalimat yang benar-benar dibuat.
  - **Diharapkan:** Tidak ada kalimat hilang atau hitungan ganda setelah pemulihan. Jika kegagalan saat pengiriman tidak berhasil dipicu, catat Terhalang untuk kondisi itu; online normal tidak membuktikannya.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-09 (P1): Batas sinkronisasi antarperangkat.** **[B]**
  - **Catatan otomasi:** Perlu dua instalasi/perangkat independen dengan akun yang sama dan foto kustom di perangkat pertama.
  - **Langkah/input:** Setelah S1 membuat kamus/foto kustom pada perangkat pertama, masuk sebagai S1 pada instalasi uji kedua yang belum memiliki data lokal tersebut; periksa katalog dan laporan Guru.
  - **Diharapkan:** Aset builtin tersedia, tetapi kamus/file gambar/personalisasi perangkat pertama tidak dianggap otomatis dipulihkan dari cloud. Laporan server dapat tetap memuat aktivitas yang sudah terkirim.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-SYNC-10 (P0): Edit/hapus lokal sebelum jaringan pulih.** **[B]**
  - **Catatan otomasi:** Perlu galeri Android, suara siap, kendali jaringan, serta pemeriksaan riwayat dan laporan setelah penghapusan.
  - **Langkah/input:** Saat offline, buat dan edit kata kustom; rekam penggunaannya, lalu hapus asetnya. Pulihkan akses, lakukan aksi relevan dan restart aplikasi.
  - **Diharapkan:** Aset yang telah dihapus tidak muncul kembali di katalog. Riwayat lokal/laporan yang memenuhi syarat tetap mempertahankan label historis setelah pengiriman berhasil.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## K. Tampilan, aksesibilitas, dan stabilitas Android

- [v] **BB-UX-01 (P0): Ponsel portrait dan keyboard.** **[C]**
  - **Catatan otomasi:** Keterbacaan dan keterjangkauan field/tombol dengan keyboard pada ponsel perlu dinilai langsung.
  - **Langkah/input:** Jalankan form login/daftar/pemulihan, edit katalog, dialog kode, dan laporan pada ponsel portrait; buka keyboard pada field bagian bawah.
  - **Diharapkan:** Field aktif, pesan validasi dan tombol konfirmasi dapat dijangkau dengan scroll; tidak tertutup permanen atau terpotong keluar layar.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-UX-02 (P0): Tablet landscape.** **[C]**
  - **Catatan otomasi:** Kesesuaian gambar, label, jarak kontrol, dan password pada tablet landscape perlu dinilai langsung.
  - **Langkah/input:** Ulangi layar utama pada tablet landscape, termasuk password tersembunyi, daftar Kata tersimpan, katalog/setting, pemilih warna dan laporan.
  - **Diharapkan:** Gambar beserta label terlihat; kategori dan panah navigasi dapat ditekan; tombol Buat Kamus memiliki jarak dari panah kiri; karakter password tidak memiliki spasi berlebihan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [ ] **BB-UX-03 (P1): Penguncian orientasi.** **[B]**
  - **Catatan otomasi:** Perlu APK yang sudah memuat penguncian orientasi (perubahan 30 Desember 2026) di HP dan tablet, termasuk tablet Android 16; Expo Go tidak cukup. Rotasi perangkat dapat dibantu otomasi.
  - **Langkah/input:** Aktifkan rotasi otomatis. Buka aplikasi saat perangkat dipegang tegak dan miring, lalu putar di halaman login, saat modal berisi draft, saat daftar terbuka, dan setelah menyusun kalimat. Ulangi setelah memilih foto dari galeri dan setelah kembali dari aplikasi lain.
  - **Diharapkan:** HP tetap portrait. Tablet (sisi terpendek minimal 600 dp) tetap landscape dan boleh berputar 180 derajat antara dua arah landscape. Aplikasi memenuhi layar tanpa bidang hitam; draft dan kalimat tidak hilang, tanpa crash, penyimpanan ganda, atau aksi otomatis.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-UX-04 (P1): Ukuran teks sistem besar.** **[C]**
  - **Catatan otomasi:** Keterbacaan dan kemudahan menjangkau informasi pada ukuran teks besar perlu dinilai langsung.
  - **Langkah/input:** Atur teks Android besar/200% jika tersedia; periksa nama kamus panjang, petunjuk, error, modal konfirmasi, pilihan kata dan laporan.
  - **Diharapkan:** Informasi dan aksi penting tetap terbaca/dapat dijangkau; tidak terjadi scroll horizontal pada keseluruhan halaman karena overflow yang tidak disengaja.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-UX-05 (P1): TalkBack dan kontrol tanpa drag.** **[C]**
  - **Catatan otomasi:** Nama, urutan fokus, pengumuman status, dan kemudahan penggunaan TalkBack perlu dicoba langsung.
  - **Langkah/input:** Aktifkan TalkBack pada perangkat uji; telusuri navigasi, kategori, kartu, suara, hapus, dan konfirmasi. Coba memilih warna lewat HEX/saran/tombol +/- kanal RGB atau aksi penyesuaian slider tanpa drag.
  - **Diharapkan:** Aksi memiliki nama yang dapat dipahami dan status pilihan/nonaktif jelas. Nama kategori tetap membedakan tab tanpa bergantung pada warna saja; aksi penting tidak memerlukan drag presisi.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-UX-06 (P0): Navigasi ketika permintaan lambat.** **[B]**
  - **Catatan otomasi:** Perlu lingkungan yang dapat menunda respons API secara terkendali saat navigasi/logout berlangsung.
  - **Langkah/input:** Dalam koneksi lambat, mulai permintaan kelas/laporan, lalu kembali atau logout dan masuk akun lain sebelum respons selesai.
  - **Diharapkan:** Respons lama tidak membuka halaman lama, menampilkan data akun sebelumnya, atau menutup sesi akun baru. Tidak ada modal keberhasilan untuk aksi yang belum berhasil.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

- [v] **BB-UX-07 (P2): Pemakaian berulang.** **[B]**
  - **Catatan otomasi:** Putaran interaksi dan hitungan dapat diotomasi; perlu penilaian jeda yang mengganggu serta audio bertumpuk pada perangkat.
  - **Langkah/input:** Jalankan sepuluh putaran pilih kategori, susun/putar/hapus kalimat, buka pengaturan, kembali, dan lihat riwayat. Catat jeda atau macet yang mengganggu penggunaan.
  - **Diharapkan:** Tidak crash, kehilangan gambar, memutar suara bertumpuk, atau meninggalkan status loading yang tidak selesai. Perubahan jumlah riwayat mengikuti aksi yang benar-benar dilakukan.
  - **Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi.

## Pemeriksaan ColdDB tambahan, di luar blackbox UI murni

Checklist UI dapat membuktikan bahwa aktivitas Siswa diterima dan dihitung oleh
laporan Guru, tetapi tidak membuktikan semua baris metadata aset ada di ColdDB.
Belum ada halaman aplikasi untuk memeriksa seluruh metadata aset server.

Jika cakupan penerimaan juga mencakup metadata ColdDB, lakukan pemeriksaan
terpisah dengan pemilik lingkungan: keberadaan UUID/nama metadata aset kustom,
hasil edit/hapusnya, dan metadata builtin setelah seed manual. Gunakan akses
baca saja untuk verifikasi; catat database tujuan dan hasilnya pada laporan
terpisah. Panduan paket builtin ada di [BuiltinAssets.md](BuiltinAssets.md).
Jangan menyamakan keberhasilan melihat gambar lokal dengan keberhasilan seed ColdDB.

Pendaftaran builtin otomatis, backup kamus/file gambar, pemulihan lintas perangkat,
dan sinkronisasi background periodik bukan fitur yang dijanjikan build saat ini.
Tidak adanya fitur tersebut dicatat sebagai batas cakupan, bukan kasus yang lulus
karena dilewati atau gagal karena diasumsikan sudah tersedia.

## Pencatatan bug dan pengujian ulang

| ID bug | ID kasus | Perangkat/build | Langkah reproduksi | Diharapkan | Aktual | Bukti | Status/retest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Belum diisi | Belum diisi | Belum diisi | Belum diisi | Belum diisi | Belum diisi | Belum diisi | Belum diisi |

Untuk setiap perbaikan, ulangi kasus yang gagal beserta alur terkait yang dapat
terpengaruh. Simpan hasil pengujian sebelumnya; jangan menimpa riwayat kegagalan
hanya dengan mencentang ulang kasus.

## Ringkasan dan keputusan kesiapan

| Ukuran | Hasil sesi uji |
| --- | --- |
| Total kasus utama | 98 |
| Lulus | Belum dihitung |
| Gagal | Belum dihitung |
| Terhalang | Belum dihitung |
| Belum diuji | Belum dihitung dari catatan pelaksanaan; cakupan aktif 97 kasus |
| Tidak berlaku beserta alasan | 1: BB-AUTH-10, verifikasi email registrasi/login tidak diwajibkan pada build saat ini; tambahkan kasus bersyarat lain jika ada beserta alasannya |
| P0 gagal/terhalang/belum diuji | Belum dihitung |
| Bug terbuka dan dampaknya | Belum diisi |
| Keputusan dan penanggung jawab | Belum ditentukan |

- Aplikasi belum dinyatakan siap jika kasus P0 dalam cakupan penggunaan masih
  Gagal, Terhalang, atau Belum diuji, terutama komunikasi/audio, kehilangan data,
  pengiriman aktivitas utama dan pemisahan akun.
- Ketidaktersediaan fixture harus ditindaklanjuti atau disepakati sebagai batas
  cakupan oleh penanggung jawab; tidak otomatis menjadi Lulus/Tidak berlaku.
- Kasus P1/P2 yang belum lulus memerlukan catatan dampak dan keputusan penerimaan
  sebelum menyatakan build siap. Persentase lulus saja tidak menggantikan penilaian ini.
- Simpulkan kesiapan hanya untuk build, perangkat, dan lingkungan yang benar-benar
  diuji. Checklist ini tidak menyatakan iOS, seluruh Android, keamanan menyeluruh,
  atau efektivitas klinis telah diverifikasi.
