# Sequence Diagram — Mengeluarkan Siswa dari Kelas

Activity Diagram acuan: [Activity Diagram - Mengeluarkan siswa dari kelas.png](<../Activity/Activity Diagram - Mengeluarkan siswa dari kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherStudentsView.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/RemoveClassStudentHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Daftar Siswa
  participant API as Cold API
  participant DB as PostgreSQL

  T->>UI: Tekan tombol hapus pada baris siswa
  UI-->>T: Tampilkan konfirmasi keluarkan siswa
  alt Batal
    T->>UI: Tutup modal
  else Konfirmasi
    T->>UI: Konfirmasi keluarkan siswa
    UI->>API: DELETE /classes/{classId}/students/{studentId}
    API->>DB: Periksa relasi guru dan hapus keanggotaan siswa
    alt Kelas tidak lagi dapat diakses
      API-->>UI: HTTP 404 class_not_found
      UI-->>T: Tampilkan kesalahan dan biarkan modal terbuka
    else Keanggotaan sudah tidak ada atau berhasil dihapus
      DB-->>API: Penghapusan selesai
      API-->>UI: HTTP 204
      UI->>UI: Hapus baris, tutup modal dan perbarui daftar serta jumlah siswa
      UI-->>T: Umumkan siswa sudah dikeluarkan
    else Permintaan tidak berhasil
      UI-->>T: Tampilkan kesalahan dan biarkan modal terbuka
    end
  end
```

API menghapus keanggotaan siswa saja. Akun dan aktivitas siswa tetap tersedia.
