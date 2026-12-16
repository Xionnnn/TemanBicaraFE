# Sequence Diagram — Membuat dan Mengambil Kode Kelas

Activity Diagram acuan: [Activity Diagram - Membuat kode kelas.png](<../Activity/Activity Diagram - Membuat kode kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/ClassCodeDialog.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/Commons/Classes/ClassJoinCodeStore.cs`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/CreateClassJoinCodeHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as ClassCodeDialog
  participant FE as useClassQuery/useClassMutation
  participant API as Cold API
  participant Store as Process-local join-code store
  T->>UI: Tekan Tambah Siswa
  UI->>FE: Ambil kode aktif (regenerate=false)
  FE->>API: POST /classes/{classId}/join-code
  API->>Store: Cari kode kelas yang belum kedaluwarsa
  alt Kode aktif ada
    Store-->>API: Kode + expiresAt + serverTime
  else Tidak ada/kedaluwarsa
    Store->>Store: Buat kode acak 8 karakter, TTL 10 menit
    Store-->>API: Kode baru
  end
  API-->>FE: 200 ClassJoinCode
  FE-->>UI: Tampilkan kode dan countdown relatif server
  alt Buat kode baru
    T->>UI: Tekan Buat Kode Baru
    UI->>FE: joinCode(regenerate=true)
    FE->>API: POST /classes/{classId}/join-code { regenerate:true }
    API->>Store: Ganti kode dan expiry
    API-->>UI: Tampilkan kode baru
  else Keluar
    T->>UI: Tutup dialog
    UI-->>T: Dialog ditutup dan roster diperbarui
  end
  Note over Store: Kode tersimpan di memori proses API dan hilang saat API restart.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
