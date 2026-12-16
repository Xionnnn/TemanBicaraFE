# Sequence Diagram — Melihat Daftar Kelas Guru

Activity Diagram acuan: [Activity Diagram - Melihat daftar kelas guru.png](<../Activity/Activity Diagram - Melihat daftar kelas guru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetMyClassesHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherClassesScreen
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Buka menu Kelas dan Siswa
  UI->>Q: Refresh userAction
  Q->>Q: notifyDatabaseAction(accountId)
  Q->>API: GET /me/classes
  API->>DB: Ambil kelas melalui teacher membership
  alt Daftar kosong
    DB-->>API: []
    API-->>Q: 200 []
    Q-->>UI: Empty state Tambah Kelas
  else Ada data
    DB-->>API: ClassSummary[] + studentCount + createdAt
    API-->>Q: 200 JSON
    Q-->>UI: Render tabel dan tahun createdAt.slice(0,4)
  end
  UI-->>T: Tampilkan daftar/error/loading sesuai state
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
