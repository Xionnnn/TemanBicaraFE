# Sequence Diagram — Melihat Riwayat Kelas dan Siswa

Activity Diagram acuan: [Activity Diagram - Melihat riwayat kelas dan siswa.png](<../Activity/Activity Diagram - Melihat riwayat kelas dan siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherHistoryView.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetClassActivitySummaryHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherHistoryView
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Tekan Laporan pada kelas
  UI->>Q: Load activity summary
  Q->>API: GET /classes/{classId}/activity-summary
  API->>DB: Otorisasi teacher dan ambil current student memberships
  API->>DB: Baca event_logs melalui sessions sejak joined_at
  API->>API: Validasi payload message_completed dan hitung frekuensi
  alt Tidak ada data valid
    API-->>Q: 200 students[] atau zero counts
    Q-->>UI: Empty state
  else Ada data
    API-->>Q: 200 summary + students + words
    Q-->>UI: Render chart kata teratas, total kata, tabel ranking
  end
  UI-->>T: Tampilkan loading/error/retry atau laporan
  Note over API,DB: Hanya siswa aktif dan aktivitas sejak joined_at keanggotaan saat ini.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
