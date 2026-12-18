# Sequence Diagram — Menambahkan Gambar dengan Makna Baru

Activity Diagram acuan: [Activity Diagram - Menambahkan gambar dengan makna baru.png](<../Activity/Activity Diagram - Menambahkan gambar dengan makna baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/CreateWordModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`
- `src/catalog/wordForm.ts`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Membuat Kata Baru
  participant G as Galeri perangkat
  participant K as Layanan katalog
  participant F as File gambar akun
  participant DB as Hot SQLite
  participant SY as SyncCoordinator

  S->>UI: Tekan Tambah Kata pada kamus biasa
  UI-->>S: Tampilkan formulir nama dan gambar
  alt Pakai kata tersimpan
    S->>UI: Masukkan nama atau buka daftar Kata tersimpan
    UI->>UI: Saring saran dari katalog yang sudah dimuat
    S->>UI: Pilih kata dari daftar
    UI-->>S: Isi nama dan tampilkan pratinjau gambar yang terkunci
  else Buat kata dengan gambar sendiri
    S->>UI: Isi nama dan buka pemilih gambar
    UI->>G: Buka galeri
    G-->>UI: Gambar pilihan atau batal
    UI-->>S: Tampilkan pratinjau jika gambar dipilih
  end
  alt Batal
    S->>UI: Tutup modal dan buang draf
  else Simpan
    S->>UI: Tekan Simpan kata
    UI->>K: Simpan draf yang valid
    alt Aset tersimpan dipilih
      K->>DB: Periksa aset dan tautkan ke posisi pertama dalam transaksi
    else Kata kustom baru
      K->>DB: Periksa apakah kata dapat ditambahkan ke kamus
      opt Pengecekan berhasil
        K->>F: Salin gambar ke penyimpanan akun
        opt Penyalinan berhasil
          K->>DB: Periksa kembali lalu simpan aset dan tautan posisi pertama
        end
      end
    end
    alt Penyimpanan berhasil
      DB-->>K: Transaksi selesai
      opt Kata kustom baru disimpan
        K-)SY: Notifikasi aksi database
      end
      K-->>UI: Kata tersimpan
      UI->>UI: Coba muat ulang katalog
      UI-->>S: Tampilkan hasil penyimpanan
      S->>UI: Tekan OK
    else Kata bentrok atau penyimpanan gagal
      K-->>UI: Kesalahan penyimpanan
      UI-->>S: Tampilkan kesalahan dan pertahankan draf
    end
  end
```

Nama, gambar, dan duplikat di kamus tujuan diperiksa sebelum tombol Simpan aktif. Mengedit nama kata tersimpan melepas pilihan aset. Menautkan aset lama hanya menambah keanggotaan kamus, sedangkan aset kustom baru memasukkan metadata ke outbox.
