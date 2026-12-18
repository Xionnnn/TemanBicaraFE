# Sequence Diagram — Membuat Kamus Baru

Activity Diagram acuan: [Activity Diagram - Membuat kamus baru.png](<../Activity/Activity Diagram - Membuat kamus baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/CreateDictionaryModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`
- `src/components/catalog/CatalogSettingsScreen.tsx`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Membuat Kamus Baru
  participant G as Galeri perangkat
  participant K as Layanan katalog
  participant F as File gambar akun
  participant DB as Hot SQLite

  S->>UI: Tekan Buat Kamus
  UI-->>S: Tampilkan formulir nama, sampul dan warna
  S->>UI: Isi nama dan tentukan warna
  S->>UI: Tekan pilih sampul
  UI->>G: Buka pemilih gambar
  G-->>UI: Gambar pilihan atau batal
  opt Sampul dipilih
    UI-->>S: Tampilkan pratinjau sampul
  end
  alt Batal
    S->>UI: Tutup modal dan buang draf
  else Simpan
    S->>UI: Tekan tombol konfirmasi
    alt Nama kosong, sampul belum dipilih, atau warna HEX salah
      UI-->>S: Tampilkan pesan validasi dan pertahankan draf
    else Draf valid
      UI->>K: Buat kamus dengan posisi 0
      K->>F: Salin sampul ke penyimpanan akun
      opt Sampul berhasil disalin
        K->>DB: Sisipkan kamus di urutan pertama dan perbarui urutan lain dalam transaksi
      end
      alt Kamus tersimpan
        DB-->>K: Transaksi selesai
        K-->>UI: Kamus tersimpan
        UI->>UI: Coba muat ulang katalog dan pilih kamus baru
        UI-->>S: Tampilkan modal hasil
        S->>UI: Tekan OK
      else Penyimpanan gagal
        K-->>UI: Kesalahan penyimpanan
        UI-->>S: Tampilkan kesalahan dan pertahankan draf
      end
    end
  end
```

Sampul wajib dipilih dan posisi pertama ditentukan aplikasi. Kamus dan sampul tersimpan di perangkat.
