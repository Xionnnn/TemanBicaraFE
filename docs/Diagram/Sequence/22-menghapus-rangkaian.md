# Sequence Diagram — Menghapus Rangkaian Kata

Activity Diagram acuan: [Activity Diagram - Menghapus rangkaian kata.png](<../Activity/Activity Diagram - Menghapus rangkaian kata.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/activity/usePecsActivity.ts`
- `src/activity/ActivityRecorder.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as PecsCommunicationScreen/SentenceStrip
  participant Speech as PlaybackController
  participant R as ActivityRecorder
  participant DB as Hot SQLite
  participant Sync as SyncCoordinator
  U->>UI: Tekan Hapus/Clear all
  UI->>Speech: stop() dan batalkan audio
  UI->>UI: Kosongkan sentence.current dan SentenceItems
  UI->>R: clear() dengan resetId baru
  R->>DB: Transaction hapus activity signature + touch session
  DB-->>R: Commit atau nonblocking failure
  R->>Sync: notifyDatabaseAction(accountId)
  UI-->>U: Tampilkan strip kosong
  Note over R,DB: Clear boundary membuat playback A berikutnya dapat menjadi completion baru.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
