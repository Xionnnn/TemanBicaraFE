# Sequence Diagram — Melakukan Kustomisasi Gambar dan Kata

Activity Diagram acuan: [Activity Diagram - Melakukan kustomisasi Gambar.png](<../Activity/Activity Diagram - Melakukan kustomisasi Gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/EditAssetModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`
- `src/catalog/imagePicker.ts`
- `src/components/catalog/CatalogEditorFields.tsx`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Modifikasi Gambar
  participant G as Galeri perangkat
  participant K as Layanan katalog
  participant F as File gambar akun
  participant DB as Hot SQLite
  participant SY as SyncCoordinator

  S->>UI: Pilih aset di Pengaturan Katalog
  UI-->>S: Tampilkan nama, gambar dan aksi sesuai jenis aset
  alt Ubah nama atau gambar
    opt Ganti gambar
      S->>UI: Tekan sampul gambar
      UI->>G: Buka pemilih gambar
      G-->>UI: Gambar pilihan atau batal
      UI-->>S: Tampilkan pratinjau jika gambar dipilih
    end
    opt Ganti nama
      S->>UI: Edit nama pada draf
    end
    S->>UI: Tekan Simpan
    break Nama kosong
      UI-->>S: Tampilkan pesan validasi
    end
    UI->>K: Kirim perubahan aset
    opt Ada gambar baru
      K->>F: Salin gambar ke penyimpanan akun
    end
    K->>DB: Cek benturan nama, pertahankan snapshot riwayat dan ubah aset
  else Reset aset bawaan atau hapus aset kustom
    S->>UI: Tekan Reset Gambar atau Hapus Gambar
    UI-->>S: Tampilkan konfirmasi sesuai jenis aksi
    break Batal pada konfirmasi
      S->>UI: Tekan Batal
      UI-->>S: Tutup editor tanpa menyimpan
    end
    S->>UI: Konfirmasi tindakan
    UI->>K: Minta reset atau hapus
    alt Reset aset bawaan
      K->>DB: Periksa nama, pertahankan riwayat dan pulihkan nama serta path bawaan
    else Hapus aset kustom
      K->>DB: Pertahankan riwayat, hapus aset dan tautannya, lalu rapikan urutan
    end
  else Batal di editor
    S->>UI: Tekan Batal
    UI-->>S: Tutup editor dan buang draf
  end
  opt Ada permintaan perubahan ke layanan katalog
    alt Operasi lokal berhasil
      DB-->>K: Transaksi selesai
      K-)SY: Notifikasi aksi database setelah transaksi
      K-->>UI: Perubahan tersimpan
      UI->>UI: Coba muat ulang katalog
      UI-->>S: Tampilkan Perubahan Berhasil
    else Penyimpanan gagal atau nama bentrok
      K-->>UI: Kesalahan penyimpanan
      UI-->>S: Tampilkan kesalahan pada modal
    end
  end
```

Mutasi yang berhasil, termasuk reset aset bawaan, meminta percobaan sinkronisasi antrean yang sudah ada. Di antara mutasi aset, hanya perubahan metadata aset kustom serta penghapusannya yang menambah operasi aset ke outbox. File gambar tetap lokal.
