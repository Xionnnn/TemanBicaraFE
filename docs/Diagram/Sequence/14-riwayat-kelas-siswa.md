# Sequence Diagram — Melihat Riwayat Kelas dan Siswa

Activity Diagram acuan: [Activity Diagram - Melihat riwayat kelas dan siswa.png](<../Activity/Activity Diagram - Melihat riwayat kelas dan siswa.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/classes/TeacherHistoryView.tsx`
- `src/classes/api.ts`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Classes/GetClassActivitySummaryHandler.cs`

```mermaid
sequenceDiagram
  actor T as Guru
  participant UI as Riwayat Kelas dan Siswa
  participant Q as useClassQuery
  participant API as Cold API
  participant DB as PostgreSQL

  T->>UI: Buka laporan kelas atau tekan Perbarui laporan
  UI->>Q: Muat ringkasan aktivitas
  Q->>API: GET /classes/{classId}/activity-summary
  API->>DB: Cek kepemilikan kelas dan baca keanggotaan siswa saat ini
  alt Kelas tidak dapat diakses atau relasi guru bentrok
    API-->>Q: HTTP 404 atau 409
    Q-->>UI: Pesan kesalahan
    UI-->>T: Tampilkan opsi perbarui laporan
  else Kelas dapat diakses
    API->>DB: Baca message_completed milik anggota dari joined_at sampai waktu laporan
    DB-->>API: Event yang sudah tersimpan di server
    API->>API: Validasi payload dan agregasi kemunculan kartu per siswa
    API-->>Q: HTTP 200 dengan ringkasan dan jumlah event yang diabaikan
    Q-->>UI: Data laporan
    alt Tidak ada siswa atau tidak ada kalimat valid
      UI-->>T: Tampilkan keadaan kosong yang sesuai
    else Ada kalimat valid
      UI-->>T: Tampilkan kata teratas, total kata dan peringkat per siswa
    end
    opt Ada event yang diabaikan
      UI-->>T: Beri tahu bahwa sebagian aktivitas tidak dapat dihitung
    end
  else Permintaan gagal karena sebab lain
    Q-->>UI: Pesan kesalahan
    UI-->>T: Tampilkan opsi perbarui laporan
  end
```

Event merekam aktivitas akun siswa dan tidak membawa ID kelas. Backend memilih event melalui siswa yang masih menjadi anggota, mulai dari `joined_at` keanggotaan saat ini. Data lokal baru muncul di laporan setelah diterima server. Saat laporan dimuat atau gagal dimuat, FE menyembunyikan hasil sebelumnya.
