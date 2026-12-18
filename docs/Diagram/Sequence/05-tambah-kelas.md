# Sequence Diagram — Tambah Kelas Baru

Activity Diagram acuan: [Activity Diagram - Tambah kelas baru.png](<../Activity/Activity Diagram - Tambah kelas baru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/CreateClassHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Kelas dan Siswa
  participant API as Cold API
  participant DB as PostgreSQL

  T->>UI: Tekan Tambah Kelas
  UI-->>T: Tampilkan modal nama kelas
  alt Batal
    T->>UI: Tutup modal
  else Konfirmasi
    T->>UI: Isi nama lalu tekan Simpan kelas
    alt Nama kosong setelah dirapikan
      UI-->>T: Tampilkan validasi tanpa mengirim request
    else Nama terisi
      UI->>API: POST /classes dengan className
      alt Role atau request tidak valid
        API-->>UI: Tolak request
        UI-->>T: Tampilkan kesalahan dalam modal
      else Request valid
        API->>DB: Simpan kelas dan relasi guru dalam satu transaksi
        alt Nama sudah digunakan
          DB-->>API: Konflik nama unik
          API-->>UI: HTTP 409 class_name_exists
          UI-->>T: Tampilkan kesalahan dalam modal
        else Berhasil
          DB-->>API: Kelas tersimpan
          API-->>UI: HTTP 201 dengan ringkasan kelas
          UI->>UI: Tambahkan baris, tampilkan modal hasil dan mulai refresh
          T->>UI: Tekan OK
          UI-->>T: Kembali ke daftar kelas
        end
      end
    end
  end
```
