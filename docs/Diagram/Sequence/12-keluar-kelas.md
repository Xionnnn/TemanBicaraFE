# Sequence Diagram — Keluar dari Kelas

Activity Diagram acuan: [Activity Diagram - Keluar dari kelas.png](<../Activity/Activity Diagram - Keluar dari kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/StudentClassSettingsScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/LeaveClassHandler.cs`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Pengaturan Kelas Siswa
  participant API as Cold API
  participant DB as PostgreSQL

  S->>UI: Tekan Keluar Kelas
  UI-->>S: Tampilkan modal konfirmasi
  alt Batal
    S->>UI: Tutup modal
  else Konfirmasi
    S->>UI: Konfirmasi keluar dari kelas
    UI->>API: DELETE /me/classes/{classId}
    alt Permintaan diizinkan dan berhasil
      API->>DB: Hapus keanggotaan siswa yang terautentikasi
      DB-->>API: Jumlah baris terhapus (0 atau 1)
      API-->>UI: HTTP 204
      UI->>UI: Hapus baris, tutup modal dan mulai refresh
      UI-->>S: Umumkan siswa sudah keluar
    else Permintaan gagal
      UI-->>S: Tampilkan kesalahan dan biarkan modal terbuka
    end
  end
```

HTTP 204 juga berlaku saat keanggotaan sudah tidak ada. Kelas, akun, dan riwayat aktivitas tetap tersimpan.
