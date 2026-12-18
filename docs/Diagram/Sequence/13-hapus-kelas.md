# Sequence Diagram — Menghapus Kelas

Activity Diagram acuan: [Activity Diagram - Menghapus kelas.png](<../Activity/Activity Diagram - Menghapus kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/DeleteClassHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Kelas dan Siswa
  participant API as Cold API
  participant DB as PostgreSQL
  participant M as Memori kode kelas

  T->>UI: Tekan Hapus Kelas
  UI-->>T: Tampilkan modal konfirmasi
  alt Batal
    T->>UI: Tutup modal
  else Konfirmasi
    T->>UI: Konfirmasi hapus kelas
    UI->>API: DELETE /classes/{classId}
    API->>DB: Kunci kelas dan relasi guru dalam transaksi
    alt Kelas tidak ditemukan atau tidak dapat diakses
      API-->>UI: HTTP 404 class_not_found
      UI->>UI: Hapus baris usang, tutup modal dan muat ulang daftar
      UI-->>T: Beri tahu bahwa kelas tidak tersedia
    else Kelas mempunyai lebih dari satu relasi guru
      API-->>UI: HTTP 409 class_teacher_conflict
      UI-->>T: Tampilkan kesalahan dan biarkan modal terbuka
    else Kepemilikan valid
      API->>DB: Hapus keanggotaan siswa, relasi guru dan kelas
      alt Transaksi berhasil
        DB-->>API: Commit
        API->>M: Hapus kode gabung kelas
        API-->>UI: HTTP 204
        UI->>UI: Hapus baris, tutup modal dan mulai refresh
        UI-->>T: Umumkan kelas berhasil dihapus
      else Penghapusan gagal
        DB-->>API: Transaksi gagal
        API-->>UI: Kesalahan penghapusan
        UI-->>T: Tampilkan kesalahan dan biarkan modal terbuka
      end
    end
  end
```

Akun siswa dan riwayat aktivitas tetap tersimpan. Jika hasil penghapusan tidak dapat dipastikan karena gangguan jaringan, FE memberi tahu guru untuk memeriksa daftar sebelum mencoba lagi.
