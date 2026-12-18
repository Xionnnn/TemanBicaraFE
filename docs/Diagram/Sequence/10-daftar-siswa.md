# Sequence Diagram — Melihat Daftar Siswa

Activity Diagram acuan: [Activity Diagram - Melihat daftar siswa.png](<../Activity/Activity Diagram - Melihat daftar siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherStudentsView.tsx`
- `src/classes/useClassRequests.ts`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetClassStudentsHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Daftar Siswa
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL

  T->>UI: Tekan Detail kelas atau perbarui daftar siswa
  UI->>Q: Muat daftar siswa untuk classId
  Q->>API: GET /classes/{classId}/students
  API->>DB: Periksa relasi guru lalu baca daftar anggota siswa
  alt Kelas tidak dapat diakses
    API-->>Q: HTTP 404 class_not_found
    Q-->>UI: Pesan kesalahan
    UI-->>T: Tampilkan opsi perbarui daftar
  else Kelas dapat diakses dan kueri berhasil
    DB-->>API: Daftar anggota, bisa kosong
    API-->>Q: HTTP 200 dengan daftar siswa
    Q-->>UI: Data siswa
    alt Daftar kosong
      UI-->>T: Tampilkan Belum ada siswa dalam kelas ini
    else Ada siswa
      UI-->>T: Tampilkan nomor urut, username dan tombol hapus
    end
  else Permintaan gagal karena sebab lain
    Q-->>UI: Pesan kesalahan
    UI-->>T: Tampilkan opsi perbarui daftar
  end
```

Respons API juga memuat `id` dan `joinedAt`. FE menggunakan ID untuk aksi pada siswa. Tanggal bergabung tidak ditampilkan pada tabel.
