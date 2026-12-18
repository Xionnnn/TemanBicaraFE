# Sequence Diagram — Logout

Activity Diagram acuan: [Activity Diagram - Logout.png](<../Activity/Activity Diagram - Logout.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/home/HomeView.tsx`
- `src/auth/session.ts`
- `src/auth/AuthProvider.tsx`
- `TemanBicaraAPI/TemanBicaraAPI/RequestHandlers/Auth/LogoutHandler.cs`
- `src/auth/storage.ts`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Beranda
  participant SC as SessionController
  participant SS as SecureStore
  participant H as Hot SQLite
  participant API as Cold API
  participant DB as PostgreSQL

  U->>UI: Tekan Keluar Akun
  UI-->>U: Tampilkan modal konfirmasi
  alt Batal
    U->>UI: Tekan Batal atau Back
    UI-->>U: Tutup modal
  else Konfirmasi
    U->>UI: Konfirmasi logout
    UI->>SC: logout()
    SC->>SC: Batalkan pekerjaan jaringan akun
    SC->>SS: Kosongkan sesi aktif dan simpan credential untuk dicabut
    SC->>SC: Tunggu pekerjaan lokal akun yang sudah mulai
    SC->>H: Coba akhiri sesi aktivitas terbuka lalu tutup database
    SC-->>UI: Publikasikan signedOut
    UI-->>U: Kembali ke Masuk
    SC->>API: Coba POST /auth/logout dengan credential tertunda
    alt Pencabutan diterima
      API->>DB: Naikkan auth_version jika versi cocok
      API-->>SC: HTTP 204
      SC->>SS: Hapus item pencabutan yang selesai
    else Credential sudah tidak berlaku
      API-->>SC: HTTP 401
      SC->>SS: Hapus item pencabutan yang selesai
    else API tidak dapat menyelesaikan pencabutan
      SC->>SC: Pertahankan antrean untuk percobaan berikutnya
    end
  end
```

Data dan file akun tetap tersimpan di perangkat. Pencabutan yang tertunda dapat dicoba kembali saat aplikasi tersambung, kembali aktif, atau melakukan login berikutnya. Jika penyimpanan jurnal atau penutupan database gagal, SessionController masuk ke status error.
