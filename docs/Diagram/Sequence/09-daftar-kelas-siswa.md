# Sequence Diagram — Melihat Daftar Kelas Siswa

Activity Diagram acuan: [Activity Diagram - Melihat daftar kelas siswa.png](<../Activity/Activity Diagram - Melihat daftar kelas siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/StudentClassSettingsScreen.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetMyClassesHandler.cs`

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Pengaturan Kelas Siswa
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL

  S->>UI: Buka Pengaturan Kelas Siswa atau perbarui daftar
  UI->>Q: Muat daftar untuk akun aktif
  Q->>API: GET /me/classes dengan bearer credential
  API->>DB: Ambil kelas berdasarkan keanggotaan siswa
  alt Tidak ada kelas
    DB-->>API: Hasil kueri kosong
    API-->>Q: HTTP 200 dengan body []
    Q-->>UI: Daftar kosong
    UI-->>S: Tampilkan keadaan kosong
  else Ada kelas
    DB-->>API: Nama kelas, jumlah siswa dan waktu pembuatan
    API-->>Q: HTTP 200 dengan daftar ringkasan kelas
    Q-->>UI: Daftar kelas
    UI-->>S: Tampilkan kelas, jumlah siswa dan tahun dari createdAt
  else Permintaan gagal
    Q-->>UI: Pesan kesalahan
    UI-->>S: Tampilkan opsi perbarui daftar
  end
```
