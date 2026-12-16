# Sequence Diagram — Tambah Kelas Baru

Activity Diagram acuan: [Activity Diagram - Tambah kelas baru.png](<../Activity/Activity Diagram - Tambah kelas baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/CreateClassHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherClassesScreen
  participant FE as useClassMutation + credential
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Tekan Tambah Kelas
  UI-->>T: Tampilkan modal nama kelas
  alt Batal
    T->>UI: Tekan Batal
    UI-->>T: Tutup modal tanpa request
  else Konfirmasi
    T->>FE: classesApi.create(className)
    FE->>API: POST /classes { className }
    API->>DB: Validasi nama dan insert class_rooms + teacher membership
    alt Nama kosong/konflik/request gagal
      DB-->>API: Validation/conflict/error
      API-->>FE: Error
      FE-->>UI: Tampilkan error, modal tetap terbuka
    else Berhasil
      API-->>FE: 201 ClassSummary
      FE-->>UI: Tambahkan row dan refresh daftar
      UI-->>T: Modal hasil kelas berhasil dibuat
      T->>UI: Konfirmasi
      UI-->>T: Kembali ke daftar kelas
    end
  end
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
