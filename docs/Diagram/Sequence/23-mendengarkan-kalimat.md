# Sequence Diagram — Mendengarkan Kalimat melalui Text-to-Speech

Activity Diagram acuan: [Activity Diagram - Mendengarkan kalimat.png](<../Activity/Activity Diagram - Mendengarkan kalimat.png>)

**Dasar implementasi yang dianalisis:**
- `src/components/pecs/PecsCommunicationScreen.tsx`
- `src/speech/useSentenceSpeech.ts`
- `src/speech/PlaybackController.ts`
- `src/activity/ActivityRecorder.ts`
- `src/activity/usePecsActivity.ts`
- `src/activity/activityStore.ts`

```mermaid
sequenceDiagram
  actor U as Pengguna
  participant UI as Katalog Gambar
  participant P as PlaybackController
  participant T as Expo Speech
  participant R as Pencatat aktivitas
  participant DB as Hot SQLite
  participant SY as SyncCoordinator

  U->>UI: Tekan tombol suara
  alt Rangkaian kosong atau pemutar sibuk
    UI-->>U: Tombol suara nonaktif
  else Voice Indonesia belum siap
    UI->>P: Minta muat ulang daftar voice
    UI-->>U: Tampilkan petunjuk pengaturan voice saat belum tersedia
  else Rangkaian berisi dan voice siap
    UI->>P: Ajukan teks kalimat dan callback penerimaan
    alt Kalimat melebihi batas mesin
      P-->>UI: Tampilkan pesan kalimat terlalu panjang
    else Permintaan dapat disiapkan
      P->>T: Periksa voice Indonesia dan hentikan keluaran lama
      alt Voice tidak tersedia atau penyiapan gagal
        P-->>UI: Tampilkan pesan kegagalan penyiapan
      else Permintaan diterima
        P->>UI: Jalankan callback penerimaan
        opt Pengguna adalah siswa
          UI-)R: Antrekan pemeriksaan signature dan message_completed
        end
        par Pemutaran suara
          P->>T: Jalankan speak dengan voice Indonesia
          T-->>P: Callback mulai, selesai, berhenti atau gagal
          P-->>UI: Perbarui status pemutaran
        and Pencatatan lokal siswa
          opt Pengguna adalah siswa
            R->>DB: Cek signature dan simpan event baru secara transaksional jika perlu
            alt Operasi lokal berhasil
              DB-->>R: Selesai, termasuk replay tanpa event baru
              R-)SY: Minta percobaan sinkronisasi
            else Operasi lokal gagal
              DB-->>R: Kesalahan penyimpanan
              R-->>UI: Tampilkan pemberitahuan aktivitas belum tersimpan
            end
          end
        end
      end
    end
  end
  opt Clear, keluar dari katalog, background atau logout
    UI-)P: Batalkan penyiapan atau pemutaran
    P->>T: Hentikan suara
  end
```

Callback penerimaan berjalan sebelum pemanggilan `speak`, tetapi audio tidak menunggu SQLite. Replay tanpa perubahan dapat tetap bersuara tanpa event baru. Guru dapat memakai TTS, sementara event aktivitas dicatat khusus untuk siswa.
