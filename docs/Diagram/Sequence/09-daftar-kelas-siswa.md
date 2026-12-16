# Sequence Diagram — Melihat Daftar Kelas Siswa

Activity Diagram acuan: [Activity Diagram - Melihat daftar kelas siswa.png](<../Activity/Activity Diagram - Melihat daftar kelas siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/StudentClassSettingsScreen.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as StudentClassSettingsScreen
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL
  S->>UI: Buka Pengaturan Kelas Siswa
  UI->>Q: Load daftar kelas
  Q->>Q: notifyDatabaseAction(accountId)
  Q->>API: GET /me/classes
  API->>DB: Ambil kelas melalui student membership
  alt Tidak ada kelas
    API-->>Q: 200 []
    Q-->>UI: Tampilkan keadaan kosong
  else Ada kelas
    API-->>Q: 200 ClassSummary[]
    Q-->>UI: Render kelas, jumlah siswa, tahun createdAt
  end
  UI-->>S: Tampilkan daftar atau error/retry
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
