# Sequence Diagram — Melihat Riwayat Gambar yang Digunakan

Activity Diagram acuan: [Activity Diagram - Melihat riwayat gambar yang digunakan.png](<../Activity/Activity Diagram - Melihat riwayat gambar yang digunakan.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/history/UsageHistoryScreen.tsx`
- `src/activity/useHistory.ts`
- `src/activity/historyStore.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as UsageHistoryScreen
  participant H as useHistory
  participant DB as Hot SQLite
  participant FS as Account custom-images
  S->>UI: Pilih Riwayat Penggunaan
  UI->>H: useFocusEffect mulai query
  H->>DB: SELECT message_completed 72 jam terakhir dengan cursor
  DB-->>H: Payload ordered items + ignored count
  loop Setiap item dengan image snapshot
    H->>FS: Resolusi path custom atau bundled image
    FS-->>H: URI gambar atau placeholder
  end
  alt Tidak ada data
    H-->>UI: entries=[]
    UI-->>S: Tampilkan riwayat kosong
  else Ada data
    H-->>UI: entries terbaru dulu, pagination cursor
    UI-->>S: Tampilkan timestamp, gambar, dan label
  end
  opt Tekan Tampilkan Lebih Banyak
    UI->>H: Load cursor berikutnya
    H->>DB: SELECT page berikutnya
  end
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
