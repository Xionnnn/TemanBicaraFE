# Sequence Diagram Modifikasi Kamus

Activity Diagram acuan: [Activity Diagram - Modifikasi kamus.png](<../Activity/Activity Diagram - Modifikasi kamus.png>)

Nama, warna, sampul, dan posisi dapat diubah dalam satu draf. Menekan Simpan akan memvalidasi nama dan warna. Jika posisi berubah, aplikasi menampilkan pratinjau urutan yang harus dikonfirmasi sebelum menyimpan seluruh draf.

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Editor kamus
  participant G as Galeri perangkat
  participant K as Layanan katalog
  participant FS as File gambar lokal
  participant DB as Hot SQLite

  U->>UI: Buka Modifikasi Kamus
  UI-->>U: Tampilkan isi editor dari katalog yang sudah dimuat
  alt Ubah dan simpan kamus
    opt Ubah nama, warna, atau posisi
      U->>UI: Ubah nilai pada draf
    end
    opt Ganti sampul
      U->>UI: Ketuk gambar sampul
      UI->>G: Buka pemilih gambar
      G-->>UI: Gambar pilihan atau batal
      UI-->>U: Tampilkan pratinjau jika gambar dipilih
    end
    U->>UI: Tekan Simpan
    break Nama kosong atau warna tidak sesuai format #RRGGBB
      UI-->>U: Tampilkan pesan validasi dan biarkan draf dapat diedit
    end
    opt Posisi kamus berubah
      UI-->>U: Tampilkan pratinjau urutan baru
      break Pengguna membatalkan urutan
        UI-->>U: Tutup editor
      end
      U->>UI: Konfirmasi urutan
    end
    UI->>K: Simpan seluruh draf
    opt Ada sampul baru
      K->>FS: Salin sampul ke penyimpanan akun
    end
    opt Sampul siap atau tidak berubah
      K->>DB: Perbarui data kamus dan urutan dalam satu transaksi
    end
    alt Simpan berhasil
      DB-->>K: Transaksi selesai
      K-->>UI: Perubahan tersimpan
      UI-->>U: Tampilkan Kamus Berhasil Diubah
    else Gagal menyimpan
      K-->>UI: Laporkan kegagalan
      UI-->>U: Tampilkan pesan kesalahan
    end
  else Hapus kamus biasa
    U->>UI: Tekan Hapus Kamus
    UI-->>U: Tampilkan konfirmasi penghapusan
    alt Batal
      U->>UI: Tekan Batal
      UI-->>U: Tutup editor dan pertahankan kamus
    else Konfirmasi
      U->>UI: Konfirmasi penghapusan
      UI->>K: Hapus kamus terpilih
      K->>DB: Cek perlindungan, hapus tautan kartu dan kamus, rapikan urutan
      alt Hapus berhasil
        DB-->>K: Transaksi selesai
        K-->>UI: Kamus terhapus
        UI-->>U: Tampilkan Kamus Berhasil Dihapus
      else Gagal menghapus
        K-->>UI: Laporkan kegagalan
        UI-->>U: Tampilkan pesan kesalahan
      end
    end
  else Batalkan dari editor
    U->>UI: Tekan Batal
    UI-->>U: Tutup editor dan buang draf
  end
```

Setelah penyimpanan atau penghapusan berhasil, Pengaturan Katalog mencoba memuat ulang daftar kamus sebelum menampilkan hasil. Kamus `asset default` dilindungi dari penghapusan. Saat kamus biasa dihapus, kartu dan gambar tetap tersedia untuk ditambahkan ke kamus lain.

## Referensi kode

- [EditDictionaryModal.tsx](../../../src/components/catalog/EditDictionaryModal.tsx)
- [CatalogSettingsScreen.tsx](../../../src/components/catalog/CatalogSettingsScreen.tsx)
- [catalogData.ts](../../../src/catalog/catalogData.ts)
- [catalogStore.ts](../../../src/catalog/catalogStore.ts)
