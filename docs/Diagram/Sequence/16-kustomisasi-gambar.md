# Sequence Diagram — Melakukan Kustomisasi Gambar dan Kata

Activity Diagram acuan: [Activity Diagram - Melakukan kustomisasi Gambar.png](<../Activity/Activity Diagram - Melakukan kustomisasi Gambar.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/catalog/EditAssetModal.tsx`
- `src/catalog/catalogData.ts`
- `src/catalog/catalogStore.ts`
- `src/catalog/imagePicker.ts`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as EditAssetModal
  participant FS as ImagePicker + account custom-images
  participant DB as Hot SQLite
  participant Sync as SyncCoordinator
  S->>UI: Pilih asset pada Pengaturan Katalog
  UI-->>S: Tampilkan editor nama/gambar
  alt Ganti nama/gambar
    S->>UI: Isi nama atau pilih foto
    UI->>FS: Buka galeri dan copy gambar ke UUID revision
    FS-->>UI: PickedImage
    S->>UI: Tekan Simpan
    UI->>DB: changeAsset(update) dalam transaction
    DB->>DB: Validasi duplicate, preserve history snapshot, update asset/memberships
    DB-->>UI: Berhasil
    UI->>Sync: notifyDatabaseAction(accountId)
  else Reset builtin
    S->>UI: Tekan Reset lalu konfirmasi
    UI->>DB: changeAsset(reset)
    DB->>DB: Kembalikan default_name dan builtin path
  else Hapus custom
    S->>UI: Tekan Hapus lalu konfirmasi
    UI->>DB: changeAsset(delete)
    DB->>DB: Hapus asset + memberships, pertahankan history snapshot
    UI->>Sync: notifyDatabaseAction(accountId)
  else Batal/error
    UI-->>S: Tutup modal atau tampilkan error tanpa commit
  end
  Note over DB,Sync: Aset bawaan terlindung dari penghapusan. Hanya metadata aset kustom yang masuk antrean sinkronisasi.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
