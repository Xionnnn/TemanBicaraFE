# Sequence Diagram — Menghapus Rangkaian Kata

Activity Diagram acuan: [Activity Diagram - Menghapus rangkaian kata.png](<../Activity/Activity Diagram - Menghapus rangkaian kata.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/activity/usePecsActivity.ts`
- `src/activity/ActivityRecorder.ts`
- `src/activity/activityStore.ts`
- `src/speech/PlaybackController.ts`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Katalog dan Rangkaian Kata
  participant P as PlaybackController
  participant R as Pencatat aktivitas
  participant DB as Hot SQLite
  participant SY as SyncCoordinator

  U->>UI: Tekan Hapus Semua saat rangkaian berisi
  UI-)P: Batalkan permintaan pemutaran dan hentikan suara
  UI->>UI: Kosongkan state rangkaian segera
  UI-->>U: Tampilkan rangkaian kosong
  opt Pengguna adalah siswa
    UI-)R: Reset penanda pengulangan untuk sesi
    R->>R: Buat batas clear baru di memori
    R->>DB: Hapus signature lama dan perbarui sesi
    alt Operasi lokal berhasil
      DB-->>R: Transaksi selesai
      R-)SY: Minta percobaan sinkronisasi
    else Operasi lokal gagal
      DB-->>R: Kesalahan penyimpanan
      R-->>UI: Tampilkan pemberitahuan aktivitas belum tersimpan
    end
  end
```

Pengosongan rangkaian tidak menunggu suara berhenti atau SQLite selesai. Event lama tetap tersimpan. Batas `clear` di memori memungkinkan kalimat yang sama dicatat kembali pada pemutaran berikutnya.
