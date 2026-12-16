# Sequence Diagram — Melihat Daftar Siswa

Activity Diagram acuan: [Activity Diagram - Melihat daftar siswa.png](<../Activity/Activity Diagram - Melihat daftar siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherStudentsView.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetClassStudentsHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherStudentsView
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Tekan Detail pada kelas
  UI->>Q: Load students(classId)
  Q->>API: GET /classes/{classId}/students
  API->>DB: Cek teacher membership dan query roster
  alt Tidak ada siswa
    API-->>Q: 200 []
    Q-->>UI: Tampilkan keadaan kosong
  else Ada siswa
    API-->>Q: 200 ClassStudent[]
    Q-->>UI: Render daftar username/joinedAt
  end
  UI-->>T: Tampilkan daftar atau error/retry
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
