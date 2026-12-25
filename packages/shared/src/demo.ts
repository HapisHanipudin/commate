import type { Evidence, RepoEvidence } from "./profile";

/**
 * Fictional developers for Demo Mode. They hold raw evidence instead of ready
 * scores, so the demo runs through the same code as a real GitHub account.
 *
 * Usernames contain an underscore on purpose: GitHub does not allow one, so a
 * demo profile can never point at a real person.
 */
export type DemoDeveloper = {
  username: string;
  name: string;
  bio: string;
  evidence: Evidence;
};

const repo = (
  name: string,
  commits: number,
  languages: Record<string, number>,
  tech: string[],
  description: string,
): RepoEvidence => ({ name, commits, languages, tech, description });

/** The account a visitor uses in Demo Mode. */
export const DEMO_VIEWER = "raka_pratama";

export const DEMO_DEVELOPERS: DemoDeveloper[] = [
  {
    username: DEMO_VIEWER,
    name: "Raka Pratama",
    bio: "Betah di backend, bingung kalau disuruh bikin tampilan. Lagi cari partner buat hackathon.",
    evidence: {
      activeDays: 41,
      hours: { Go: 38, SQL: 7, TypeScript: 5, Python: 3 },
      repos: [
        repo("antrean-api", 96, { Go: 240, Shell: 8, Dockerfile: 2 }, ["PostgreSQL", "Redis", "Docker"], "API antrean klinik dengan nomor urut real-time"),
        repo("kasir-service", 54, { Go: 130, PLpgSQL: 20 }, ["PostgreSQL", "Docker"], "Layanan kasir untuk UMKM, lengkap dengan laporan harian"),
        repo("batas-laju", 31, { Go: 45 }, ["Redis"], "Middleware rate limit untuk net/http"),
        repo("dashboard-kasir", 14, { TypeScript: 60, CSS: 12 }, ["React"], "Dashboard sederhana untuk kasir-service"),
        repo("tugas-basis-data", 18, { Python: 40, PLpgSQL: 14 }, [], "Tugas besar basis data: normalisasi dan query plan"),
      ],
    },
  },
  {
    username: "nadia_putri",
    name: "Nadia Putri",
    bio: "Frontend developer yang rewel soal spacing dan aksesibilitas.",
    evidence: {
      activeDays: 52,
      hours: { TypeScript: 46, CSS: 9, MDX: 3 },
      repos: [
        repo("ruang-kelas", 128, { TypeScript: 310, CSS: 24 }, ["React", "Next.js", "Tailwind CSS"], "Platform kelas online dengan kuis dan pembahasan"),
        repo("komponen-kita", 74, { TypeScript: 180, CSS: 40 }, ["React", "Tailwind CSS"], "Design system dan komponen UI yang ramah keyboard"),
        repo("landing-umkm", 36, { TypeScript: 70, CSS: 18 }, ["Next.js", "Tailwind CSS"], "Template landing page untuk usaha kecil"),
        repo("catat-uang", 29, { JavaScript: 60, CSS: 14, HTML: 6 }, ["React", "Firebase"], "Aplikasi pencatat pengeluaran harian"),
      ],
    },
  },
  {
    username: "bima_saputra",
    name: "Bima Saputra",
    bio: "Bikin aplikasi mobile dari kos-kosan. Flutter dulu, tidur belakangan.",
    evidence: {
      activeDays: 47,
      hours: { Dart: 51, Kotlin: 6 },
      repos: [
        repo("ngekos", 142, { Dart: 420, Kotlin: 8, Swift: 6 }, ["Flutter", "Firebase"], "Aplikasi pencari kos dengan peta dan chat pemilik"),
        repo("jadwal-angkot", 63, { Dart: 150 }, ["Flutter", "Firebase"], "Jadwal dan rute angkot yang tetap jalan saat offline"),
        repo("resep-ibu", 38, { Dart: 96 }, ["Flutter"], "Buku resep keluarga dengan mode memasak"),
        repo("widget-cuaca", 17, { Kotlin: 44 }, ["Android"], "Widget cuaca untuk layar utama Android"),
      ],
    },
  },
  {
    username: "salsa_maharani",
    name: "Salsa Maharani",
    bio: "Machine learning untuk masalah lokal: bahasa daerah, pertanian, banjir.",
    evidence: {
      activeDays: 39,
      hours: { Python: 44, "Jupyter Notebook": 12 },
      repos: [
        repo("deteksi-penyakit-padi", 88, { Python: 120, "Jupyter Notebook": 180 }, ["PyTorch", "OpenCV", "Machine Learning"], "Klasifikasi penyakit daun padi dari foto ponsel"),
        repo("sentimen-jawa", 57, { Python: 90, "Jupyter Notebook": 60 }, ["PyTorch", "Machine Learning", "Pandas"], "Analisis sentimen teks bahasa Jawa"),
        repo("prediksi-banjir", 42, { Python: 80, "Jupyter Notebook": 40 }, ["scikit-learn", "Pandas"], "Prediksi tinggi muka air dari data curah hujan"),
        repo("model-api", 24, { Python: 48, Dockerfile: 2 }, ["FastAPI", "Docker"], "API untuk menyajikan model hasil training"),
      ],
    },
  },
  {
    username: "dimas_nugroho",
    name: "Dimas Nugroho",
    bio: "Senang kalau deploy jadi membosankan.",
    evidence: {
      activeDays: 44,
      hours: null,
      repos: [
        repo("klaster-rumahan", 91, { HCL: 140, Shell: 60, Dockerfile: 10 }, ["Kubernetes", "Terraform", "Docker"], "Klaster Kubernetes di rumah, semuanya dari kode"),
        repo("modul-terraform-aws", 66, { HCL: 220 }, ["Terraform", "AWS"], "Modul Terraform untuk VPC, ECS, dan RDS"),
        repo("pipa-ci", 48, { Shell: 50, Go: 40 }, ["GitHub Actions", "Docker"], "Kumpulan workflow CI yang bisa dipakai ulang"),
        repo("pantau", 35, { Go: 90, Dockerfile: 3 }, ["Docker", "Kubernetes"], "Exporter metrik kecil untuk Prometheus"),
      ],
    },
  },
  {
    username: "kirana_lestari",
    name: "Kirana Lestari",
    bio: "Fullstack Laravel dan Vue. Sering bantu digitalisasi koperasi dan sekolah.",
    evidence: {
      activeDays: 36,
      hours: { PHP: 33, "Vue.js": 14, JavaScript: 6 },
      repos: [
        repo("koperasi-digital", 118, { PHP: 260, Vue: 120, Blade: 40 }, ["Laravel", "MySQL", "Vue"], "Simpan pinjam koperasi dengan persetujuan bertingkat"),
        repo("absen-sekolah", 71, { PHP: 140, Blade: 90, JavaScript: 20 }, ["Laravel", "MySQL"], "Absensi siswa dengan QR dan rekap wali kelas"),
        repo("katalog-batik", 40, { Vue: 90, TypeScript: 30, CSS: 16 }, ["Vue", "Nuxt", "Tailwind CSS"], "Katalog motif batik dengan pencarian warna"),
      ],
    },
  },
  {
    username: "yoga_firmansyah",
    name: "Yoga Firmansyah",
    bio: "TypeScript dari ujung ke ujung. Suka produk yang cepat rilis.",
    evidence: {
      activeDays: 55,
      hours: { TypeScript: 58, SQL: 4 },
      repos: [
        repo("patungan", 134, { TypeScript: 380, CSS: 10 }, ["Next.js", "React", "Prisma", "PostgreSQL"], "Bagi tagihan bareng teman tanpa drama"),
        repo("tiket-komunitas", 82, { TypeScript: 210 }, ["NestJS", "PostgreSQL", "Redis"], "Backend penjualan tiket acara komunitas"),
        repo("pesan-meja", 45, { TypeScript: 120, CSS: 8 }, ["React", "Socket.IO", "Express"], "Reservasi meja kafe dengan status langsung"),
        repo("skrip-harian", 16, { TypeScript: 20, Shell: 6 }, ["Docker"], "Otomatisasi kecil untuk kerja sehari-hari"),
      ],
    },
  },
  {
    username: "intan_permata",
    name: "Intan Permata",
    bio: "Web kreatif, animasi, dan visualisasi data yang bisa dimainkan.",
    evidence: {
      activeDays: 33,
      hours: { Svelte: 21, TypeScript: 15, GLSL: 6 },
      repos: [
        repo("peta-gempa", 77, { Svelte: 110, TypeScript: 90 }, ["Svelte", "Three.js"], "Visualisasi 3D gempa di Indonesia sejak 1970"),
        repo("museum-wayang", 58, { TypeScript: 130, GLSL: 30, CSS: 20 }, ["Three.js", "Astro"], "Museum wayang virtual di browser"),
        repo("grafik-kopi", 34, { Svelte: 70, CSS: 18 }, ["Svelte", "Tailwind CSS"], "Cerita data tentang harga kopi petani"),
      ],
    },
  },
  {
    username: "farhan_akbar",
    name: "Farhan Akbar",
    bio: "Android native. Peduli ukuran APK dan baterai pengguna.",
    evidence: {
      activeDays: 30,
      hours: null,
      repos: [
        repo("kasir-warung", 104, { Kotlin: 300, Java: 24 }, ["Android", "Firebase"], "Kasir warung yang jalan penuh tanpa internet"),
        repo("baca-meteran", 52, { Kotlin: 140 }, ["Android", "TensorFlow"], "Baca angka meteran listrik lewat kamera"),
        repo("pustaka-cetak", 27, { Kotlin: 60, Java: 30 }, ["Android"], "Pustaka cetak struk Bluetooth"),
      ],
    },
  },
  {
    username: "tiara_anggraini",
    name: "Tiara Anggraini",
    bio: "Backend Python. Suka API yang dokumentasinya enak dibaca.",
    evidence: {
      activeDays: 43,
      hours: { Python: 48, SQL: 8 },
      repos: [
        repo("donor-darah", 97, { Python: 260, HTML: 20 }, ["Django", "PostgreSQL", "Redis"], "Pencocokan pendonor dan rumah sakit terdekat"),
        repo("layanan-surat", 61, { Python: 130, Dockerfile: 2 }, ["FastAPI", "PostgreSQL", "Docker"], "API surat menyurat kelurahan"),
        repo("impor-csv", 33, { Python: 60 }, ["Pandas", "FastAPI"], "Impor CSV berukuran besar tanpa kehabisan memori"),
      ],
    },
  },
  {
    username: "galih_wicaksono",
    name: "Galih Wicaksono",
    bio: "Java dan Spring di siang hari, sistem terdistribusi di malam hari.",
    evidence: {
      activeDays: 28,
      hours: { Java: 36, SQL: 5 },
      repos: [
        repo("dompet-inti", 112, { Java: 340, Dockerfile: 3 }, ["Spring", "PostgreSQL", "Docker"], "Inti dompet digital dengan pencatatan dua sisi"),
        repo("antre-pesan", 49, { Java: 120 }, ["Spring", "Redis"], "Antrean pesan sederhana untuk belajar konsensus"),
        repo("sewa-alat", 38, { Java: 90, HTML: 20 }, ["Spring", "MySQL"], "Penyewaan alat berat untuk kontraktor"),
      ],
    },
  },
  {
    username: "maya_kusuma",
    name: "Maya Kusuma",
    bio: "Data analyst. Angka dulu, opini kemudian.",
    evidence: {
      activeDays: 26,
      hours: { Python: 22, R: 18 },
      repos: [
        repo("inflasi-pangan", 58, { R: 90, Python: 40 }, ["Pandas"], "Analisis harga pangan harian per provinsi"),
        repo("dasbor-puskesmas", 44, { Python: 80 }, ["Streamlit", "Pandas"], "Dasbor kunjungan puskesmas untuk dinas kesehatan"),
        repo("survei-kampus", 31, { "Jupyter Notebook": 70, R: 30 }, ["Pandas", "scikit-learn"], "Segmentasi hasil survei mahasiswa"),
      ],
    },
  },
  {
    username: "reza_hidayat",
    name: "Reza Hidayat",
    bio: "Firmware, Rust, dan solder yang selalu panas.",
    evidence: {
      activeDays: 35,
      hours: { Rust: 29, "C++": 17 },
      repos: [
        repo("kebun-pintar", 83, { "C++": 160, C: 60, Rust: 40 }, [], "Penyiraman otomatis dengan ESP32 dan sensor tanah"),
        repo("gerbang-mqtt", 64, { Rust: 190, Dockerfile: 2 }, ["Docker"], "Gateway MQTT hemat memori untuk ribuan sensor"),
        repo("alarm-banjir", 37, { Rust: 60, "C++": 50 }, [], "Sensor tinggi air dengan notifikasi warga"),
      ],
    },
  },
  {
    username: "putri_wulandari",
    name: "Putri Wulandari",
    bio: "React Native dan Expo. Satu basis kode, dua toko aplikasi.",
    evidence: {
      activeDays: 49,
      hours: { TypeScript: 41, JavaScript: 5 },
      repos: [
        repo("titip-belanja", 109, { TypeScript: 290 }, ["React Native", "Expo", "Supabase"], "Titip belanja ke tetangga yang sedang ke pasar"),
        repo("ngaji-harian", 56, { TypeScript: 130 }, ["React Native", "Expo"], "Pengingat dan catatan mengaji harian"),
        repo("web-komunitas", 32, { TypeScript: 80, CSS: 12 }, ["React", "Next.js"], "Situs komunitas mobile developer"),
      ],
    },
  },
  {
    username: "arif_setiawan",
    name: "Arif Setiawan",
    bio: "Baru setahun ngoding, siap belajar bareng.",
    evidence: {
      activeDays: 12,
      hours: null,
      repos: [
        repo("portofolio", 23, { HTML: 40, CSS: 30, JavaScript: 14 }, [], "Portofolio pertama"),
        repo("todo-list", 14, { JavaScript: 24, CSS: 8, HTML: 6 }, [], "Daftar tugas dengan penyimpanan lokal"),
        repo("belajar-react", 9, { JavaScript: 30, CSS: 6 }, ["React"], "Catatan latihan React"),
      ],
    },
  },
];
