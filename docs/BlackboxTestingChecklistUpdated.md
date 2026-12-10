# Checklist Pengujian Blackbox TemanBicara — Format Tabel

Disusun 10 Desember 2026 dari [BlackboxTestingChecklist.md](BlackboxTestingChecklist.md)
untuk pengujian fungsional aplikasi Android dari sisi Siswa dan Guru. Tabel mengikuti
contoh pada `contoh template table.pdf`: **No**, **Skenario**, **Input**,
**Output yang Diharapkan**, dan **Hasil**. Setiap fitur memiliki tabel terpisah,
dengan nomor baris dimulai dari 1. ID kasus tetap digunakan untuk pelacakan.

Seluruh 98 kasus, prioritas, kategori otomasi, penanda `[v]`/`[ ]`, dan catatan
hasil disalin dari checklist sumber tanpa menjalankan pengujian. Penanda dan
status yang belum konsisten tetap dipertahankan; `[v]` tidak otomatis berarti
Lulus. Contoh hasil "Sesuai" pada PDF tidak digunakan sebagai hasil pengujian aplikasi ini.

Pengujian dilakukan melalui input, tindakan pengguna, suara, dan keluaran layar.
Pemeriksaan source code, tabel SQLite, trigger, migrasi, dan isi antrean internal
bukan langkah utama dalam checklist ini. Untuk pemeriksaan teknis tersebut,
gunakan [TestingChecklist.md](TestingChecklist.md).

## Kategori otomasi

Setiap kasus diberi satu penanda **[A]**, **[B]**, atau **[C]** pada kolom Skenario.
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

- Pada kolom Hasil, ubah penanda `[ ]` menjadi `[v]` setelah skenario dijalankan
  dan hasilnya dicatat. Penanda ditulis sebagai teks agar catatan sumber tetap utuh.
  Penanda `[v]` dapat berstatus **Lulus** atau **Gagal**, bukan otomatis lulus.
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
## Daftar tabel per fitur

| Tabel | Fitur | Jumlah kasus |
| --- | --- | ---: |
| 1 | Membuka aplikasi, sesi akun, dan navigasi | 6 |
| 2 | Pendaftaran akun Siswa dan Guru | 6 |
| 3 | Login dan logout | 3 |
| 4 | Pemulihan password | 6 |
| 5 | Aset bawaan dan perlindungan kamus asset default | 2 |
| 6 | Pembuatan dan pengaturan kamus | 8 |
| 7 | Pembuatan kata kustom | 4 |
| 8 | Pemilihan Kata tersimpan | 4 |
| 9 | Edit, reset, dan hapus aset | 4 |
| 10 | Katalog gambar dan penyusunan kalimat | 4 |
| 11 | Pemutaran suara dan aturan replay | 8 |
| 12 | Riwayat Penggunaan Siswa | 5 |
| 13 | Pengelolaan kelas oleh Guru | 4 |
| 14 | Kode gabung kelas | 4 |
| 15 | Keanggotaan Siswa dalam kelas | 4 |
| 16 | Laporan Riwayat Kelas dan Siswa untuk Guru | 8 |
| 17 | Offline, sinkronisasi, dan pemisahan akun | 10 |
| 18 | Tampilan, aksesibilitas, dan stabilitas Android | 7 |
| 19 | Verifikasi email legacy (tidak berlaku) | 1 |

Nomor tabel merupakan urutan dalam dokumen ini, bukan nomor bab skripsi.
Tabel 1–18 mencakup 97 kasus aktif; Tabel 19 menyimpan satu kasus legacy.

## 1. Membuka aplikasi, sesi akun, dan navigasi

**Tabel 1. Pengujian Membuka aplikasi, sesi akun, dan navigasi**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-APP-01 (P0): Instalasi/awal penggunaan tanpa akun aktif.** **[B]** | Buka instalasi uji yang belum mempunyai akun aktif.<br><br>**Catatan otomasi:** Perlu instalasi/build Android dengan kondisi awal tanpa sesi aktif. | Layar Masuk terbuka; logo dan formulir tampil; tidak crash atau masuk memakai akun buatan/shared. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-APP-02 (P0): Memulihkan akun setelah aplikasi ditutup.** **[B]** | Masuk sebagai S1, tutup/force stop, lalu buka lagi dengan jaringan tersedia. Ulangi sebagai T1.<br><br>**Catatan otomasi:** Perlu perangkat/emulator untuk memeriksa pemulihan penyimpanan sesi setelah force stop. | Akun yang benar dipulihkan dan menu Beranda mengikuti rolenya; tidak ada sakelar Siswa/Guru. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-APP-03 (P0): Membuka kembali akun lokal saat offline.** **[B]** | Setelah S1 berhasil masuk online dan katalog pernah dimuat, jangan Logout; force stop, putus akses jaringan, lalu buka kembali build yang mendukung startup offline.<br><br>**Catatan otomasi:** Perlu build yang dapat dibuka offline, suara Indonesia offline, dan pemutusan akses API yang nyata. | Sesi S1 dipulihkan dan langsung masuk Beranda tanpa meminta username/password. Katalog, suara offline yang telah disiapkan, dan riwayat lokal dapat digunakan; data akun lain tidak muncul. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-APP-04 (P0): Navigasi menu Siswa.** **[A]** | Sebagai S1, buka Katalog Gambar, Riwayat Penggunaan, dan Pengaturan Kelas; kembali ke Beranda dari masing-masing halaman. | Setiap menu membuka halaman yang sesuai, tidak berhenti di placeholder, dan tombol kembali dapat digunakan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-APP-05 (P0): Navigasi menu Guru.** **[A]** | Sebagai T1, buka Katalog Gambar, Pengaturan Kelas dan Siswa, daftar siswa, dan riwayat kelas; gunakan kembali/Beranda. | Halaman sesuai konteks kelas/akun; menu tidak menampilkan kelas T2 sebagai milik T1. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-APP-06 (P1): Membatalkan modal dan tombol Back Android.** **[B]** | Buka modal pembuatan/perubahan, isi draft tanpa konfirmasi, lalu gunakan Batal atau Back Android. Ulangi pada dialog kelas dan kode kelas.<br><br>**Catatan otomasi:** Perlu interaksi tombol Back Android pada modal native, selain pemeriksaan draft yang dapat diotomasi. | Modal ditutup tanpa menyimpan draft atau menjalankan aksi hapus/gabung; halaman asal tetap dapat digunakan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 2. Pendaftaran akun Siswa dan Guru

**Tabel 2. Pengujian Pendaftaran akun Siswa dan Guru**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-AUTH-01 (P0): Pendaftaran Siswa valid.** **[A]** | Pilih Siswa, isi username/email unik dan password valid beserta konfirmasinya; daftar dan konfirmasi keberhasilan. | Pendaftaran berhasil; setelah konfirmasi, akun masuk ke Beranda Siswa. Pendaftaran baru normal tidak mensyaratkan layar OTP tambahan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-AUTH-02 (P0): Pendaftaran Guru valid.** **[A]** | Daftar dengan role Guru dan identitas uji unik; konfirmasi keberhasilan. | Beranda Guru terbuka dan menyediakan pengelolaan kelas; akun tidak diperlakukan sebagai Siswa. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-AUTH-03 (P1): Field wajib dan pemilihan role.** **[A]** | Kirim formulir kosong; ulangi dengan satu field wajib kosong atau role belum dipilih, sementara field lainnya valid. | Validasi dapat dimengerti; akun tidak dibuat dan tidak masuk ke Beranda. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-AUTH-04 (P1): Batas username.** **[A]** | Uji panjang 2, 3, 32, dan lebih dari 32 karakter; uji huruf/angka/garis bawah serta spasi di tengah/simbol lain. Gunakan email unik untuk variasi valid. | Username valid menggunakan 3–32 huruf, angka, atau garis bawah. Input terlalu panjang dibatasi atau ditolak; input tidak valid tidak menghasilkan akun. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-AUTH-05 (P1): Password, konfirmasi, dan email tidak valid.** **[A]** | Dengan field lain valid, uji password 7/8/128/lebih dari 128 karakter, hanya spasi, konfirmasi berbeda, dan format email salah. Catat tiap variasi. | Password valid 8–128 karakter dan bukan hanya spasi; konfirmasi harus sama; email harus valid. Input yang melewati batas dibatasi atau ditolak tanpa crash. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-AUTH-06 (P1): Identitas pendaftaran sudah digunakan.** **[A]** | Daftar menggunakan username yang telah terdaftar; ulangi menggunakan email yang telah terdaftar. | Kesalahan ditampilkan tanpa membuat akun tambahan atau membuka akun pemilik identitas tersebut. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 3. Login dan logout

**Tabel 3. Pengujian Login dan logout**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-AUTH-07 (P0): Login valid untuk kedua role.** **[A]** | Setelah logout, masuk dengan S1; logout dan masuk dengan T1 menggunakan password yang benar. | Masing-masing memperoleh Beranda dan data akunnya sendiri; role tidak dapat ditukar lewat sakelar lokal. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-AUTH-08 (P0): Login kosong, salah, atau akun tidak dikenal.** **[A]** | Uji field kosong, username tidak dikenal, dan password salah; kemudian coba kredensial valid. | Upaya tidak valid tidak memberi akses akun; pesan kesalahan muncul; percobaan valid berikutnya dapat diproses tanpa restart. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-AUTH-09 (P0): Konfirmasi logout dan data lokal.** **[B]** | Sebagai S1 dengan data kustom, tekan Keluar Akun lalu Batal. Ulangi dan konfirmasi; tekan Back; putus jaringan dan buka ulang aplikasi. Pulihkan koneksi dan masuk kembali sebagai S1.<br><br>**Catatan otomasi:** Perlu data kustom, restart Android, dan pengaturan jaringan untuk membuktikan perilaku setelah Logout. | Batal mempertahankan sesi. Konfirmasi kembali ke Masuk; Back/restart offline tidak membuka akun yang sudah Logout, dan Login setelah Logout memerlukan API. Login online ulang mempertahankan data lokal S1. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 4. Pemulihan password

**Tabel 4. Pengujian Pemulihan password**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-REC-01 (P0): Pemulihan password berhasil.** **[B]** | Minta kode untuk email akun uji, masukkan kode valid, tetapkan password baru dan konfirmasi. Masuk dengan password lama lalu baru.<br><br>**Catatan otomasi:** Perlu email uji yang dapat menerima OTP dan menyerahkan kode yang diterima. | Konfirmasi keberhasilan tampil; password lama ditolak dan password baru dapat digunakan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-REC-02 (P1): Email kosong/tidak valid dan akun tidak dikenal.** **[A]** | Minta pemulihan menggunakan email kosong, format salah, dan email uji yang tidak terdaftar. | Respons ditangani dengan pesan yang dapat dipahami; formulir ganti password tidak terbuka tanpa verifikasi kode yang sah. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-REC-03 (P0): Kode pemulihan tidak sah.** **[B]** | Uji kode kurang dari enam angka, salah, dan kode yang sudah kedaluwarsa; setelah itu gunakan kode baru yang valid.<br><br>**Catatan otomasi:** Perlu kode email nyata beserta kondisi kedaluwarsa; mock OTP saja tidak membuktikan alur penuh. | Kode tidak sah tidak memberikan izin mengganti password; pemulihan masih dapat diteruskan dengan kode baru yang valid. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-REC-04 (P1): Kirim ulang kode dan batas permintaan.** **[B]** | Coba kirim ulang sebelum countdown selesai; setelah diperbolehkan, minta kode baru dan gunakan kode lama lalu baru. Jika batas server tercapai, ikuti waktu tunggu.<br><br>**Catatan otomasi:** Perlu akses email untuk membandingkan kode lama dan baru serta lingkungan yang mengizinkan pengujian batas permintaan. | Tombol mengikuti countdown; kode baru menggantikan kode lama; pembatasan server ditampilkan tanpa request berulang otomatis. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-REC-05 (P1): Validasi password baru.** **[B]** | Dengan izin reset masih berlaku, uji password kosong, kurang dari delapan karakter, hanya spasi, dan konfirmasi berbeda; lalu isi pasangan valid.<br><br>**Catatan otomasi:** Perlu menyelesaikan OTP email dahulu agar izin reset yang sah tersedia. | Input tidak valid tidak mengganti password. Pasangan valid dapat disimpan melalui alur konfirmasi biasa. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-REC-06 (P0): Izin reset kedaluwarsa dan meninggalkan halaman.** **[B]** | Biarkan izin pada halaman Ganti Password habis, lalu submit. Pada percobaan lain, kembali ke Masuk saat pesan pengembalian sedang ditampilkan.<br><br>**Catatan otomasi:** Perlu izin reset dari OTP nyata dan kondisi kedaluwarsa pada alur aplikasi. | Password tidak diganti; pesan kedaluwarsa dan pengembalian ke Lupa Password mengikuti jeda yang diinformasikan. Setelah keluar, navigasi lama tidak menarik pengguna kembali. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 5. Aset bawaan dan perlindungan kamus asset default

**Tabel 5. Pengujian Aset bawaan dan perlindungan kamus asset default**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-DICT-01 (P0): Isi awal katalog.** **[A]** | Buka katalog akun baru; telusuri kategori dan seluruh halaman asset default. Cocokkan jumlah per kategori dengan [BuiltinAssets.md](BuiltinAssets.md). | Ada 13 kategori tanpa nomor dan 98 gambar bawaan; asset default berisi seluruh gambar tersebut, termasuk halaman terakhir. Tidak muncul kartu dummy sebagai pengganti gambar valid. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-DICT-02 (P0): Perlindungan asset default.** **[A]** | Buka pengaturan kamus asset default; periksa aksi hapus dan tambah kata. Ubah warna/urutan, simpan, lalu buka ulang pengaturannya. | Tidak ada aksi hapus kamus atau penambahan kata kustom di dalamnya. Perubahan metadata yang diperbolehkan tidak menghilangkan perlindungan atau 98 asetnya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 6. Pembuatan dan pengaturan kamus

**Tabel 6. Pengujian Pembuatan dan pengaturan kamus**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-DICT-03 (P0): Membuat kamus valid.** **[B]** | Buat kamus dengan nama unik, sampul Gambar A, dan warna valid; konfirmasi dan buka katalog komunikasi.<br><br>**Catatan otomasi:** Perlu foto uji dan pemilihan sampul melalui galeri Android. | Kamus baru berada pada posisi pertama, menggunakan sampul/warna yang dipilih, dan dapat dibuka walaupun masih kosong. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-DICT-04 (P1): Validasi kamus baru.** **[B]** | Dengan pemilihan gambar/penyimpanan tidak sedang berlangsung, tekan Simpan tanpa nama, dengan nama hanya spasi, tanpa sampul, dan dengan HEX warna tidak valid, satu variasi per percobaan dengan field lain valid. Setelah pesan muncul, perbaiki isian lalu simpan kembali.<br><br>**Catatan otomasi:** Variasi yang memerlukan sampul valid membutuhkan foto uji/galeri; validasi teks dapat diotomasi. | Tombol tetap dapat ditekan meskipun isian belum valid. Nama kosong/hanya spasi menampilkan "Isi nama kamus terlebih dahulu.", sampul kosong menampilkan "Pilih gambar kamus terlebih dahulu.", dan HEX tidak valid menampilkan "Gunakan warna dengan format #RRGGBB." Kamus tidak tersimpan sampai semua isian valid. Setelah diperbaiki, penyimpanan dapat dilakukan tanpa membuka ulang modal. Selama memilih gambar atau menyimpan, tombol dinonaktifkan sementara untuk mencegah proses ganda. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-DICT-05 (P1): Batal membuat kamus atau memilih sampul.** **[B]** | Buka galeri lalu batalkan; isi draft kamus kemudian Batal/Back sebelum konfirmasi.<br><br>**Catatan otomasi:** Perlu membuka dan membatalkan pemilih gambar Android yang nyata. | Pembatalan galeri tidak merusak form; pembatalan pembuatan tidak menambah tab atau menyimpan draft. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-DICT-06 (P1): Mengubah metadata kamus.** **[B]** | Ubah nama, sampul ke Gambar B, dan warna kamus biasa; simpan, buka Katalog Gambar, lalu restart aplikasi.<br><br>**Catatan otomasi:** Perlu galeri Android serta pemeriksaan file sampul setelah restart. | Metadata baru konsisten di pengaturan dan komunikasi serta tetap tersimpan setelah restart. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-DICT-07 (P1): Pemilih warna dan draft.** **[B]** | Buka pemilih warna pada Buat Kamus dan Modifikasi Kamus; pilih hue pada roda, lalu ketuk/geser berlian ke putih, warna penuh, hitam, dan titik di antaranya. Setelah memilih hitam, ubah hue lalu pilih lagi warna pada berlian. Uji ketiga slider R/G/B dan tombol +/- hingga batas 0/255; saat drag pada roda, berlian, atau slider, gerakkan juga jari secara vertikal dan ke luar kontrol. Lepaskan jari, lalu coba scroll dari area di luar kontrol. Masukkan HEX, pilih saran warna, serta uji Batal dan Simpan secara terpisah.<br><br>**Catatan otomasi:** Interaksi dan nilai warna dapat diotomasi; kesesuaian roda, berlian, slider, dan preview pada perangkat perlu diperiksa pengguna. | Roda mengikuti lebar container dan berlian berada di tengah. Pointer, nilai R/G/B, preview, dan HEX konsisten; hue tetap dapat dipilih saat warna hitam/putih. Drag mempertahankan kontrol yang dipilih sejak awal dan tidak menggeser layar/modal, termasuk saat bergerak vertikal atau ke luar kontrol. Setelah jari dilepas, scroll di luar kontrol kembali berfungsi. Input HEX enam digit dan template saran warna tetap tersedia dengan perilaku sebelumnya. Warna tetap solid tanpa kanal transparansi. Selesai hanya menutup pemilih; perubahan permanen mengikuti konfirmasi kamus. Batal tidak menyimpan draft. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-DICT-08 (P1): Perubahan urutan kamus.** **[A]** | Pindahkan kamus ke awal/tengah/akhir; periksa daftar konfirmasi; batalkan satu percobaan dan konfirmasi percobaan lain. | Batal mempertahankan urutan lama; konfirmasi menyimpan urutan yang ditampilkan tanpa kehilangan kartu atau kamus lain. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 7 | **BB-DICT-09 (P0): Menghapus kategori/kamus biasa.** **[A]** | Pada kamus biasa berisi gambar, batalkan penghapusan terlebih dahulu, lalu ulangi dan konfirmasi. Buka ulang aplikasi. | Batal tidak mengubah data. Konfirmasi menghapus kamus; gambar tetap tersedia dalam Kata tersimpan dan gambar builtin tetap ada di asset default. Kamus yang dihapus tidak muncul kembali. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 8 | **BB-DICT-10 (P0): Kata kehilangan satu-satunya kamus.** **[B]** | Buat KataUjiA dengan foto unik hanya dalam satu kamus. Hapus kamus tersebut, buat kamus lain, lalu cari KataUjiA melalui Kata tersimpan.<br><br>**Catatan otomasi:** Perlu foto kustom dari galeri untuk memastikan gambar tetap tersedia setelah kamus satu-satunya dihapus. | Kata beserta gambarnya tetap dapat dipilih dan ditambahkan kembali; hilangnya keanggotaan tidak menghapus aset atau riwayatnya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 7. Pembuatan kata kustom

**Tabel 7. Pengujian Pembuatan kata kustom**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-WORD-01 (P0): Menambah kata kustom.** **[B]** | Pada kamus biasa, tambahkan label unik dan Gambar A dari galeri; konfirmasi; buka komunikasi dan restart aplikasi.<br><br>**Catatan otomasi:** Perlu foto dari galeri Android dan pemeriksaan persistensi gambar setelah restart. | Kata berada di urutan pertama kamus; label dan gambar benar, tetap tersedia setelah restart, dan dapat dimasukkan ke rangkaian kalimat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-WORD-02 (P1): Field wajib kata baru.** **[B]** | Coba menyimpan tanpa gambar, tanpa label, dan label hanya spasi; kemudian lengkapi form.<br><br>**Catatan otomasi:** Validasi dapat diotomasi; langkah melengkapi gambar dan menyimpan memerlukan galeri Android. | Form tidak menyimpan kata yang tidak valid; setelah dilengkapi, penyimpanan dapat dilakukan tanpa membuka ulang modal. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-WORD-03 (P1): Aturan kata duplikat.** **[B]** | Tambahkan variasi huruf besar/kecil dan spasi tepi dari kata yang ada dalam kamus yang sama. Ulangi pembuatan manual kata bernama sama di kamus berbeda.<br><br>**Catatan otomasi:** Aturan duplikat dapat diotomasi; pembuatan kata manual pada alur penuh memerlukan foto/galeri Android. | Duplikat dalam satu kamus ditolak. Kata bernama sama boleh ada pada kamus lain dan pilihan aset yang berbeda tetap dapat dibedakan lewat gambar/konteks kamus. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-WORD-04 (P1): Pembatalan galeri dan pembuatan kata.** **[B]** | Isi nama, buka galeri dan batalkan; lalu pilih gambar tetapi batalkan seluruh modal sebelum menyimpan.<br><br>**Catatan otomasi:** Perlu pembatalan galeri Android dan modal aplikasi secara nyata. | Batal galeri mempertahankan draft sebelumnya. Batal modal tidak menambah kata atau mengubah aset tersimpan. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 8. Pemilihan Kata tersimpan

**Tabel 8. Pengujian Pemilihan Kata tersimpan**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-WORD-05 (P0): Thumbnail seluruh pilihan tersimpan.** **[B]** | Pada kamus kosong, buka Kata tersimpan; telusuri lebih dari lima pilihan, termasuk gambar builtin dan kustom.<br><br>**Catatan otomasi:** Daftar dapat diotomasi; perlu gambar kustom persisten dan pemeriksaan thumbnail yang benar-benar tampil di Android. | Semua pilihan yang memenuhi syarat dapat dijangkau. Gambar yang tersedia tampil sebagai thumbnail utuh, bukan placeholder; nama dan daftar kamusnya sesuai. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-WORD-06 (P0): Memakai kata builtin yang sudah ada.** **[A]** | Pilih kata builtin dari daftar, periksa preview besar dan nama; konfirmasi, lalu lihat kata yang sama pada kamus asal dan target. | Preview tampil dan pemilihan gambar terkunci. Kata ditambahkan ke target di posisi pertama tanpa menghilangkan kata pada kamus asal. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-WORD-07 (P0): Memakai kata kustom dan mengganti pilihan.** **[B]** | Pilih satu kata tersimpan, buka lagi daftar dan pilih kata kustom lain; periksa preview; konfirmasi ke target.<br><br>**Catatan otomasi:** Perlu dua gambar kustom untuk membuktikan pergantian preview dan penggunaan aset bersama. | Nama dan gambar mengikuti pilihan terakhir, bukan pilihan lama. Aset asal tetap tersedia; perubahan berikutnya pada aset bersama terlihat pada kedua kamus. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-WORD-08 (P1): Mengedit nama setelah memilih kata tersimpan.** **[B]** | Pilih kata tersimpan, edit atau kosongkan namanya, lalu ketik kembali nama awal. Pilih gambar manual dan lanjutkan mengedit label.<br><br>**Catatan otomasi:** Perlu memilih gambar manual melalui galeri; pelepasan pilihan dan perubahan label dapat diotomasi. | Edit pertama melepas pilihan dan preview tersimpan serta membuka galeri; mengetik ulang tidak memilih aset otomatis. Gambar yang dipilih manual tetap ada saat label diedit. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 9. Edit, reset, dan hapus aset

**Tabel 9. Pengujian Edit, reset, dan hapus aset**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-WORD-09 (P0): Mengubah label aset bersama.** **[A]** | Pakai satu aset pada dua kamus. Ubah label dari salah satunya; lalu coba label yang berbenturan dengan kata lain dalam salah satu kamus tersebut. | Perubahan valid tampil di kedua kamus. Benturan kata ditolak tanpa menyimpan perubahan sebagian atau merusak gambar sebelumnya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-WORD-10 (P0): Mengganti gambar dan mempertahankan riwayat.** **[B]** | Rekam penggunaan KataUjiA dengan Gambar A; ubah gambar aset menjadi B; lihat katalog terkait dan riwayat sebelumnya.<br><br>**Catatan otomasi:** Perlu dua foto, pemutaran yang diterima TTS, dan pemeriksaan gambar lama/baru pada riwayat Android. | Katalog memakai gambar baru di semua kamus terkait; riwayat lama mempertahankan label/gambar saat digunakan. Rekam berikutnya memakai tampilan baru. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-WORD-11 (P0): Reset dan larangan hapus builtin.** **[B]** | Personalisasikan nama/gambar builtin; buka editor dan batalkan reset; ulangi lalu konfirmasi reset. Periksa aksi hapus dan riwayat lama.<br><br>**Catatan otomasi:** Perlu personalisasi gambar serta riwayat sebelum reset untuk membuktikan keseluruhan skenario. | Batal mempertahankan personalisasi; reset mengembalikan nama/gambar bawaan pada seluruh kamus terkait. Builtin tidak dapat dihapus dan riwayat lama tidak berubah maknanya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-WORD-12 (P0): Menghapus aset kustom.** **[B]** | Pakai satu aset kustom di dua kamus dan rekam penggunaannya. Batalkan hapus, lalu ulangi dan konfirmasi; restart dan periksa kedua kamus, pilihan tersimpan, serta riwayat.<br><br>**Catatan otomasi:** Perlu aset/foto kustom dan riwayat, lalu pemeriksaan persistensi setelah restart Android. | Setelah konfirmasi, aset hilang dari semua kamus dan pilihan tersimpan; tidak muncul kembali. Kalimat historis beserta snapshotnya tetap dapat dilihat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 10. Katalog gambar dan penyusunan kalimat

**Tabel 10. Pengujian Katalog gambar dan penyusunan kalimat**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-PECS-01 (P0): Navigasi kategori dan halaman gambar.** **[A]** | Pilih beberapa kamus, termasuk asset default; gunakan panah kategori dan panah atas/bawah gambar hingga batas awal/akhir. | Kartu sesuai kamus terpilih; halaman dapat ditelusuri seluruhnya tanpa kartu hilang/berulang karena paging; tombol batas dinonaktifkan sesuai kondisi. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-PECS-02 (P0): Urutan dan pengulangan kartu.** **[A]** | Susun kartu lintas kategori, termasuk kartu yang sama dua kali; lanjutkan sampai rangkaian melebihi lebar layar. | Rangkaian mengikuti urutan ketukan, mengizinkan pengulangan, dan dapat digeser tanpa mengganti atau menghilangkan kartu sebelumnya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-PECS-03 (P0): Menghapus satu kartu dari rangkaian.** **[A]** | Ketuk satu kartu dalam rangkaian yang berisi pengulangan kartu tersebut. | Hanya kemunculan yang diketuk terhapus; kemunculan lain, urutan kartu tersisa, dan aset katalog tetap ada. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-PECS-04 (P0): Mengosongkan rangkaian.** **[A]** | Susun kalimat lalu tekan hapus semua; periksa tombol pada rangkaian kosong dan susun ulang. | Semua kartu rangkaian terhapus; katalog/riwayat lama tidak terhapus; petunjuk rangkaian kosong muncul dan penyusunan berikutnya berfungsi. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 11. Pemutaran suara dan aturan replay

A dan B pada urutan replay merupakan dua rangkaian kartu yang berbeda; gunakan satu kunjungan Katalog untuk setiap urutan yang diminta. Penanda **[A]**, **[B]**, dan **[C]** di samping ID tetap menunjukkan kategori otomasi.

**Tabel 11. Pengujian Pemutaran suara dan aturan replay**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-PECS-05 (P0): Suara otomatis Bahasa Indonesia.** **[C]** | Dengan suara Indonesia tersedia, susun Aku, mau, minum lalu tekan suara. Ulangi dengan label kustom dan label beberapa kata.<br><br>**Catatan otomasi:** Keterdengaran, urutan ucapan, dan pelafalan label harus dinilai dengan mendengarkan audio nyata. | Urutan suara mengikuti label efektif, termasuk label kustom; tidak perlu membuka pengaturan suara aplikasi. Status pemutaran tidak macet setelah selesai. Nilai keterdengaran dicatat dari audio nyata. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-PECS-06 (P0): Tombol suara saat kosong.** **[B]** | Buka katalog dengan rangkaian kosong, coba tombol suara; kemudian isi satu kartu dan periksa kembali.<br><br>**Catatan otomasi:** Status tombol dan jumlah riwayat dapat diotomasi; perlu memastikan tidak ada audio saat kosong serta suara siap saat berisi. | Rangkaian kosong tidak mengeluarkan suara atau membuat kalimat historis; setelah tersedia isi dan suara siap, pemutaran dapat diminta. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-PECS-07 (P0): Tekanan suara berulang saat sibuk.** **[B]** | Putar kalimat cukup panjang dan tekan suara berkali-kali selama penyiapan/pembacaan. Periksa riwayat setelah seluruh percobaan selesai.<br><br>**Catatan otomasi:** Ketukan dan hitungan riwayat dapat diotomasi; pengguna perlu memastikan audio tidak bertumpuk. | Tidak ada suara bertumpuk atau antrean pemutaran akibat ketukan tambahan; satu permintaan yang diterima hanya menghasilkan satu kalimat tercatat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-PECS-08 (P0): Memutar ulang kalimat yang tidak berubah.** **[B]** | Dalam satu kunjungan Katalog, putar A sampai selesai, lalu putar ulang A tanpa mengedit atau mengosongkan rangkaian. Baru setelah itu buka riwayat.<br><br>**Catatan otomasi:** Hitungan replay dapat diotomasi; pengguna perlu memastikan pemutaran kedua benar-benar bersuara. | Pemutaran kedua bersuara lagi, tetapi kalimat tercatat bertambah satu untuk kedua pemutaran tersebut. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-PECS-09 (P1): Perubahan rangkaian dan aturan replay.** **[B]** | Pada kunjungan baru, putar A, ubah ke B lalu kembali A tanpa memainkan B, dan putar A. Pada kunjungan terpisah, putar A, B, A tanpa clear-all di antaranya.<br><br>**Catatan otomasi:** Aturan hitungan dapat diotomasi; perlu suara Indonesia siap dan penyelesaian pemutaran nyata untuk urutan alur UI. | Urutan pertama mencatat satu kalimat; urutan kedua mencatat tiga. Pengeditan saja tidak dianggap kalimat yang diputar. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-PECS-10 (P0): Clear-all membuka pencatatan baru.** **[B]** | Dalam satu kunjungan, putar A, kosongkan rangkaian, susun A yang sama dan putar lagi; baru kemudian buka riwayat.<br><br>**Catatan otomasi:** Aturan clear-all dapat diotomasi; perlu suara siap untuk dua permintaan pemutaran pada alur penuh. | Dua permintaan tersebut tercatat sebagai dua kalimat karena ada batas clear-all di antaranya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 7 | **BB-PECS-11 (P1): Suara Indonesia tidak tersedia.** **[B]** | Gunakan perangkat uji tanpa suara Indonesia. Buka katalog; kemudian siapkan suara melalui pengaturan Android, kembali, dan gunakan Coba lagi suara.<br><br>**Catatan otomasi:** Perlu mengatur ketersediaan suara Indonesia lewat pengaturan TTS Android. | Ada petunjuk penyiapan, bukan pemilihan bahasa lain diam-diam. Menambah kartu tetap bisa dilakukan; retry tidak memutar otomatis dan pengguna dapat mencoba suara setelah siap. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 8 | **BB-PECS-12 (P0): Pembatalan audio dan background.** **[B]** | Pada percobaan terpisah selama pembacaan, tekan clear-all, kembali ke Beranda, atau pindahkan aplikasi ke background. Kembali ke aplikasi setelahnya.<br><br>**Catatan otomasi:** Pembatalan dapat diotomasi sebagian; perlu mendengarkan penghentian audio dan memeriksa background/foreground Android. | Audio dihentikan dan tidak melanjutkan otomatis. UI dapat dipakai kembali; kalimat yang sudah diterima sebelum pembatalan tidak wajib dihapus dari riwayat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 12. Riwayat Penggunaan Siswa

**Tabel 12. Pengujian Riwayat Penggunaan Siswa**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-HIST-01 (P1): Riwayat kosong.** **[A]** | Dengan akun tanpa kalimat tercatat dalam 72 jam terakhir, buka Riwayat Penggunaan. | Pesan belum ada riwayat ditampilkan tanpa data contoh yang menyerupai penggunaan nyata. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-HIST-02 (P0): Isi dan urutan kalimat historis.** **[B]** | Rekam dua kalimat berbeda, termasuk kartu berulang; buka Riwayat Penggunaan setelah keluar dari Katalog.<br><br>**Catatan otomasi:** Perlu kalimat yang diterima TTS dan gambar nyata untuk membandingkan urutan, label, gambar, dan waktu pada layar. | Ada dua tambahan kalimat; urutan kartu, label, gambar, dan waktu sesuai penggunaan. Kartu berulang tidak digabung menjadi satu. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-HIST-03 (P0): Pilih/hapus kartu tanpa memutar.** **[A]** | Catat jumlah riwayat awal; buka Katalog, pilih beberapa kartu, hapus sebagian/semua tanpa menekan suara; kembali ke riwayat. | Tidak ada tambahan kalimat tercatat hanya karena pemilihan/penghapusan kartu. Riwayat kalimat tidak disamakan dengan jumlah event pilihan kartu. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-HIST-04 (P0): Keluar dan pemulihan setelah force stop.** **[B]** | Rekam satu kalimat, tambahkan kartu lain tanpa memutar, lalu force stop. Buka kembali akun yang sama, Katalog, dan Riwayat. Ulangi dengan keluar Katalog secara normal.<br><br>**Catatan otomasi:** Perlu suara siap, force stop, dan pembukaan ulang Android untuk membuktikan riwayat tetap tersimpan. | Riwayat yang sudah tersimpan tetap ada; saat masuk Katalog kembali, rangkaian dimulai kosong dan dapat digunakan tanpa menggandakan kalimat lama. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-HIST-05 (P1): Batas waktu dan daftar panjang.** **[B]** | Gunakan akun uji dengan kalimat dalam dan di luar 72 jam terakhir serta cukup data untuk Tampilkan Lebih Banyak. Telusuri semua hasil yang masih memenuhi batas.<br><br>**Catatan otomasi:** Perlu fixture riwayat berumur lebih dari 72 jam dan data cukup panjang tanpa mengubah aturan aplikasi. | Kalimat di luar jendela tidak tampil; hasil tambahan tidak menggandakan/melewatkan kalimat. Jika usia data tidak tersedia, catat bagian batas waktu sebagai Terhalang. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 13. Pengelolaan kelas oleh Guru

Jalankan uji penghapusan kelas setelah pengujian laporan untuk kelas tersebut
selesai, atau gunakan kelas uji lain agar data prasyarat tidak ikut hilang.

**Tabel 13. Pengujian Pengelolaan kelas oleh Guru**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-CLASS-01 (P0): Daftar kelas dan pemisahan Guru.** **[A]** | Buka daftar kelas sebagai T1 lalu T2; sertakan Guru baru yang belum mempunyai kelas. Periksa kolom Tahun terhadap tahun pembuatan kelas yang diketahui dari fixture/catatan awal; sertakan kelas dari tahun berbeda jika tersedia. | Setiap Guru melihat kelas yang dikelolanya sendiri; akun tanpa kelas mendapat keadaan kosong yang dapat ditindaklanjuti dengan Tambah Kelas. Tahun berupa empat digit dari `created_at`, bukan tanda "-", tahun bergabung, atau penggantian otomatis dengan tahun perangkat. Keterangan di bawah tabel menjelaskan tahun pembuatan kelas. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-CLASS-02 (P0): Membuat kelas.** **[A]** | Sebagai T1, buat kelas dengan nama uji unik, catat tahun saat pembuatan dalam UTC, konfirmasi, lalu buka ulang/refresh halaman dan login ulang. Periksa kolom Tahun pada setiap tahap. | Kelas tersimpan, tetap menjadi milik T1 dan mulai tanpa siswa; bukan hanya kartu sementara di layar. Tahun langsung mengikuti tahun `created_at` kelas baru dan tetap sama setelah refresh maupun login ulang. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-CLASS-03 (P1): Batal, nama kosong, dan ketukan ganda.** **[A]** | Batalkan draft kelas; coba nama kosong/hanya spasi; pada percobaan valid tekan konfirmasi cepat beberapa kali. | Batal/input tidak valid tidak membuat kelas. Ketukan ganda selama satu proses tidak membuat beberapa kelas atau beberapa modal keberhasilan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-CLASS-12 (P0): Guru menghapus seluruh kelas.** **[A]** | Pada kelas uji beranggota, batalkan hapus lalu ulangi dan konfirmasi. Refresh Guru dan Siswa; coba kode kelas lama. | Kelas dan seluruh keanggotaannya hilang; kode lama tidak dapat dipakai; kelas lain dan akun siswa tidak terhapus. Hasil tetap sama setelah login ulang. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 14. Kode gabung kelas

**Tabel 14. Pengujian Kode gabung kelas**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-CLASS-04 (P0): Membuat dan mengambil kode aktif.** **[A]** | Buka Tambah Siswa untuk Kelas A, catat kode/countdown, tutup dan buka kembali sebelum habis. | Kode tersedia dengan masa berlaku sekitar sepuluh menit sejak dibuat. Pembukaan ulang memakai kode aktif yang sama dan sisa waktu berkurang, bukan direset. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-CLASS-05 (P0): Salin kode kelas.** **[B]** | Dengan kode aktif terlihat, tekan Salin kode kelas. Tempelkan ke kolom teks pada perangkat Guru yang sama dan bandingkan dengan kode di dialog; jangan mengirim teks tersebut. Jika memakai perangkat Siswa terpisah, masukkan kode yang telah diperiksa secara manual pada perangkat Siswa. Jika berganti akun pada perangkat yang sama, kode dapat ditempelkan dari clipboard perangkat tersebut. Jika dialog kedaluwarsa, ambil kode aktif dahulu lalu ulangi penyalinan.<br><br>**Catatan otomasi:** Perlu memeriksa clipboard Android yang nyata; dua perangkat tidak otomatis berbagi clipboard. | Isi clipboard tepat sama dengan kode aktif yang ditampilkan, bukan kode lama/kosong. Selama belum kedaluwarsa atau diganti, kode dapat dipakai Siswa untuk bergabung. Tidak ada tuntutan clipboard otomatis berpindah antarperangkat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-CLASS-06 (P1): Membuat kode baru.** **[A]** | Catat kode lama, buat kode baru secara eksplisit, lalu coba kode lama dan baru pada Siswa yang belum bergabung. | Kode berubah; kode lama ditolak dan kode baru berlaku dengan countdown baru. Tidak ada perubahan keanggotaan hanya karena kode dibuat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-CLASS-07 (P1): Kode kedaluwarsa.** **[A]** | Tunggu kode habis, coba salin/pakai kode lama; gunakan aksi mengambil kode aktif atau membuat kode baru yang tersedia. | Kedaluwarsa jelas dan kode lama tidak diterima. Dialog dapat memperoleh kode yang dapat dipakai kembali tanpa membuka ulang seluruh aplikasi. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 15. Keanggotaan Siswa dalam kelas

**Tabel 15. Pengujian Keanggotaan Siswa dalam kelas**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-CLASS-08 (P0): Siswa bergabung dengan kode valid.** **[A]** | Sebagai S1 yang belum menjadi anggota A, masukkan kode aktif dan konfirmasi keberhasilan; buka ulang kelas S1 dan refresh roster T1. Bandingkan Tahun pada Pengaturan Kelas Siswa dengan tahun pembuatan kelas pada daftar Guru. | A muncul pada S1; S1 muncul pada roster A dan jumlah siswa bertambah satu setelah data diperbarui. Tahun di sisi Siswa sama dengan tahun pembuatan kelas di sisi Guru, bukan tahun S1 bergabung; keterangan tabel menjelaskan tahun pembuatan kelas. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-CLASS-09 (P0): Kode salah dan bergabung ulang.** **[A]** | Uji input kosong, format salah, kode tidak dikenal, dan kode valid untuk kelas yang sudah diikuti S1. | Kode tidak valid tidak menambah keanggotaan. Penggunaan ulang kode valid tidak menggandakan S1 atau menghilangkan statistik keanggotaan aktifnya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-CLASS-10 (P0): Siswa keluar kelas.** **[A]** | S1 mengikuti dua kelas; batalkan keluar dari salah satunya, lalu ulangi dan konfirmasi. Perbarui daftar S1 dan roster Guru terkait. | Batal mempertahankan anggota. Konfirmasi menghapus hanya keanggotaan yang dipilih; kelas lain, akun, katalog lokal, dan riwayat S1 tetap ada. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-CLASS-11 (P0): Guru mengeluarkan siswa.** **[A]** | T1 memilih S1 pada roster A; batalkan hapus dahulu, lalu konfirmasi; buka ulang pengaturan kelas S1. | Setelah konfirmasi S1 tidak lagi menjadi anggota A; siswa lain tetap ada. Akun S1 dan data komunikasinya tidak dihapus. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 16. Laporan Riwayat Kelas dan Siswa untuk Guru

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

**Tabel 16. Pengujian Laporan Riwayat Kelas dan Siswa untuk Guru**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-REPORT-01 (P1): Laporan tanpa siswa atau tanpa aktivitas.** **[A]** | T1 membuka riwayat kelas kosong, lalu kelas beranggota yang belum mempunyai kalimat eligible di server. | Pesan keadaan kosong sesuai kondisi; tidak ada grafik/data contoh yang diklaim sebagai aktivitas nyata. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-REPORT-02 (P0): Perhitungan dua kalimat terkontrol.** **[B]** | Jalankan urutan Aku mau minum / Aku minum di atas, lalu refresh laporan sebagai T1.<br><br>**Catatan otomasi:** Perlu suara siap dan dua sesi Siswa/Guru untuk memverifikasi alur dari pemutaran sampai laporan. | Penambahan kalimat, total kata dan frekuensi sama dengan tabel acuan. Grafik dan tabel per siswa menggunakan angka yang konsisten. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-REPORT-03 (P0): Pilihan kartu dan preview Guru tidak menaikkan laporan.** **[B]** | Catat statistik; S1 memilih kartu tanpa memutar. Secara terpisah, T1 memakai Katalog dan suara dalam mode akunnya sendiri. Kirim pekerjaan S1 dan refresh laporan.<br><br>**Catatan otomasi:** Perlu preview suara Guru dan sesi Siswa terpisah; agregasi serta otorisasi dapat diotomasi. | Tidak ada tambahan kalimat/frekuensi kata dari pilihan saja atau preview Guru. Aktivitas tidak dikaitkan ke siswa secara palsu. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-REPORT-04 (P0): Hanya siswa yang masih aktif.** **[B]** | Dengan statistik S1/S2 sudah terlihat, keluarkan S1 dari A dan refresh laporan; pertahankan S2 sebagai anggota aktif.<br><br>**Catatan otomasi:** Perlu aktivitas S1/S2 yang sudah terkirim sebagai data awal sebelum menguji penghapusan keanggotaan. | S1 tidak lagi muncul dalam laporan A; data eligible S2 tetap ada. Riwayat lokal S1 tidak ikut hilang. | Penanda: [ ]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-REPORT-05 (P0): Batas sejak bergabung dan bergabung kembali.** **[B]** | Buat kalimat S2 sebelum bergabung, lalu setelah bergabung A. Keluar dan gabung kembali; lihat laporan sebelum dan setelah membuat kalimat baru pada keanggotaan kedua.<br><br>**Catatan otomasi:** Perlu aktivitas nyata sebelum/sesudah bergabung dan bergabung kembali pada sesi terpisah. | Aktivitas sebelum keanggotaan aktif tidak dihitung. Bergabung kembali memulai cakupan baru; hanya aktivitas sejak bergabung kembali yang eligible. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-REPORT-06 (P0): Label historis setelah edit/hapus aset.** **[B]** | Rekam dan kirim kalimat dengan label KataUjiA; ubah label menjadi KataUjiB dan rekam lagi. Hapus aset kustom setelah data terkirim; refresh laporan.<br><br>**Catatan otomasi:** Perlu aset kustom dan aktivitas terkirim sebelum/sesudah edit label serta penghapusan. | Frekuensi historis tetap memakai label saat dipakai; perubahan/hapus aset tidak mengubah seluruh masa lalu menjadi label baru atau menghapus statistik lama. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 7 | **BB-REPORT-07 (P0): Gagal memuat laporan dan pemulihan.** **[B]** | Setelah laporan pernah tampil, putus akses API pada perangkat Guru lalu refresh. Pulihkan akses dan coba lagi.<br><br>**Catatan otomasi:** Perlu memutus dan memulihkan akses API pada lingkungan uji tanpa mengganggu data lain. | Loading/kesalahan terlihat; angka lama tidak ditampilkan seolah hasil refresh berhasil. Retry menampilkan data server setelah berhasil; tidak ada data kelas/akun lain. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 8 | **BB-REPORT-08 (P1): Peringkat panjang dan arti grafik.** **[B]** | Buat aktivitas eligible dengan lebih dari 20 label berbeda dan beberapa frekuensi seri; kirim lalu tampilkan hasil tambahan pada laporan Guru.<br><br>**Catatan otomasi:** Perlu lebih dari 20 label dengan aktivitas eligible di server; setelah data siap, angka dan paging dapat diotomasi. | Semua peringkat dapat dijangkau; jumlah kemunculan sesuai total penggunaan kata. Grafik kata teratas menunjukkan frekuensi kata, bukan jumlah kalimat; seri tidak menimbulkan angka negatif/tidak konsisten. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 17. Offline, sinkronisasi, dan pemisahan akun

Kasus pengiriman diamati melalui laporan Guru di sesi terpisah. Tindakan Guru
hanya mengirim antrean akun Guru, bukan antrean Siswa. Refresh laporan bukan
perintah untuk membaca SQLite milik perangkat Siswa.

**Tabel 17. Pengujian Offline, sinkronisasi, dan pemisahan akun**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-SYNC-01 (P0): Aktivitas online sampai ke Guru.** **[B]** | S1 aktif di A membuat kalimat baru saat API terjangkau; lakukan aksi relevan bila ada data tertunda; T1 refresh laporan.<br><br>**Catatan otomasi:** Perlu lingkungan API/database uji, suara siap, serta dua sesi Siswa/Guru untuk mengamati hasil akhir. | Kalimat muncul pada riwayat lokal dan menambah laporan server setelah pengiriman berhasil. Tidak diperlukan seed event manual. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-SYNC-02 (P0): Komunikasi offline.** **[B]** | Setelah akun, katalog dan suara siap, putus koneksi; pilih kartu builtin/kustom, putar kalimat, dan buka riwayat lokal.<br><br>**Catatan otomasi:** Perlu suara offline terpasang, foto kustom persisten, pemutusan akses API, dan pemeriksaan audio nyata. | Gambar, penyusunan, suara offline yang telah disiapkan, dan riwayat tetap berfungsi. Kegagalan jaringan tidak menghalangi komunikasi lokal atau mengklaim laporan Guru telah diperbarui. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-SYNC-03 (P0): Internet kembali tanpa aksi, lalu aksi berikutnya.** **[B]** | S1 membuat kalimat offline dan tetap di Katalog. Pulihkan koneksi tanpa memilih kartu/keluar/login ulang; T1 refresh dari perangkat lain. Lalu S1 memilih kartu dan T1 refresh kembali.<br><br>**Catatan otomasi:** Perlu kendali jaringan Siswa dan sesi Guru terpisah agar pemulihan koneksi tidak tercampur aksi pemicu. | Pulihnya koneksi/foreground saja tidak mengirim data. Aksi S1 berikutnya memicu pengiriman tertunda; laporan akhirnya bertambah sesuai kalimat yang direkam. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-SYNC-04 (P0): Internet tersedia tetapi API gagal.** **[B]** | Gunakan lingkungan uji dengan API tidak dapat dijangkau sementara jaringan perangkat aktif; S1 membuat kalimat. Pulihkan API dan lakukan aksi relevan berikutnya.<br><br>**Catatan otomasi:** Perlu mengondisikan API tidak terjangkau saat jaringan perangkat tetap aktif, lalu memulihkannya. | Data lokal tetap tersedia; tidak ada keberhasilan palsu. Setelah API pulih dan aksi dilakukan, laporan Guru menerima aktivitas tertunda tanpa mengharuskan S1 membuat ulang kalimat. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-SYNC-05 (P0): Data offline bertahan setelah proses berhenti.** **[B]** | Rekam beberapa kalimat offline, force stop, buka lagi akun yang sama; periksa riwayat; pulihkan jaringan dan lakukan aksi pengiriman.<br><br>**Catatan otomasi:** Perlu build offline, suara siap, force stop, kendali jaringan, dan sesi Guru untuk verifikasi pengiriman. | Kalimat tersimpan tidak hilang dan kemudian muncul di laporan setelah berhasil dikirim, masing-masing satu kali. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-SYNC-06 (P0): Antrean tidak terkirim sebagai akun lain.** **[B]** | S1 merekam kalimat unik saat offline lalu logout; masuk sebagai S2 saat online dan gunakan aplikasi. Setelah diperiksa oleh Guru, masuk lagi sebagai S1 dan lakukan aksi pengiriman.<br><br>**Catatan otomasi:** Perlu dua akun Siswa, satu sesi Guru, serta kendali offline/online untuk memeriksa identitas pengiriman. | Riwayat/katalog privat S1 tidak tampil sebagai data S2; kalimat tertunda S1 tidak dihitung atas nama S2. Ketika S1 kembali, data dapat terkirim atas nama S1. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 7 | **BB-SYNC-07 (P0): Logout tidak menghapus personalisasi lokal.** **[B]** | S1 membuat kamus/kata/foto unik dan riwayat, logout; masuk S2 dan periksa; kembali masuk S1 pada instalasi yang sama.<br><br>**Catatan otomasi:** Perlu foto/kamus kustom dan dua akun pada instalasi Android yang sama untuk memeriksa isolasi file. | S2 memperoleh data pribadinya sendiri. S1 memperoleh kembali data lokalnya, termasuk foto kustom; kesamaan aset builtin antar akun adalah hal yang diharapkan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 8 | **BB-SYNC-08 (P1): Gangguan saat pengiriman dan percobaan ulang.** **[B]** | Pada lingkungan uji, ganggu koneksi saat aktivitas baru sedang dikirim; pulihkan dan lakukan aksi relevan beberapa kali; bandingkan kenaikan laporan terhadap kalimat yang benar-benar dibuat.<br><br>**Catatan otomasi:** Perlu memicu gangguan tepat saat upload, misalnya melalui proxy/lingkungan uji yang dikendalikan. | Tidak ada kalimat hilang atau hitungan ganda setelah pemulihan. Jika kegagalan saat pengiriman tidak berhasil dipicu, catat Terhalang untuk kondisi itu; online normal tidak membuktikannya. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 9 | **BB-SYNC-09 (P1): Batas sinkronisasi antarperangkat.** **[B]** | Setelah S1 membuat kamus/foto kustom pada perangkat pertama, masuk sebagai S1 pada instalasi uji kedua yang belum memiliki data lokal tersebut; periksa katalog dan laporan Guru.<br><br>**Catatan otomasi:** Perlu dua instalasi/perangkat independen dengan akun yang sama dan foto kustom di perangkat pertama. | Aset builtin tersedia, tetapi kamus/file gambar/personalisasi perangkat pertama tidak dianggap otomatis dipulihkan dari cloud. Laporan server dapat tetap memuat aktivitas yang sudah terkirim. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 10 | **BB-SYNC-10 (P0): Edit/hapus lokal sebelum jaringan pulih.** **[B]** | Saat offline, buat dan edit kata kustom; rekam penggunaannya, lalu hapus asetnya. Pulihkan akses, lakukan aksi relevan dan restart aplikasi.<br><br>**Catatan otomasi:** Perlu galeri Android, suara siap, kendali jaringan, serta pemeriksaan riwayat dan laporan setelah penghapusan. | Aset yang telah dihapus tidak muncul kembali di katalog. Riwayat lokal/laporan yang memenuhi syarat tetap mempertahankan label historis setelah pengiriman berhasil. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 18. Tampilan, aksesibilitas, dan stabilitas Android

**Tabel 18. Pengujian Tampilan, aksesibilitas, dan stabilitas Android**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-UX-01 (P0): Ponsel portrait dan keyboard.** **[C]** | Jalankan form login/daftar/pemulihan, edit katalog, dialog kode, dan laporan pada ponsel portrait; buka keyboard pada field bagian bawah.<br><br>**Catatan otomasi:** Keterbacaan dan keterjangkauan field/tombol dengan keyboard pada ponsel perlu dinilai langsung. | Field aktif, pesan validasi dan tombol konfirmasi dapat dijangkau dengan scroll; tidak tertutup permanen atau terpotong keluar layar. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 2 | **BB-UX-02 (P0): Tablet landscape.** **[C]** | Ulangi layar utama pada tablet landscape, termasuk password tersembunyi, daftar Kata tersimpan, katalog/setting, pemilih warna dan laporan.<br><br>**Catatan otomasi:** Kesesuaian gambar, label, jarak kontrol, dan password pada tablet landscape perlu dinilai langsung. | Gambar beserta label terlihat; kategori dan panah navigasi dapat ditekan; tombol Buat Kamus memiliki jarak dari panah kiri; karakter password tidak memiliki spasi berlebihan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 3 | **BB-UX-03 (P1): Perubahan orientasi.** **[B]** | Jika rotasi didukung build, ubah portrait/landscape saat modal berisi draft, saat daftar terbuka, dan setelah menyusun kalimat.<br><br>**Catatan otomasi:** Perlu perangkat/build yang mendukung rotasi; perubahan orientasi dan state kemudian dapat dibantu otomasi. | Layout menyesuaikan tanpa crash, penyimpanan ganda, atau menekan aksi otomatis. Catat batas orientasi build bila rotasi dikunci. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 4 | **BB-UX-04 (P1): Ukuran teks sistem besar.** **[C]** | Atur teks Android besar/200% jika tersedia; periksa nama kamus panjang, petunjuk, error, modal konfirmasi, pilihan kata dan laporan.<br><br>**Catatan otomasi:** Keterbacaan dan kemudahan menjangkau informasi pada ukuran teks besar perlu dinilai langsung. | Informasi dan aksi penting tetap terbaca/dapat dijangkau; tidak terjadi scroll horizontal pada keseluruhan halaman karena overflow yang tidak disengaja. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 5 | **BB-UX-05 (P1): TalkBack dan kontrol tanpa drag.** **[C]** | Aktifkan TalkBack pada perangkat uji; telusuri navigasi, kategori, kartu, suara, hapus, dan konfirmasi. Coba memilih warna lewat HEX/saran/tombol +/- kanal RGB atau aksi penyesuaian slider tanpa drag.<br><br>**Catatan otomasi:** Nama, urutan fokus, pengumuman status, dan kemudahan penggunaan TalkBack perlu dicoba langsung. | Aksi memiliki nama yang dapat dipahami dan status pilihan/nonaktif jelas. Nama kategori tetap membedakan tab tanpa bergantung pada warna saja; aksi penting tidak memerlukan drag presisi. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 6 | **BB-UX-06 (P0): Navigasi ketika permintaan lambat.** **[B]** | Dalam koneksi lambat, mulai permintaan kelas/laporan, lalu kembali atau logout dan masuk akun lain sebelum respons selesai.<br><br>**Catatan otomasi:** Perlu lingkungan yang dapat menunda respons API secara terkendali saat navigasi/logout berlangsung. | Respons lama tidak membuka halaman lama, menampilkan data akun sebelumnya, atau menutup sesi akun baru. Tidak ada modal keberhasilan untuk aksi yang belum berhasil. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |
| 7 | **BB-UX-07 (P2): Pemakaian berulang.** **[B]** | Jalankan sepuluh putaran pilih kategori, susun/putar/hapus kalimat, buka pengaturan, kembali, dan lihat riwayat. Catat jeda atau macet yang mengganggu penggunaan.<br><br>**Catatan otomasi:** Putaran interaksi dan hitungan dapat diotomasi; perlu penilaian jeda yang mengganggu serta audio bertumpuk pada perangkat. | Tidak crash, kehilangan gambar, memutar suara bertumpuk, atau meninggalkan status loading yang tidak selesai. Perubahan jumlah riwayat mengikuti aksi yang benar-benar dilakukan. | Penanda: [v]<br>**Hasil:** Belum diuji. **Aktual/bukti:** Belum diisi. |

## 19. Verifikasi email legacy (tidak berlaku)

Kasus berikut dipertahankan untuk pelacakan ID lama. Kasus ini berada di luar 97 kasus aktif dan tidak perlu dijalankan pada build saat ini.

**Tabel 19. Pengujian Verifikasi email legacy (tidak berlaku)**

| No | Skenario | Input | Output yang Diharapkan | Hasil |
| ---: | --- | --- | --- | --- |
| 1 | **BB-AUTH-10 (P1, legacy): Akun lama belum terverifikasi — tidak berlaku pada build saat ini.** **[B]** | Tidak dijalankan pada build saat ini. Registrasi dan login normal diuji melalui BB-AUTH-01/02/07; OTP pemulihan password tetap diuji pada kelompok BB-REC.<br><br>**Catatan otomasi:** ID dipertahankan untuk referensi hasil lama. Kategori B berlaku jika alur verifikasi email legacy diaktifkan kembali; saat ini tidak perlu menyiapkan akun atau email OTP untuk kasus ini. | Verifikasi email tidak menjadi syarat registrasi/login normal. Kasus legacy ini dikecualikan dari cakupan aktif, bukan dianggap Lulus atau Terhalang karena fixture tidak tersedia. | Penanda: [ ]<br>**Hasil:** Tidak berlaku. **Aktual/bukti:** Berdasarkan cakupan yang dikonfirmasi: verifikasi email registrasi ditunda dan BE tidak mewajibkan status email terverifikasi saat login. Ini bukan hasil eksekusi pengujian. |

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
