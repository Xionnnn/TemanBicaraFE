# Sequence Diagram — Menelusuri Katalog Gambar

Activity Diagram acuan: [Activity Diagram - Menelusuri Katalog Gambar.png](<../Activity/Activity Diagram - Menelusuri Katalog Gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/app/pecs.tsx`
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/catalog/useCatalog.ts`
- `src/catalog/catalogStore.ts`
- `src/components/pecs/CategoryBar.tsx`
- `src/components/pecs/PecsCardGrid.tsx`
- `src/activity/usePecsActivity.ts`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Katalog Gambar
  participant K as useCatalog
  participant R as Pencatat aktivitas siswa
  participant DB as Hot SQLite

  U->>UI: Buka Katalog Gambar
  UI->>UI: Kosongkan rangkaian untuk kunjungan baru
  par Muat katalog saat layar aktif
    UI->>K: Muat katalog akun
    K->>DB: Siapkan katalog bawaan jika diperlukan lalu baca kamus dan aset
  and Mulai aktivitas untuk siswa
    opt Pengguna adalah siswa
      UI-)R: Mulai sesi aktivitas siswa
      R->>DB: Simpan sesi melalui antrean kerja lokal
    end
  end
  alt Pemuatan berhasil
    DB-->>K: Daftar kamus dan aset
    K-->>UI: Katalog siap
    UI-->>U: Tampilkan kamus terpilih atau pertama, atau pesan jika kosong
    loop Telusuri kategori dan gambar
      alt Geser tab atau tekan panah kiri dan kanan
        U->>UI: Gulir daftar kategori
      else Pilih tab kamus
        U->>UI: Ketuk kamus
        UI->>UI: Gunakan kartu kamus terpilih dari katalog di memori
        UI-->>U: Tampilkan kartu atau pesan kamus kosong
      else Geser kartu atau tekan panah atas dan bawah
        U->>UI: Gulir grid kartu
      end
    end
  else Pemuatan gagal
    K-->>UI: Kesalahan baca
    UI-->>U: Tampilkan Coba lagi
  end
  U->>UI: Tekan Beranda
  UI-->>U: Kembali ke Beranda
  opt Pengguna adalah siswa
    UI-)R: Akhiri sesi saat layar kehilangan fokus
    R->>DB: Simpan waktu akhir sesi
  end
```

Baca katalog dan gulir kartu berjalan dengan data lokal. Pembukaan atau penutupan sesi siswa yang berhasil dapat meminta percobaan sinkronisasi di latar, terpisah dari pembacaan katalog.
