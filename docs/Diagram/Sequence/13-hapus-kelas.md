# Sequence Diagram — Menghapus Kelas

Activity Diagram acuan: [Activity Diagram - Menghapus kelas.png](<../Activity/Activity Diagram - Menghapus kelas.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherClassesScreen.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/DeleteClassHandler.cs`

Diagram berikut memetakan aksi pengguna ke komponen FE, penyimpanan Hot SQLite, Cold API/PostgreSQL, dan layanan lokal terkait yang benar-benar digunakan.

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as TeacherClassesScreen + dialog
  participant FE as useClassMutation
  participant API as Cold API
  participant DB as PostgreSQL
  T->>UI: Tekan Hapus Kelas
  UI-->>T: Tampilkan konfirmasi beserta dampak
  alt Batal
    T->>UI: Batalkan
    UI-->>T: Tutup modal, kelas tetap ada
  else Konfirmasi
    UI->>FE: deleteClass(classId)
    FE->>API: DELETE /classes/{classId}
    API->>DB: Lock class + teacher ownership
    API->>DB: Hapus student/teacher memberships dan class_rooms
    DB-->>API: Commit atomik
    API->>API: Hapus join code process-local setelah commit
    API-->>FE: 204
    FE-->>UI: Hapus row dan refresh daftar
    UI-->>T: Tampilkan hasil penghapusan
  end
  Note over API,DB: Akun siswa, aset, sesi, event, dan kelas lain dipertahankan.
```

**Catatan:** Jalur `alt` menunjukkan validasi, error, atau pembatalan yang tersedia pada implementasi saat ini. Jika sebuah diagram Activity mengasumsikan penyimpanan atau endpoint yang berbeda, diagram ini mengikuti perilaku kode aktual dan menandai batasnya di catatan.
