import {
  sanitizeExternalUrl,
  sanitizeMediaUrl,
  stripDangerousKeys,
} from '../utils/schoolLogic';

export interface MadrasahPhotoAsset {
  id: string;
  title: string;
  category: string;
  caption: string;
  url: string;
  dateAdded: string;
}

export interface ProgramTabItem {
  id: string;
  name: string;
  description: string;
  whatIsLearned: string[];
  activities: string[];
  competencies: string[];
  outcomes: string[];
  imageUrl: string;
  statusNote: string;
}

export interface FacilityItem {
  id: string;
  name: string;
  category: string;
  description: string;
  details: string[];
  imageUrl: string;
  isVerifiedDoc: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  publishedAt: string;
  imageUrl: string;
  isFeatured: boolean;
  status: 'published' | 'draft';
}

export interface CalendarAgendaItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: 'akademik' | 'spmb' | 'keislaman' | 'kegiatan';
  description: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  category: string;
  date: string;
  detail: string;
  isPriority: boolean;
}

export interface PartnerItem {
  id: string;
  name: string;
  category: string;
  description: string;
  websiteUrl: string;
  logoText: string;
  isVisible: boolean;
  orderIndex: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  eventName: string;
  level: string;
  year: string;
  imageUrl: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  roleLabel: string;
  quote: string;
}

export interface SpmbWaveConfig {
  id: string;
  name: string;
  period: string;
  quota: string;
  registrationFee: string;
  status: 'Dibuka' | 'Segera Dibuka' | 'Ditutup';
}

export interface VideoPlaylistItem {
  id: string;
  title: string;
  category: string;
  url: string;
  thumbnailUrl: string;
  duration?: string;
  description?: string;
}

export interface MadrasahCmsState {
  topBar: {
    whatsappDisplay: string;
    whatsappLink: string;
    contactInfo: string;
    locationLabel: string;
    instagramUrl: string;
    tiktokUrl: string;
    facebookUrl: string;
    youtubeUrl: string;
  };
  hero: {
    badge: string;
    headline: string;
    description: string;
    primaryCtaText: string;
    secondaryCtaText: string;
    backgroundImageUrl: string;
  };
  statistics: {
    id: string;
    label: string;
    numericValue: number | null;
    placeholderText: string;
    suffix: string;
    note: string;
  }[];
  about: {
    kicker: string;
    title: string;
    foundedYearNote: string;
    historyText: string;
    identityText: string;
    excellenceList: string[];
    imageUrl: string;
  };
  visionMission: {
    visionTitle: string;
    visionText: string;
    missionList: string[];
    isPlaceholder: boolean;
  };
  videoProfile: {
    kicker: string;
    title: string;
    description: string;
    primaryCtaText: string;
    secondaryCtaText: string;
    overlayTitle: string;
    overlaySubtitle: string;
    youtubeChannelUrl: string;
    youtubeEmbedUrl: string;
    thumbnailUrl: string;
    playlist: VideoPlaylistItem[];
  };
  programs: ProgramTabItem[];
  gallery: MadrasahPhotoAsset[];
  facilities: FacilityItem[];
  achievements: AchievementItem[];
  news: NewsItem[];
  calendarAgendas: CalendarAgendaItem[];
  announcements: AnnouncementItem[];
  spmbConfig: {
    academicYear: string;
    headline: string;
    description: string;
    bankAccountInfo: string;
    qrisMerchantName: string;
    committeeWhatsapp: string;
    waves: SpmbWaveConfig[];
  };
  partners: PartnerItem[];
  testimonials: TestimonialItem[];
  schoolIdentity: {
    schoolName: string;
    shortTagline: string;
    npsn: string;
    npsnReferenceUrl: string;
    accreditation: string;
    schoolStatus: string;
    educationLevel: string;
    fullAddress: string;
  };
  contact: {
    addressNote: string;
    districtLabel: string;
    mapsEmbedQuery: string;
    mapsDirectUrl?: string;
    operationalHours: string;
  };
  footer: {
    description: string;
    copyrightText: string;
    ctaButtonText: string;
  };
  sectionHeadings: {
    partnersKicker: string;
    partnersTitle: string;
    programsKicker: string;
    programsTitle: string;
    programsSubtitle: string;
    galleryKicker: string;
    galleryTitle: string;
    facilitiesKicker: string;
    facilitiesTitle: string;
    facilitiesSubtitle: string;
    achievementsKicker: string;
    achievementsTitle: string;
    newsKicker: string;
    newsTitle: string;
    announcementsKicker: string;
    announcementsTitle: string;
    testimonialsKicker: string;
    testimonialsTitle: string;
    contactKicker: string;
    contactTitle: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
  };
}

export const INITIAL_MADRASAH_PHOTOS: MadrasahPhotoAsset[] = [
  {
    id: 'photo-gedung',
    title: 'Gedung Utama MTs NU NURUSSALAM KUDUS',
    category: 'Infrastruktur & Lingkungan',
    caption: 'Dokumentasi gedung utama dan halaman MTs NU NURUSSALAM KUDUS di Kecamatan Gebog, Kabupaten Kudus.',
    url: '/src/assets/images/madrasah_building_kudus_1796099017643.jpg',
    dateAdded: '2026-11-30',
  },
  {
    id: 'photo-lab-komputer',
    title: 'Laboratorium Komputer Madrasah',
    category: 'Fasilitas Pendidikan',
    caption: 'Fasilitas laboratorium komputer untuk menunjang literasi digital, asesmen berbasis komputer, dan teknologi informasi.',
    url: '/src/assets/images/madrasah_computer_lab_1796099017217.jpg',
    dateAdded: '2026-11-30',
  },
  {
    id: 'photo-pembelajaran-komputer',
    title: 'Kegiatan Pembelajaran Komputer & Literasi Digital',
    category: 'Dokumentasi Pembelajaran',
    caption: 'Suasana kegiatan belajar mengajar teknologi informasi dan komputer dengan pendampingan guru secara interaktif.',
    url: '/src/assets/images/madrasah_computer_learning_1796099019633.jpg',
    dateAdded: '2026-11-30',
  },
  {
    id: 'photo-siswa-guru',
    title: 'Kebersamaan Peserta Didik dan Tenaga Pendidik',
    category: 'Keluarga Besar Madrasah',
    caption: 'Potret kebersamaan siswa-siswi dan dewan guru MTs NU NURUSSALAM KUDUS dalam membangun budaya akhlakul karimah.',
    url: '/src/assets/images/madrasah_students_teachers_1796099020762.jpg',
    dateAdded: '2026-11-30',
  },
];

export const INITIAL_CMS_STATE: MadrasahCmsState = {
  topBar: {
    whatsappDisplay: '+06282326110578',
    whatsappLink: 'https://wa.me/6282326110578',
    contactInfo: 'Layanan Informasi & Sekretariat SPMB 2027/2028',
    locationLabel: 'Jl. Raya Besito No. 47 A, Gebog, Kudus',
    instagramUrl: 'https://www.instagram.com/mtsnurussalamkuduss?igsh=MWpsZmk5djV0OHZ4aA==',
    tiktokUrl: 'https://www.tiktok.com/@mtsnurussalamkudus?_t=8rseJ51APBY&_r=1',
    facebookUrl: 'https://www.facebook.com/share/1BCg3PvTA1/',
    youtubeUrl: 'https://youtube.com/@officialnurussalamkudus1687?si=qTgd-p_ygyq4W5Uc',
  },
  hero: {
    badge: 'Madrasah Tsanawiyah (NPSN: 20364157 · Akreditasi A) · Gebog, Kudus · TA 2027/2028',
    headline: 'MEMBENTUK GENERASI ISLAMI, CERDAS, BERPRESTASI DAN BERAKHLAK MULIA',
    description:
      'MTs NU NURUSSALAM KUDUS hadir sebagai lembaga pendidikan Islam yang mengembangkan potensi peserta didik melalui pembelajaran berkualitas, nilai keislaman, karakter dan penguasaan teknologi.',
    primaryCtaText: 'Jelajahi Madrasah',
    secondaryCtaText: 'Daftar Siswa Baru',
    backgroundImageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
  },
  statistics: [
    {
      id: 'stat-founded',
      label: 'Tahun Berdiri',
      numericValue: null,
      placeholderText: 'Terakreditasi A',
      suffix: '',
      note: 'Data resmi lembaga terdaftar di Kementerian Agama RI (NPSN 20364157).',
    },
    {
      id: 'stat-students',
      label: 'Total Peserta Didik',
      numericValue: null,
      placeholderText: 'Peserta Didik Aktif',
      suffix: ' Siswa',
      note: 'Diperbarui secara berkala sesuai data pokok pendidikan madrasah',
    },
    {
      id: 'stat-teachers',
      label: 'Tenaga Pendidik',
      numericValue: null,
      placeholderText: 'Dewan Guru & Staf',
      suffix: ' Pendidik',
      note: 'Pendidik berkualifikasi akademik dan kompetensi keislaman',
    },
    {
      id: 'stat-alumni',
      label: 'Jaringan Alumni',
      numericValue: null,
      placeholderText: 'Database Alumni',
      suffix: ' Alumni',
      note: 'Melanjutkan ke jenjang MA/SMA/SMK dan pesantren',
    },
    {
      id: 'stat-programs',
      label: 'Program & Bidang Fokus',
      numericValue: 7,
      placeholderText: '7 Bidang',
      suffix: ' Bidang',
      note: 'Kategori pengembangan kurikulum dan pembinaan karakter',
    },
  ],
  about: {
    kicker: 'Tentang Madrasah',
    title: 'Pendidikan Islam Modern yang Berakar pada Akhlak dan Penguasaan Teknologi',
    foundedYearNote: 'NPSN: 20364157 · Akreditasi A · Status Sekolah: Swasta · Bentuk Pendidikan: MTs',
    historyText:
      'MTs NU NURUSSALAM KUDUS berlokasi di JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah. Madrasah ini berkomitmen menghadirkan lingkungan belajar yang kondusif, memadukan tradisi keilmuan Islam Ahlussunnah wal Jamaah dengan keterampilan literasi akademik dan teknologi masa kini.',
    identityText:
      'Setiap peserta didik dibimbing secara personal oleh dewan guru agar tumbuh menjadi pribadi yang santun, disiplin dalam beribadah, cakap menggunakan perangkat teknologi informasi, serta siap melanjutkan pendidikan ke jenjang yang lebih tinggi.',
    excellenceList: [
      'Pembiasaan ibadah harian, tadarus Al-Qur’an, dan pembinaan adab Islami.',
      'Fasilitas Laboratorium Komputer terintegrasi untuk pembelajaran digital.',
      'Pendampingan akademik terstruktur oleh tenaga pendidik berpengalaman.',
      'Lingkungan belajar yang aman, tertib, dan kolaboratif di Gebog, Kudus.',
    ],
    imageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
  },
  visionMission: {
    visionTitle: 'Visi & Misi Resmi MTs NU NURUSSALAM KUDUS',
    visionText:
      'Terwujudnya generasi muslim yang berakhlakul karimah, unggul dalam prestasi akademik, berwawasan kebangsaan, serta terampil menguasai ilmu pengetahuan dan teknologi informasi.',
    missionList: [
      'Menyelenggarakan pendidikan keislaman dan akademik yang terstruktur sesuai kurikulum madrasah.',
      'Membina akhlakul karimah, kedisiplinan ibadah, dan kecintaan terhadap Al-Qur’an dalam keseharian siswa.',
      'Mengembangkan kecakapan literasi, numerasi, dan penguasaan teknologi informasi di Laboratorium Komputer.',
      'Membangun sinergi harmonis antara madrasah, wali murid, dan masyarakat di Kabupaten Kudus.',
    ],
    isPlaceholder: false,
  },
  videoProfile: {
    kicker: '04. Dokumentasi Audiovisual',
    title: 'Profil MTs NU NURUSSALAM KUDUS',
    description:
      'Kenali lebih dekat lingkungan, kegiatan, dan proses pembelajaran MTs NU NURUSSALAM KUDUS melalui kanal dokumentasi resmi madrasah.',
    primaryCtaText: 'Kunjungi Kanal YouTube Resmi',
    secondaryCtaText: 'Daftar SPMB 2027/2028',
    overlayTitle: 'Kanal YouTube Resmi: @officialnurussalamkudus1687',
    overlaySubtitle:
      'Klik tombol putar untuk mengunjungi kanal dokumentasi kegiatan resmi MTs NU NURUSSALAM KUDUS.',
    youtubeChannelUrl: 'https://youtube.com/@officialnurussalamkudus1687?si=qTgd-p_ygyq4W5Uc',
    youtubeEmbedUrl: '',
    thumbnailUrl: INITIAL_MADRASAH_PHOTOS[3].url,
    playlist: [],
  },
  programs: [
    {
      id: 'prog-keislaman',
      name: 'Pendidikan Keislaman',
      description:
        'Penguatan fondasi akidah, akhlak, fikih ibadah, serta sejarah kebudayaan Islam yang aplikatif dalam kehidupan sehari-hari peserta didik.',
      whatIsLearned: [
        'Al-Qur’an Hadis & Tajwid Terapan',
        'Akidah Akhlak & Adab Penuntut Ilmu',
        'Fikih Ibadah Amaliyah & Muamalah Dasar',
        'Sejarah Kebudayaan Islam & Keteladanan Ulama',
      ],
      activities: [
        'Pembiasaan shalat berjamaah dan dzikir bersama',
        'Praktik ibadah terpadu dan bimbingan baca kitab/materi diniyah',
      ],
      competencies: [
        'Ketaatan beribadah dengan tata cara yang sahih',
        'Sikap tawadhu, jujur, serta hormat kepada orang tua dan guru',
      ],
      outcomes: [
        'Peserta didik memiliki landasan keislaman yang kuat dan berakhlak mulia di lingkungan keluarga maupun masyarakat.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[3].url,
      statusNote: 'Kurikulum Keislaman MTs NU NURUSSALAM KUDUS.',
    },
    {
      id: 'prog-tahfidz',
      name: "Tahfidz dan Al-Qur'an",
      description:
        'Program pembinaan baca tulis Al-Qur’an secara tartil sesuai kaidah tajwid serta bimbingan hafalan bertahap sesuai kemampuan peserta didik.',
      whatIsLearned: [
        'Tahsinul Qira’ah & Makharijul Huruf',
        'Hukum Bacaan Tajwid & Gharib',
        'Hafalan Juz Amma (Juz 30) dan Surat Pilihan',
      ],
      activities: [
        'Tadarus pagi sebelum jam pelajaran dimulai',
        'Setoran hafalan (talaqqi) dan muraja’ah berkala bersama pembimbing',
      ],
      competencies: [
        'Kelancaran membaca Al-Qur’an sesuai kaidah tajwid',
        'Konsistensi menjaga hafalan surat-surat Al-Qur’an',
      ],
      outcomes: [
        'Peserta didik mampu membaca Al-Qur’an dengan fasih dan memiliki bekal hafalan yang terjaga.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
      statusNote: 'Pembinaan tahfidz bertahap didampingi asatidz pembimbing.',
    },
    {
      id: 'prog-akademik',
      name: 'Akademik',
      description:
        'Pembelajaran sains, matematika, ilmu pengetahuan sosial, dan humaniora yang terstruktur untuk membangun daya pikir kritis dan analitis.',
      whatIsLearned: [
        'Matematika & Penalaran Kuantitatif',
        'Ilmu Pengetahuan Alam (Fisika, Biologi Terpadu)',
        'Ilmu Pengetahuan Sosial & Pendidikan Kewarganegaraan',
      ],
      activities: [
        'Diskusi kelas aktif, pemecahan masalah, dan evaluasi berkala',
        'Persiapan asesmen madrasah dan pembinaan akademik terarah',
      ],
      competencies: [
        'Kemampuan berpikir logis, sistematis, dan pemecahan masalah',
        'Kesiapan akademik melanjutkan ke jenjang MA/SMA/SMK favorit',
      ],
      outcomes: [
        'Ketuntasan kompetensi akademik nasional dengan pemahaman konsep yang mendalam.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[2].url,
      statusNote: 'Format kurikulum fleksibel diatur melalui modul Sistem Akademik.',
    },
    {
      id: 'prog-teknologi',
      name: 'Teknologi dan Digital',
      description:
        'Pemanfaatan fasilitas Laboratorium Komputer MTs NU NURUSSALAM KUDUS untuk membekali peserta didik dengan literasi digital, pengoperasian perangkat lunak, dan etika berinternet.',
      whatIsLearned: [
        'Pengoperasian Komputer & Sistem Operasi',
        'Aplikasi Perkantoran (Pengolah Kata, Angka, dan Presentasi)',
        'Literasi Digital, Keamanan Informasi, & Etika Internet Sehat',
      ],
      activities: [
        'Praktikum langsung di Laboratorium Komputer MTs NU NURUSSALAM KUDUS',
        'Pelaksanaan simulasi dan asesmen berbasis komputer',
      ],
      competencies: [
        'Kemampuan mengoperasikan komputer untuk tugas akademik dan produktivitas',
        'Kecakapan memilah informasi digital secara bijak dan aman',
      ],
      outcomes: [
        'Peserta didik terampil menggunakan perangkat teknologi informasi secara produktif dan bertanggung jawab.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[1].url,
      statusNote: 'Didukung fasilitas Laboratorium Komputer MTs NU NURUSSALAM KUDUS.',
    },
    {
      id: 'prog-literasi',
      name: 'Literasi',
      description:
        'Budaya membaca, memahami teks, menulis karya reflektif, serta mengkomunikasikan gagasan secara santun dan terstruktur.',
      whatIsLearned: [
        'Pemahaman Bacaan & Analisis Informasi',
        'Penulisan Ringkasan, Esai Pendek, dan Karya Tulis',
        'Komunikasi Lisan & Presentasi Kelas',
      ],
      activities: [
        'Gerakan literasi madrasah dan telaah buku bacaan',
        'Latihan menyusun rangkuman materi pembelajaran',
      ],
      competencies: [
        'Kecermatan memahami isi teks dan menyimpulkan informasi',
        'Keberanian menyampaikan pendapat secara santun',
      ],
      outcomes: [
        'Meningkatnya minat baca dan kecakapan komunikasi tertulis maupun lisan.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[2].url,
      statusNote: 'Penguatan budaya baca-tulis dan literasi madrasah.',
    },
    {
      id: 'prog-bahasa',
      name: 'Bahasa',
      description:
        'Pengembangan kecakapan berbahasa Indonesia, Bahasa Arab, dan Bahasa Inggris sebagai jembatan memahami literatur Islam maupun global.',
      whatIsLearned: [
        'Bahasa Arab (Mufradat, Hiwar, Qira’ah, dan Tarkib Dasar)',
        'Bahasa Inggris (Reading, Vocabulary, dan Conversation Dasar)',
        'Bahasa Indonesia Baku & Sastra',
      ],
      activities: [
        'Latihan percakapan dasar dan pengayaan kosakata harian',
        'Pembacaan teks berbahasa Arab dan Inggris di kelas',
      ],
      competencies: [
        'Penguasaan kosakata dasar Bahasa Arab dan Bahasa Inggris',
        'Kemampuan memahami teks dan instruksi bilingual',
      ],
      outcomes: [
        'Peserta didik memiliki dasar kemampuan bahasa asing untuk studi keislaman dan akademik lanjutan.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[3].url,
      statusNote: 'Pembelajaran Bahasa Indonesia, Bahasa Arab, dan Bahasa Inggris terstruktur.',
    },
    {
      id: 'prog-ekstrakurikuler',
      name: 'Ekstrakurikuler',
      description:
        'Wadah pengembangan minat, bakat, kepemimpinan, kepedulian sosial, dan kebugaran jasmani peserta didik di luar jam pelajaran kelas.',
      whatIsLearned: [
        'Kepanduan, Kedisiplinan, dan Kemandirian',
        'Kerja Sama Tim & Kepemimpinan Organisasi Siswa',
        'Seni Islami, Olahraga, dan Keterampilan Praktis',
      ],
      activities: [
        'Latihan rutin ekstrakurikuler sesuai jadwal madrasah',
        'Kegiatan bakti sosial dan peringatan hari besar Islam',
      ],
      competencies: [
        'Jiwa kepemimpinan, tanggung jawab, dan solidaritas',
        'Keseimbangan antara kecerdasan intelektual, sosial, dan fisik',
      ],
      outcomes: [
        'Tumbuhnya rasa percaya diri dan bakat positif peserta didik.',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
      statusNote: 'Pengembangan bakat, kepanduan, dan seni Islami peserta didik.',
    },
  ],
  gallery: INITIAL_MADRASAH_PHOTOS,
  facilities: [
    {
      id: 'fac-gedung',
      name: 'Gedung Utama & Ruang Kelas Madrasah',
      category: 'Sarana Utama (Terdokumentasi)',
      description:
        'Gedung pembelajaran MTs NU NURUSSALAM KUDUS yang bersih, representatif, dan dikelilingi halaman yang asri untuk mendukung kegiatan akademik serta pembiasaan ibadah.',
      details: [
        'Ruang kelas dengan pencahayaan dan sirkulasi udara alami yang nyaman',
        'Halaman madrasah untuk upacara, apel pagi, dan aktivitas luar ruang',
        'Lingkungan aman dan kondusif di wilayah Gebog, Kudus',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
      isVerifiedDoc: true,
    },
    {
      id: 'fac-lab-komputer',
      name: 'Laboratorium Komputer & Literasi Digital',
      category: 'Sarana Teknologi (Terdokumentasi)',
      description:
        'Ruang laboratorium komputer lengkap dengan perangkat PC desktop untuk menunjang praktikum teknologi informasi, pembelajaran digital, dan pelaksanaan asesmen berbasis komputer.',
      details: [
        'Unit komputer desktop siap pakai untuk kegiatan praktikum siswa',
        'Tata ruang ergonomis untuk bimbingan langsung oleh guru pengampu',
        'Digunakan untuk pembelajaran TIK, literasi digital, dan ujian berbasis komputer',
      ],
      imageUrl: INITIAL_MADRASAH_PHOTOS[1].url,
      isVerifiedDoc: true,
    },
  ],
  achievements: [],
  news: [
    {
      id: 'news-spmb-2027',
      title: 'Informasi Resmi Persiapan Penerimaan Peserta Didik Baru (SPMB) Tahun Ajaran 2027/2028',
      summary:
        'MTs NU NURUSSALAM KUDUS membuka layanan informasi dan pendaftaran daring calon peserta didik baru Tahun Ajaran 2027/2028.',
      content:
        'Panitia Sistem Penerimaan Murid Baru (SPMB) MTs NU NURUSSALAM KUDUS menyediakan portal pendaftaran daring terintegrasi untuk memudahkan calon siswa dan wali murid dalam melakukan pengisian formulir, unggah berkas persyaratan, serta pemantauan status verifikasi secara transparan.',
      category: 'SPMB 2027/2028',
      publishedAt: '2026-11-30',
      imageUrl: INITIAL_MADRASAH_PHOTOS[0].url,
      isFeatured: true,
      status: 'published',
    },
    {
      id: 'news-pembelajaran-tik',
      title: 'Penguatan Literasi Digital Peserta Didik Melalui Praktikum di Laboratorium Komputer',
      summary:
        'Peserta didik mengikuti pembelajaran berbasis teknologi informasi di Laboratorium Komputer dengan bimbingan guru pengampu.',
      content:
        'Melalui fasilitas Laboratorium Komputer, MTs NU NURUSSALAM KUDUS terus membekali siswa dengan keterampilan literasi digital dan pemanfaatan perangkat teknologi secara sehat, produktif, serta beretika.',
      category: 'Kegiatan Pembelajaran',
      publishedAt: '2026-11-28',
      imageUrl: INITIAL_MADRASAH_PHOTOS[2].url,
      isFeatured: false,
      status: 'published',
    },
    {
      id: 'news-kebersamaan-madrasah',
      title: 'Sinergi Pendidik dan Siswa dalam Membangun Budaya Madrasah Berakhlakul Karimah',
      summary:
        'Komitmen dewan guru MTs NU NURUSSALAM KUDUS dalam mendampingi perkembangan akademik dan karakter keislaman peserta didik.',
      content:
        'Pendidikan di MTs NU NURUSSALAM KUDUS menempatkan keteladanan guru dan pembiasaan adab sebagai fondasi utama dalam setiap aktivitas belajar mengajar di lingkungan madrasah.',
      category: 'Profil & Budaya',
      publishedAt: '2026-11-25',
      imageUrl: INITIAL_MADRASAH_PHOTOS[3].url,
      isFeatured: false,
      status: 'published',
    },
  ],
  calendarAgendas: [
    {
      id: 'cal-1',
      title: 'Pembukaan Informasi & Layanan Konsultasi SPMB 2027/2028',
      date: '2026-11-30',
      type: 'spmb',
      description: 'Layanan informasi pendaftaran calon peserta didik baru melalui portal online dan WhatsApp resmi panitia.',
    },
  ],
  announcements: [
    {
      id: 'ann-spmb-1',
      title: 'Layanan Pendaftaran Online & Informasi SPMB MTs NU NURUSSALAM KUDUS Tahun Ajaran 2027/2028',
      category: 'Prioritas SPMB',
      date: '30 November 2026',
      detail:
        'Calon peserta didik dan wali murid dapat mengakses formulir pendaftaran online SPMB 2027/2028 atau menghubungi WhatsApp Admin resmi madrasah di +06282326110578. Jadwal gelombang, kuota, dan rincian biaya resmi diperbarui langsung oleh Panitia SPMB melalui database.',
      isPriority: true,
    },
  ],
  spmbConfig: {
    academicYear: '2027/2028',
    headline: 'MASA DEPAN CERDAS DIMULAI DARI SINI',
    description: 'Jadilah bagian dari keluarga besar MTs NU NURUSSALAM KUDUS.',
    bankAccountInfo: 'Konfirmasi Rekening Resmi Madrasah melalui Panitia SPMB (+06282326110578)',
    qrisMerchantName: 'MTs NU NURUSSALAM KUDUS',
    committeeWhatsapp: '+06282326110578',
    waves: [
      {
        id: 'gelombang-1',
        name: 'Gelombang I (Jalur Awal)',
        period: 'Tahun Ajaran 2027/2028 · Informasi Resmi Panitia SPMB',
        quota: 'Sesuai Kuota Resmi Madrasah',
        registrationFee: 'Sesuai Ketentuan Panitia SPMB',
        status: 'Dibuka',
      },
      {
        id: 'gelombang-2',
        name: 'Gelombang II (Jalur Reguler)',
        period: 'Tahun Ajaran 2027/2028 · Informasi Resmi Panitia SPMB',
        quota: 'Sesuai Kuota Resmi Madrasah',
        registrationFee: 'Sesuai Ketentuan Panitia SPMB',
        status: 'Segera Dibuka',
      },
    ],
  },
  partners: [],
  testimonials: [],
  schoolIdentity: {
    schoolName: 'MTs NU NURUSSALAM KUDUS',
    shortTagline: 'Madrasah Tsanawiyah · Gebog, Kudus',
    npsn: '20364157',
    npsnReferenceUrl: 'https://referensi.data.kemdikbud.go.id/pendidikan/npsn/20364157',
    accreditation: 'A',
    schoolStatus: 'Swasta',
    educationLevel: 'MTs',
    fullAddress: 'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah',
  },
  contact: {
    addressNote:
      'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah · Titik Koordinat: -6.754232, 110.8431152',
    districtLabel: 'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah',
    mapsEmbedQuery: '-6.754232,110.8431152',
    mapsDirectUrl:
      'https://www.google.com/maps/place/MTs+NU+Nurussalam/@-6.7542328,110.8431082,87m/data=!3m1!1e3!4m12!1m5!3m4!2zNsKwNDUnMTUuMSJTIDExMMKwNTAnMzQuNCJF!8m2!3d-6.7542!4d110.8429!3m5!1s0x2e70db0686a5e2f3:0x714ceb6b571a9d5b!8m2!3d-6.754232!4d110.8431152!16s%2Fg%2F1hm417rkq?entry=ttu&g_ep=EgoyMDI2MTIwNy4wIKXMDSoASAFQAw%3D%3D',
    operationalHours: 'Senin – Sabtu · 07.00 – 14.00 WIB (Atau sesuai ketetapan madrasah)',
  },
  footer: {
    description:
      'Lembaga pendidikan Islam tingkat Madrasah Tsanawiyah yang mengintegrasikan pembinaan akhlakul karimah, keunggulan akademik, dan literasi teknologi.',
    copyrightText: 'MTs NU NURUSSALAM KUDUS. Hak Cipta Dilindungi.',
    ctaButtonText: 'Pendaftaran Siswa Baru 2027/2028',
  },
  sectionHeadings: {
    partnersKicker: '03. Jejaring Kelembagaan',
    partnersTitle: 'Mitra dan Kerja Sama',
    programsKicker: '05. Kurikulum & Pengembangan Kompetensi',
    programsTitle: 'Program Unggulan MTs NU NURUSSALAM KUDUS',
    programsSubtitle:
      'Pilih kategori program untuk melihat fokus materi pembelajaran, aktivitas pembiasaan, serta kompetensi yang dikembangkan. Seluruh rincian dapat disesuaikan oleh Admin Madrasah.',
    galleryKicker: '06. Dokumentasi Autentik Madrasah',
    galleryTitle: 'Galeri Kegiatan',
    facilitiesKicker: '07. Sarana & Prasarana Pendidikan',
    facilitiesTitle: 'Fasilitas Madrasah',
    facilitiesSubtitle:
      'Menampilkan sarana dan prasarana pembelajaran yang mendukung aktivitas akademik, ibadah, dan literasi digital peserta didik.',
    achievementsKicker: '08. Rekam Jejak Akademik & Non-Akademik',
    achievementsTitle: 'Prestasi Siswa',
    newsKicker: '09. Kabar Madrasah & Agenda Akademik',
    newsTitle: 'Berita dan Kalender Pendidikan',
    announcementsKicker: '10. Informasi Resmi Madrasah',
    announcementsTitle: 'Pengumuman Penting',
    testimonialsKicker: '11. Suara Keluarga Besar Madrasah',
    testimonialsTitle: 'Testimoni Siswa, Alumni, dan Wali Murid',
    contactKicker: '12. Hubungi Kami & Peta Lokasi',
    contactTitle: 'Kontak dan Lokasi MTs NU NURUSSALAM KUDUS',
  },
  seo: {
    metaTitle: 'MTs NU NURUSSALAM KUDUS — Portal Resmi & Sistem Informasi Madrasah',
    metaDescription:
      'Portal Resmi, SPMB Online 2027/2028, dan Sistem Informasi Akademik Terpadu MTs NU NURUSSALAM KUDUS (NPSN: 20364157, Akreditasi A), Jl. Raya Besito No. 47 A, Gebog, Kudus, Jawa Tengah.',
  },
};

function sanitizeLegacyCmsCopy(value: string | undefined, fallback: string): string {
  const clean = (value || '').trim();
  if (!clean) return fallback;
  if (
    /atur\s+(url\s+video\s+)?di\s+cms|kelola\s+.*\s+cms|diatur\s+(panitia\s+)?(via|melalui|di)\s+cms|data\s+emis\s*\/\s*cms|melalui\s+(dashboard\s+)?cms|cms\s+dinamis/i.test(
      clean
    )
  ) {
    return fallback;
  }
  return clean;
}

export function mergeCmsWithDefaults(raw: Partial<MadrasahCmsState> | null | undefined): MadrasahCmsState {
  if (!raw || typeof raw !== 'object') {
    return INITIAL_CMS_STATE;
  }
  const cleanRaw = stripDangerousKeys(raw);

  const mergedTopBar = {
    ...INITIAL_CMS_STATE.topBar,
    ...(cleanRaw.topBar || {}),
  };
  mergedTopBar.whatsappLink = sanitizeExternalUrl(
    mergedTopBar.whatsappLink,
    INITIAL_CMS_STATE.topBar.whatsappLink
  );
  mergedTopBar.instagramUrl = sanitizeExternalUrl(
    mergedTopBar.instagramUrl,
    INITIAL_CMS_STATE.topBar.instagramUrl
  );
  mergedTopBar.tiktokUrl = sanitizeExternalUrl(
    mergedTopBar.tiktokUrl,
    INITIAL_CMS_STATE.topBar.tiktokUrl
  );
  mergedTopBar.facebookUrl = sanitizeExternalUrl(
    mergedTopBar.facebookUrl,
    INITIAL_CMS_STATE.topBar.facebookUrl
  );
  mergedTopBar.youtubeUrl = sanitizeExternalUrl(
    mergedTopBar.youtubeUrl,
    INITIAL_CMS_STATE.topBar.youtubeUrl
  );

  const mergedHero = {
    ...INITIAL_CMS_STATE.hero,
    ...(cleanRaw.hero || {}),
  };
  mergedHero.backgroundImageUrl = sanitizeMediaUrl(
    mergedHero.backgroundImageUrl,
    INITIAL_CMS_STATE.hero.backgroundImageUrl
  );

  const mergedAbout = {
    ...INITIAL_CMS_STATE.about,
    ...(cleanRaw.about || {}),
  };
  mergedAbout.imageUrl = sanitizeMediaUrl(
    mergedAbout.imageUrl,
    INITIAL_CMS_STATE.about.imageUrl
  );

  const mergedVision = {
    ...INITIAL_CMS_STATE.visionMission,
    ...(cleanRaw.visionMission || {}),
  };
  mergedVision.visionText = sanitizeLegacyCmsCopy(
    mergedVision.visionText,
    INITIAL_CMS_STATE.visionMission.visionText
  );

  const mergedVideo = {
    ...INITIAL_CMS_STATE.videoProfile,
    ...(cleanRaw.videoProfile || {}),
    playlist: Array.isArray(cleanRaw.videoProfile?.playlist)
      ? cleanRaw.videoProfile.playlist.map((item) => ({
          ...item,
          thumbnailUrl: sanitizeMediaUrl(
            item.thumbnailUrl,
            INITIAL_CMS_STATE.videoProfile.thumbnailUrl
          ),
        }))
      : INITIAL_CMS_STATE.videoProfile.playlist,
  };
  mergedVideo.secondaryCtaText = sanitizeLegacyCmsCopy(
    mergedVideo.secondaryCtaText,
    INITIAL_CMS_STATE.videoProfile.secondaryCtaText
  );
  mergedVideo.overlaySubtitle = sanitizeLegacyCmsCopy(
    mergedVideo.overlaySubtitle,
    INITIAL_CMS_STATE.videoProfile.overlaySubtitle
  );
  mergedVideo.youtubeChannelUrl = sanitizeExternalUrl(
    mergedVideo.youtubeChannelUrl,
    INITIAL_CMS_STATE.videoProfile.youtubeChannelUrl
  );
  mergedVideo.thumbnailUrl = sanitizeMediaUrl(
    mergedVideo.thumbnailUrl,
    INITIAL_CMS_STATE.videoProfile.thumbnailUrl
  );

  const mergedSpmbConfig = {
    ...INITIAL_CMS_STATE.spmbConfig,
    ...(cleanRaw.spmbConfig || {}),
    waves: Array.isArray(cleanRaw.spmbConfig?.waves)
      ? cleanRaw.spmbConfig.waves.map((w, idx) => ({
          ...w,
          period: sanitizeLegacyCmsCopy(
            w.period,
            INITIAL_CMS_STATE.spmbConfig.waves[idx]?.period ||
              'Tahun Ajaran 2027/2028 · Informasi Resmi Panitia SPMB'
          ),
        }))
      : INITIAL_CMS_STATE.spmbConfig.waves,
  };
  mergedSpmbConfig.bankAccountInfo = sanitizeLegacyCmsCopy(
    mergedSpmbConfig.bankAccountInfo,
    INITIAL_CMS_STATE.spmbConfig.bankAccountInfo
  );

  const mergedHeadings = {
    ...INITIAL_CMS_STATE.sectionHeadings,
    ...(cleanRaw.sectionHeadings || {}),
  };
  mergedHeadings.facilitiesSubtitle = sanitizeLegacyCmsCopy(
    mergedHeadings.facilitiesSubtitle,
    INITIAL_CMS_STATE.sectionHeadings.facilitiesSubtitle
  );

  const mergedIdentity = {
    ...INITIAL_CMS_STATE.schoolIdentity,
    ...(cleanRaw.schoolIdentity || {}),
  };
  mergedIdentity.npsnReferenceUrl = sanitizeExternalUrl(
    mergedIdentity.npsnReferenceUrl,
    INITIAL_CMS_STATE.schoolIdentity.npsnReferenceUrl
  );

  const mergedContact = {
    ...INITIAL_CMS_STATE.contact,
    ...(cleanRaw.contact || {}),
  };
  const legacyEmbed = (mergedContact.mapsEmbedQuery || '').replace(/\s+/g, '');
  if (!legacyEmbed || legacyEmbed === '-6.7542,110.8429') {
    mergedContact.mapsEmbedQuery = INITIAL_CMS_STATE.contact.mapsEmbedQuery;
  }
  const legacyAddressNote = (mergedContact.addressNote || '').trim();
  if (legacyAddressNote.includes('-6.7542, 110.8429')) {
    mergedContact.addressNote = INITIAL_CMS_STATE.contact.addressNote;
  }
  if (
    !mergedContact.mapsDirectUrl ||
    mergedContact.mapsDirectUrl.trim() === 'https://www.google.com/maps?q=-6.7542,110.8429'
  ) {
    mergedContact.mapsDirectUrl = INITIAL_CMS_STATE.contact.mapsDirectUrl;
  } else {
    mergedContact.mapsDirectUrl = sanitizeExternalUrl(
      mergedContact.mapsDirectUrl,
      INITIAL_CMS_STATE.contact.mapsDirectUrl
    );
  }

  const mergedSeo = {
    ...INITIAL_CMS_STATE.seo,
    ...(cleanRaw.seo || {}),
  };
  mergedSeo.metaDescription = sanitizeLegacyCmsCopy(
    mergedSeo.metaDescription,
    INITIAL_CMS_STATE.seo.metaDescription
  );

  const statsList = Array.isArray(cleanRaw.statistics)
    ? cleanRaw.statistics.map((st, idx) => ({
        ...st,
        placeholderText: sanitizeLegacyCmsCopy(
          st.placeholderText,
          INITIAL_CMS_STATE.statistics[idx]?.placeholderText || 'Data Resmi Madrasah'
        ),
        note: sanitizeLegacyCmsCopy(
          st.note,
          INITIAL_CMS_STATE.statistics[idx]?.note || 'Data resmi MTs NU NURUSSALAM KUDUS.'
        ),
      }))
    : INITIAL_CMS_STATE.statistics;

  const programsList = Array.isArray(cleanRaw.programs)
    ? cleanRaw.programs.map((prog, idx) => ({
        ...prog,
        imageUrl: sanitizeMediaUrl(
          prog.imageUrl,
          INITIAL_CMS_STATE.programs[idx]?.imageUrl || INITIAL_MADRASAH_PHOTOS[0].url
        ),
        statusNote: sanitizeLegacyCmsCopy(
          prog.statusNote,
          INITIAL_CMS_STATE.programs[idx]?.statusNote ||
            'Kurikulum resmi MTs NU NURUSSALAM KUDUS.'
        ),
      }))
    : INITIAL_CMS_STATE.programs;

  const galleryList = Array.isArray(cleanRaw.gallery)
    ? cleanRaw.gallery.map((g) => ({
        ...g,
        url: sanitizeMediaUrl(g.url, INITIAL_MADRASAH_PHOTOS[0].url),
      }))
    : INITIAL_CMS_STATE.gallery;

  const facilitiesList = Array.isArray(cleanRaw.facilities)
    ? cleanRaw.facilities.map((f) => ({
        ...f,
        imageUrl: sanitizeMediaUrl(f.imageUrl, INITIAL_MADRASAH_PHOTOS[0].url),
      }))
    : INITIAL_CMS_STATE.facilities;

  const achievementsList = Array.isArray(cleanRaw.achievements)
    ? cleanRaw.achievements.map((a) => ({
        ...a,
        imageUrl: sanitizeMediaUrl(a.imageUrl, INITIAL_MADRASAH_PHOTOS[0].url),
      }))
    : INITIAL_CMS_STATE.achievements;

  const newsList = Array.isArray(cleanRaw.news)
    ? cleanRaw.news.map((n) => ({
        ...n,
        imageUrl: sanitizeMediaUrl(n.imageUrl, INITIAL_MADRASAH_PHOTOS[0].url),
      }))
    : INITIAL_CMS_STATE.news;

  const partnersList = Array.isArray(cleanRaw.partners)
    ? cleanRaw.partners.map((p) => ({
        ...p,
        websiteUrl: p.websiteUrl ? sanitizeExternalUrl(p.websiteUrl, '') : '',
      }))
    : INITIAL_CMS_STATE.partners;

  return {
    ...INITIAL_CMS_STATE,
    ...cleanRaw,
    topBar: mergedTopBar,
    hero: mergedHero,
    about: mergedAbout,
    visionMission: mergedVision,
    videoProfile: mergedVideo,
    spmbConfig: mergedSpmbConfig,
    schoolIdentity: mergedIdentity,
    contact: mergedContact,
    footer: {
      ...INITIAL_CMS_STATE.footer,
      ...(cleanRaw.footer || {}),
    },
    sectionHeadings: mergedHeadings,
    seo: mergedSeo,
    statistics: statsList,
    programs: programsList,
    gallery: galleryList,
    facilities: facilitiesList,
    achievements: achievementsList,
    news: newsList,
    calendarAgendas: Array.isArray(cleanRaw.calendarAgendas)
      ? cleanRaw.calendarAgendas
      : INITIAL_CMS_STATE.calendarAgendas,
    announcements: Array.isArray(cleanRaw.announcements)
      ? cleanRaw.announcements
      : INITIAL_CMS_STATE.announcements,
    partners: partnersList,
    testimonials: Array.isArray(cleanRaw.testimonials)
      ? cleanRaw.testimonials
      : INITIAL_CMS_STATE.testimonials,
  };
}

