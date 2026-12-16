# Sequence Diagram — Keluar dari Kelas

Activity Diagram acuan: [Activity Diagram - Keluar dari kelas.png](<../Activity/Activity Diagram - Keluar dari kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/StudentClassSettingsScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/LeaveClassHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as StudentClassSettingsScreen + dialog
  participant FE as useClassMutation
  participant API as Cold API
  participant DB as PostgreSQL
  S->>UI: Tekan Keluar Kelas
  UI-->>S: Tampilkan modal konfirmasi
  alt Batal
    S->>UI: Batalkan
    UI-->>S: Tutup modal
  else Konfirmasi
    UI->>FE: leave(classId)
    FE->>API: DELETE /me/classes/{classId}
    API->>DB: Hapus keanggotaan siswa yang sedang masuk
    DB-->>API: Jumlah baris terhapus (0 atau 1)
    API-->>FE: 204 meski keanggotaan sudah tidak ada
    FE-->>UI: Hapus row dan refresh daftar
    UI-->>S: Tampilkan hasil aksi
  end
  Note over API,DB: Akun, kelas, aset, sesi, event, dan riwayat tidak dihapus.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
