# Sequence Diagram — Membuat dan Mengambil Kode Kelas

Activity Diagram acuan: [Activity Diagram - Membuat kode kelas.png](<../Activity/Activity Diagram - Membuat kode kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/ClassCodeDialog.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Classes/ClassJoinCodeStore.cs`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/CreateClassJoinCodeHandler.cs`
- `src/classes/codeTiming.ts`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Dialog Kode Kelas
  participant API as Cold API
  participant DB as PostgreSQL
  participant M as Memori API
  participant C as Clipboard perangkat

  T->>UI: Tekan Tambah Siswa
  UI-->>T: Buka dialog dan tampilkan status memuat
  loop Saat dialog dibuka atau kode diminta lagi
    alt Buka dialog, Ambil Kode Aktif, atau refresh saat kembali aktif
      UI->>API: POST /classes/{classId}/join-code dengan regenerate=false
    else Guru ingin mengganti kode
      T->>UI: Tekan Buat Kode Baru
      UI->>API: POST /classes/{classId}/join-code dengan regenerate=true
    end
    API->>DB: Periksa role guru dan kunci kelas serta relasi pemilik
    alt Kelas tidak dapat diakses atau relasi pemilik bentrok
      API-->>UI: HTTP 404 atau 409
      UI-->>T: Sembunyikan kode dan tampilkan kesalahan
    else Akses valid
      API->>M: Ambil atau buat kode sesuai nilai regenerate
      alt Kode aktif ada dan regenerate=false
        M-->>API: Kode lama dan waktu kedaluwarsa yang sama
      else Kode tidak aktif atau regenerate=true
        M-->>API: Kode baru delapan karakter dengan masa berlaku 10 menit
      end
      API->>DB: Commit transaksi
      API-->>UI: HTTP 200 dengan kode, expiresAt dan serverTime
      UI-->>T: Tampilkan kode dan hitung sisa waktunya
    end
  end
  opt Guru menekan Salin Kode saat masih aktif
    T->>UI: Tekan Salin Kode
    UI->>C: Salin kode yang sedang ditampilkan
    C-->>UI: Status penyalinan
    UI-->>T: Tampilkan keberhasilan atau kegagalan salin
  end
  T->>UI: Tutup dialog
  UI->>UI: Muat ulang daftar siswa dan jumlah anggota kelas
```

Dialog dibuka dan **Ambil Kode Aktif** memakai `regenerate=false`. **Buat Kode Baru** memakai `regenerate=true` dan mengganti kode lama. Jika permintaan gagal, guru dapat mengambil kembali kode aktif untuk memeriksa keadaan server. Kode disimpan dalam memori proses API dan hilang saat proses dimulai ulang. FE juga dapat mengambil ulang kode saat aplikasi kembali aktif.
