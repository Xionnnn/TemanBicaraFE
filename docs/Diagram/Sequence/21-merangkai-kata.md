# Sequence Diagram — Merangkai Kata dari Gambar

Activity Diagram acuan: [Activity Diagram - Merangkai kata dari gambar.png](<../Activity/Activity Diagram - Merangkai kata dari gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/components/pecs/SentenceStrip.tsx`
- `src/activity/usePecsActivity.ts`
- `src/activity/ActivityRecorder.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as PecsCommunicationScreen/SentenceStrip
  participant R as ActivityRecorder
  participant DB as Hot SQLite
  participant Sync as SyncCoordinator
  U->>UI: Ketuk kartu gambar
  UI->>UI: Append SentenceItem ke strip
  UI->>R: select({ assetId, label, image })
  R->>DB: Transaction ensure session + INSERT asset_selected
  DB-->>R: Commit atau nonblocking failure
  R->>Sync: notifyDatabaseAction(accountId)
  UI-->>U: Tampilkan rangkaian kata terbaru
  Note over UI,DB: Kartu langsung masuk ke rangkaian. Hanya pilihan siswa yang direkam.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
