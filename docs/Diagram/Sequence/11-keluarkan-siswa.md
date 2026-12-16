# Sequence Diagram — Mengeluarkan Siswa dari Kelas

Activity Diagram acuan: [Activity Diagram - Mengeluarkan siswa dari kelas.png](<../Activity/Activity Diagram - Mengeluarkan siswa dari kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherStudentsView.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/RemoveClassStudentHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherStudentsView + dialog
  participant FE as useClassMutation
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Tekan tombol hapus pada siswa
  UI-->>T: Tampilkan modal konfirmasi
  alt Batal
    T->>UI: Batalkan
    UI-->>T: Tutup modal tanpa perubahan
  else Konfirmasi
    UI->>FE: removeStudent(classId, studentId)
    FE->>API: DELETE /classes/{classId}/students/{studentId}
    API->>DB: Cek teacher membership lalu hapus membership siswa
    DB-->>API: Commit (absent membership tetap idempotent)
    API-->>FE: 204
    FE-->>UI: Hapus row lokal, refresh roster dan jumlah kelas
    UI-->>T: Tampilkan pengumuman siswa dikeluarkan
  end
  Note over API,DB: Akun, aset, sesi, event, dan riwayat siswa tetap ada.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
