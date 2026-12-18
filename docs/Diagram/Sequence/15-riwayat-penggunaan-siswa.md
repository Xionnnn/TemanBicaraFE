# Sequence Diagram — Melihat Riwayat Gambar yang Digunakan

Activity Diagram acuan: [Activity Diagram - Melihat riwayat gambar yang digunakan.png](<../Activity/Activity Diagram - Melihat riwayat gambar yang digunakan.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/history/UsageHistoryScreen.tsx`
- `src/activity/useHistory.ts`
- `src/activity/historyStore.ts`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Riwayat Penggunaan
  participant H as useHistory dan historyStore
  participant DB as Hot SQLite

  S->>UI: Buka Riwayat Penggunaan
  UI->>H: Tetapkan batas waktu dan muat halaman pertama
  loop Halaman pertama atau Tampilkan Lebih Banyak
    H->>DB: Baca event message_completed akun dalam 72 jam terakhir dengan cursor
    alt Baca gagal
      H-->>UI: Pesan kesalahan
      UI-->>S: Tampilkan Coba lagi
    else Baca berhasil
      DB-->>H: Baris event terbaru lebih dulu
      H->>H: Validasi payload dan hitung event yang diabaikan
      opt Item valid tanpa snapshot gambar
        H->>DB: Cari path gambar berdasarkan assetId
        DB-->>H: Path aset jika masih tersedia
      end
      H->>H: Resolusi gambar bawaan atau URI gambar akun
      H-->>UI: Kalimat valid, hitungan yang diabaikan dan cursor jika ada
      alt Daftar riwayat yang tampil masih kosong
        UI-->>S: Tampilkan riwayat kosong
      else Ada entri
        UI-->>S: Tampilkan waktu, urutan kartu, gambar dan label
      end
      opt Halaman berikutnya tersedia
        S->>UI: Tekan Tampilkan Lebih Banyak
        UI->>H: Teruskan cursor
      end
    end
  end
```

Riwayat hanya membaca data perangkat untuk akun aktif. Jika gambar tidak dapat diresolusi, tampilan memakai placeholder. Jika payload tidak didukung, FE memberi tahu berapa event yang tidak dapat ditampilkan.
