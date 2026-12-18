# Sequence Diagram — Bergabung ke Kelas

Activity Diagram acuan: [Activity Diagram - Bergabung ke kelas.png](<../Activity/Activity Diagram - Bergabung ke kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/JoinClassDialog.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/JoinClassHandler.cs`
- `src/components/classes/StudentClassSettingsScreen.tsx`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Classes/ClassJoinCodeStore.cs`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Dialog Masuk ke Kelas
  participant L as Pengaturan Kelas Siswa
  participant API as Cold API
  participant M as Memori API
  participant DB as PostgreSQL

  S->>UI: Tekan Tambah Kelas
  UI-->>S: Tampilkan input kode
  alt Batal
    S->>UI: Tutup dialog
  else Konfirmasi gabung
    S->>UI: Masukkan kode lalu tekan konfirmasi
    UI->>UI: Rapikan kode dan periksa format delapan karakter
    alt Format salah atau cooldown aktif
      UI-->>S: Tampilkan pesan validasi atau waktu tunggu
    else Dapat mengirim
      UI->>API: POST /me/classes/join
      alt Batas permintaan tercapai
        API-->>UI: HTTP 429 dengan waktu tunggu
        UI-->>S: Tampilkan cooldown
      else Permintaan diizinkan
        API->>DB: Periksa role siswa
        API->>M: Cari kode aktif
        opt Kode ditemukan
          API->>DB: Kunci kelas dan periksa relasi guru
          API->>M: Periksa kembali kode dan pemilik
        end
        alt Kode tidak valid, kedaluwarsa, atau sudah diganti
          API-->>UI: HTTP 400 invalid_class_code
          UI-->>S: Tampilkan kesalahan di dialog
        else Kode valid
          API->>DB: Tambahkan keanggotaan jika belum ada
          DB-->>API: Commit dan jumlah anggota saat ini
          API-->>UI: HTTP 200 dengan ringkasan kelas
          UI-->>S: Tampilkan Berhasil Bergabung
          S->>UI: Tekan OK atau tutup modal hasil
          UI->>L: onJoined dengan ringkasan kelas
          L->>L: Perbarui baris dan mulai refresh daftar
        end
      end
    end
  end
```

Untuk kode yang masih valid, pengiriman ulang oleh siswa yang sudah menjadi anggota tetap berhasil dengan HTTP 200. Keanggotaan yang ada mempertahankan `joined_at` semula.
