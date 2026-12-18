# Sequence Diagram — Merangkai Kata dari Gambar

Activity Diagram acuan: [Activity Diagram - Merangkai kata dari gambar.png](<../Activity/Activity Diagram - Merangkai kata dari gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/components/pecs/SentenceStrip.tsx`
- `src/activity/usePecsActivity.ts`
- `src/activity/ActivityRecorder.ts`
- `src/activity/activityStore.ts`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Katalog dan Rangkaian Kata
  participant R as Pencatat aktivitas
  participant DB as Hot SQLite
  participant SY as SyncCoordinator

  U->>UI: Ketuk kartu gambar
  UI->>UI: Tambahkan satu kemunculan kartu ke state rangkaian
  UI-->>U: Tampilkan rangkaian terbaru
  opt Pengguna adalah siswa dan kartu memiliki data aktivitas
    UI-)R: Antrekan asset_selected dengan ID, label dan referensi gambar
    R->>DB: Pastikan sesi aktif lalu simpan event dalam transaksi
    alt Transaksi berhasil
      DB-->>R: Commit event dan antrean outbox
      R-)SY: Minta percobaan sinkronisasi
    else Transaksi gagal
      DB-->>R: Kesalahan penyimpanan
      R-->>UI: Tampilkan pemberitahuan aktivitas belum tersimpan
    end
  end
```

Pembaruan state rangkaian langsung dilakukan saat kartu diketuk. Pencatatan berjalan secara asinkron. Mengetuk kartu yang sama dapat menambah kemunculan baru.
