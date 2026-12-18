# Sequence Diagram — Melihat Daftar Kelas Guru

Activity Diagram acuan: [Activity Diagram - Melihat daftar kelas guru.png](<../Activity/Activity Diagram - Melihat daftar kelas guru.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetMyClassesHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Kelas dan Siswa
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL

  T->>UI: Buka menu Kelas dan Siswa atau perbarui daftar
  UI->>Q: Muat daftar untuk akun aktif
  Q->>API: GET /me/classes dengan bearer credential
  API->>DB: Ambil kelas yang terhubung dengan guru beserta jumlah siswa
  alt Tidak ada kelas
    DB-->>API: Hasil kueri kosong
    API-->>Q: HTTP 200 dengan body []
    Q-->>UI: Daftar kosong
    UI-->>T: Tampilkan Belum ada kelas dan tombol Tambah Kelas
  else Ada kelas
    DB-->>API: Nama kelas, jumlah siswa dan waktu pembuatan
    API-->>Q: HTTP 200 dengan daftar ringkasan kelas
    Q-->>UI: Daftar kelas
    UI-->>T: Tampilkan kelas, jumlah siswa dan tahun dari createdAt
  else Permintaan gagal
    Q-->>UI: Pesan kesalahan
    UI-->>T: Tampilkan opsi perbarui daftar
  end
```
