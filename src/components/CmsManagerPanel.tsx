import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  Film,
  Globe,
  Handshake,
  LayoutDashboard,
  Newspaper,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  AchievementItem,
  AnnouncementItem,
  CalendarAgendaItem,
  FacilityItem,
  INITIAL_CMS_STATE,
  MadrasahCmsState,
  NewsItem,
  PartnerItem,
  ProgramTabItem,
  SpmbWaveConfig,
  TestimonialItem,
  VideoPlaylistItem,
} from '../data/initialCmsData';
import { parseVideoSource, safeJsonParse } from '../utils/schoolLogic';
import { ResilientImage } from '../pages/HomePage';

export type CmsSubTab =
  | 'video'
  | 'hero_stats'
  | 'profil_visi'
  | 'program_fasilitas'
  | 'berita_agenda'
  | 'mitra_prestasi'
  | 'navbar_spmb_seo';

interface CmsManagerPanelProps {
  initialTab?: CmsSubTab;
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
}

const CMS_SUB_TABS: {
  id: CmsSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'video', label: 'Video & Audiovisual', icon: Video },
  { id: 'hero_stats', label: 'Hero & Statistik', icon: LayoutDashboard },
  { id: 'profil_visi', label: 'Profil, Identitas & Visi', icon: BookOpen },
  { id: 'program_fasilitas', label: 'Program & Fasilitas', icon: Film },
  { id: 'berita_agenda', label: 'Berita, Kalender & Info', icon: Newspaper },
  { id: 'mitra_prestasi', label: 'Mitra, Prestasi & Testi', icon: Award },
  { id: 'navbar_spmb_seo', label: 'Navbar, SPMB, Kontak & SEO', icon: Globe },
];

export const CmsManagerPanel: React.FC<CmsManagerPanelProps> = ({
  initialTab,
  onSuccessToast,
  onErrorToast,
}) => {
  const { cms, updateCmsState, resetCmsToDefault, importCmsJson } = useSchool();
  const [activeTab, setActiveTab] = useState<CmsSubTab>(initialTab || 'video');
  const [draft, setDraft] = useState<MadrasahCmsState>(cms);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sync draft if initialTab changes via query parameter
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Keep draft synced when CMS resets/imports externally
  useEffect(() => {
    setDraft(cms);
  }, [cms]);

  // Selected program & facility editing index
  const [selectedProgramIdx, setSelectedProgramIdx] = useState(0);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [newPlaylistCategory, setNewPlaylistCategory] = useState('Profil & Kegiatan');
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const newPlaylistThumb =
    cms.gallery[0]?.url || '/src/assets/images/madrasah_students_teachers_1796099020762.jpg';
  const [newPlaylistDuration, setNewPlaylistDuration] = useState('');

  const saveDraftSection = async (
    nextState: MadrasahCmsState,
    sectionLabel: string
  ) => {
    await updateCmsState(() => nextState, sectionLabel);
    onSuccessToast(`Pengaturan CMS "${sectionLabel}" berhasil disimpan dan langsung aktif di website.`);
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await saveDraftSection(draft, 'Seluruh Pengaturan Website');
  };

  const handleFileToDataUrl = (
    file: File,
    onLoaded: (dataUrl: string) => void
  ) => {
    const isVideo = file.type.startsWith('video/');
    const maxBytes = isVideo ? 15 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      onErrorToast(
        isVideo
          ? 'Ukuran file video maksimal 15 MB.'
          : 'Ukuran file gambar maksimal 5 MB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cms-mts-nu-nurussalam-kudus-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onSuccessToast('Backup konfigurasi CMS (JSON) berhasil diunduh.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onErrorToast('Ukuran file JSON melebihi batas maksimal 2 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = safeJsonParse<Record<string, unknown> | null>(
          String(reader.result || '{}'),
          null
        );
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.hero) {
          onErrorToast('Format file JSON tidak valid untuk konfigurasi CMS Madrasah.');
          return;
        }
        await importCmsJson(parsed as unknown as MadrasahCmsState);
        onSuccessToast('Konfigurasi CMS dari file JSON berhasil dipulihkan.');
      } catch {
        onErrorToast('Gagal membaca file JSON. Pastikan format file valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const videoInfo = parseVideoSource(draft.videoProfile.youtubeEmbedUrl);
  const currentProgram =
    draft.programs[selectedProgramIdx] || draft.programs[0] || null;

  const renderImagePicker = (
    idPrefix: string,
    label: string,
    currentUrl: string,
    onChangeUrl: (nextUrl: string) => void
  ) => (
    <div className="space-y-2 p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200">
      <label
        htmlFor={`${idPrefix}-url`}
        className="block text-xs font-bold text-[#102B3F]"
      >
        {label}
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-5">
          <select
            aria-label={`Pilih dari Media Library untuk ${label}`}
            value={cms.gallery.some((g) => g.url === currentUrl) ? currentUrl : ''}
            onChange={(e) => {
              if (e.target.value) onChangeUrl(e.target.value);
            }}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">-- Pilih dari Media Library --</option>
            {cms.gallery.map((photo) => (
              <option key={photo.id} value={photo.url}>
                {photo.title}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-5">
          <input
            id={`${idPrefix}-url`}
            type="text"
            value={currentUrl}
            onChange={(e) => onChangeUrl(e.target.value)}
            placeholder="https://... atau path Media Library"
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-2 text-[11px] font-bold text-[#087A48] bg-white border border-[#087A48]/40 hover:bg-emerald-50 rounded-lg cursor-pointer text-center">
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Unggah</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFileToDataUrl(file, onChangeUrl);
                }
              }}
            />
          </label>
        </div>
      </div>
      {currentUrl && (
        <div className="w-40 aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
          <ResilientImage
            src={currentUrl}
            alt={label}
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Sticky Top Action & Sub-Tab Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087A48]">
              <Settings className="w-3.5 h-3.5" />
              <span>CMS Studio Terpadu (Kontrol Maksimal 100% Konten Website)</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#102B3F] mt-0.5">
              Pengelola Konten Dinamis {draft.schoolIdentity.schoolName}
            </h2>
            <p className="text-xs text-slate-600">
              Ubah video profil, playlist audiovisual, teks hero, statistik, profil, visi-misi, program, fasilitas, berita, kalender, pengumuman, mitra, prestasi, testimoni, SPMB, peta lokasi, navbar, footer, dan SEO.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] border border-slate-300 hover:bg-slate-200 rounded-lg"
            >
              <span>Lihat Website Publik</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => handleSaveAll()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Semua Perubahan</span>
            </button>
          </div>
        </div>

        {/* CMS Sub-tabs */}
        <div
          role="tablist"
          aria-label="Kategori Pengaturan CMS Website"
          className="flex flex-wrap items-center gap-2 pt-1"
        >
          {CMS_SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#087A48] text-white'
                    : 'bg-[#F5F7F5] text-[#102B3F] hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: VIDEO & AUDIOVISUAL SETTINGS */}
      {/* =================================================================== */}
      {activeTab === 'video' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Pengaturan Video Utama (Section 04 — Dokumentasi Audiovisual)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tempelkan URL YouTube biasa (`watch?v=`, `youtu.be/`, `shorts/`, `/embed/`), Vimeo, Google Drive, atau unggah file video MP4/WebM langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  saveDraftSection(draft, 'Pengaturan Video & Audiovisual')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Pengaturan Video</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form Inputs */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="cms-video-kicker"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Label Kicker Section
                    </label>
                    <input
                      id="cms-video-kicker"
                      type="text"
                      value={draft.videoProfile.kicker}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: { ...p.videoProfile, kicker: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cms-video-title"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Judul Utama Video Profil
                    </label>
                    <input
                      id="cms-video-title"
                      type="text"
                      value={draft.videoProfile.title}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: { ...p.videoProfile, title: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cms-video-desc"
                    className="block text-xs font-bold text-[#102B3F] mb-1"
                  >
                    Deskripsi Video Profil
                  </label>
                  <textarea
                    id="cms-video-desc"
                    rows={3}
                    value={draft.videoProfile.description}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        videoProfile: { ...p.videoProfile, description: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Video URL / Embed + File Upload */}
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-[#087A48]/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="cms-video-embed-url"
                      className="text-xs font-extrabold text-[#064D32]"
                    >
                      URL Video Profil (YouTube / Shorts / Vimeo / Drive / MP4)
                    </label>
                    <span className="text-[11px] font-bold text-[#087A48] bg-white px-2.5 py-0.5 rounded-full border border-[#087A48]/20">
                      Status: {videoInfo.providerLabel}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="cms-video-embed-url"
                      type="text"
                      value={draft.videoProfile.youtubeEmbedUrl}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: {
                            ...p.videoProfile,
                            youtubeEmbedUrl: e.target.value,
                          },
                        }))
                      }
                      placeholder="Contoh: https://www.youtube.com/watch?v=... atau https://youtu.be/... atau link MP4"
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#102B3F] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5 text-[#087A48]" />
                      <span>Upload File Video (MP4)</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/ogg"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 15 * 1024 * 1024) {
                            onErrorToast(
                              'Ukuran file video lokal maksimal 15 MB. Untuk video panjang, tempelkan URL YouTube atau Google Drive.'
                            );
                            return;
                          }
                          handleFileToDataUrl(file, (dataUrl) => {
                            setDraft((p) => ({
                              ...p,
                              videoProfile: {
                                ...p.videoProfile,
                                youtubeEmbedUrl: dataUrl,
                              },
                            }));
                            onSuccessToast(`Video "${file.name}" dimuat. Klik "Simpan Pengaturan Video" untuk menerbitkan.`);
                          });
                        }}
                      />
                    </label>
                  </div>
                  {draft.videoProfile.youtubeEmbedUrl && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span className="truncate">
                        Output Player: <strong>{videoInfo.playableUrl}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            videoProfile: { ...p.videoProfile, youtubeEmbedUrl: '' },
                          }))
                        }
                        className="text-red-700 font-bold hover:underline cursor-pointer shrink-0"
                      >
                        Kosongkan (Mode Poster Kanal)
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="cms-video-channel-url"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      URL Kanal YouTube Resmi
                    </label>
                    <input
                      id="cms-video-channel-url"
                      type="url"
                      value={draft.videoProfile.youtubeChannelUrl}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: {
                            ...p.videoProfile,
                            youtubeChannelUrl: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cms-video-primary-cta"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Teks Tombol Utama (Kiri)
                    </label>
                    <input
                      id="cms-video-primary-cta"
                      type="text"
                      value={draft.videoProfile.primaryCtaText}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: {
                            ...p.videoProfile,
                            primaryCtaText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cms-video-overlay-title"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Judul Overlay Poster Video
                    </label>
                    <input
                      id="cms-video-overlay-title"
                      type="text"
                      value={draft.videoProfile.overlayTitle}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: {
                            ...p.videoProfile,
                            overlayTitle: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cms-video-secondary-cta"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Teks Tombol Kedua (Kanan)
                    </label>
                    <input
                      id="cms-video-secondary-cta"
                      type="text"
                      value={draft.videoProfile.secondaryCtaText}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          videoProfile: {
                            ...p.videoProfile,
                            secondaryCtaText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cms-video-overlay-sub"
                    className="block text-xs font-bold text-[#102B3F] mb-1"
                  >
                    Subjudul Overlay Poster Video
                  </label>
                  <input
                    id="cms-video-overlay-sub"
                    type="text"
                    value={draft.videoProfile.overlaySubtitle}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        videoProfile: {
                          ...p.videoProfile,
                          overlaySubtitle: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {renderImagePicker(
                  'cms-video-thumb',
                  'Gambar Sampul / Thumbnail Poster Video',
                  draft.videoProfile.thumbnailUrl,
                  (nextUrl) =>
                    setDraft((p) => ({
                      ...p,
                      videoProfile: { ...p.videoProfile, thumbnailUrl: nextUrl },
                    }))
                )}
              </div>

              {/* Live Preview Box */}
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-extrabold text-[#102B3F]">
                  Pratinjau Langsung Player di Beranda
                </div>
                <div className="relative aspect-video rounded-2xl overflow-hidden border-2 border-[#087A48]/30 bg-[#102B3F] shadow-sm">
                  {videoInfo.kind === 'iframe_embed' ? (
                    <iframe
                      src={videoInfo.playableUrl}
                      title="Pratinjau Video Profil"
                      className="w-full h-full"
                      sandbox="allow-scripts allow-same-origin allow-presentation"
                      referrerPolicy="no-referrer-when-downgrade"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : videoInfo.kind === 'direct_video' ? (
                    <video
                      src={videoInfo.playableUrl}
                      poster={draft.videoProfile.thumbnailUrl}
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <ResilientImage
                        src={draft.videoProfile.thumbnailUrl}
                        alt={draft.videoProfile.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#102B3F]/90 via-[#102B3F]/45 to-transparent flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-12 h-12 rounded-full bg-[#C8A44D] text-[#102B3F] flex items-center justify-center font-extrabold text-sm">
                          ▶
                        </div>
                        <p className="mt-2.5 text-xs font-bold text-white">
                          {draft.videoProfile.overlayTitle}
                        </p>
                        <p className="text-[11px] text-white/80 mt-0.5">
                          {draft.videoProfile.overlaySubtitle}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <div className="font-bold text-[#102B3F]">Panduan Cepat Admin:</div>
                  <p>
                    1. Cukup salin link video YouTube biasa dari browser (misal `https://youtube.com/watch?v=...` atau `youtu.be/...`), sistem otomatis mengonversi ke mode pemutar tertanam.
                  </p>
                  <p>
                    2. Jika URL dikosongkan, halaman publik menampilkan poster gambar sampul dengan tombol putar ke kanal YouTube resmi.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Playlist / Galeri Video Tambahan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Daftar Putar Video Dokumentasi Tambahan ({draft.videoProfile.playlist.length} Video)
                </h3>
                <p className="text-xs text-slate-500">
                  Tambahkan beberapa video kegiatan madrasah, wisuda tahfidz, profil lab komputer, atau sambutan Kepala Madrasah untuk ditampilkan sebagai daftar putar di bawah video utama.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  saveDraftSection(draft, 'Daftar Putar Video Audiovisual')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Playlist Video</span>
              </button>
            </div>

            {/* Add Video Playlist Form */}
            <div className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-3">
                <label
                  htmlFor="new-pl-title"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Judul Video Tambahan *
                </label>
                <input
                  id="new-pl-title"
                  type="text"
                  value={newPlaylistTitle}
                  onChange={(e) => setNewPlaylistTitle(e.target.value)}
                  placeholder="Contoh: Wisuda Tahfidz 2026"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="lg:col-span-2">
                <label
                  htmlFor="new-pl-cat"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Kategori
                </label>
                <input
                  id="new-pl-cat"
                  type="text"
                  value={newPlaylistCategory}
                  onChange={(e) => setNewPlaylistCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="lg:col-span-4">
                <label
                  htmlFor="new-pl-url"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  URL Video (YouTube / MP4) *
                </label>
                <input
                  id="new-pl-url"
                  type="text"
                  value={newPlaylistUrl}
                  onChange={(e) => setNewPlaylistUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="lg:col-span-1">
                <label
                  htmlFor="new-pl-dur"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Durasi
                </label>
                <input
                  id="new-pl-dur"
                  type="text"
                  value={newPlaylistDuration}
                  onChange={(e) => setNewPlaylistDuration(e.target.value)}
                  placeholder="03:45"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div className="lg:col-span-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (!newPlaylistTitle.trim() || !newPlaylistUrl.trim()) {
                      onErrorToast('Judul Video dan URL Video wajib diisi.');
                      return;
                    }
                    const newItem: VideoPlaylistItem = {
                      id: `vid-${Date.now()}`,
                      title: newPlaylistTitle.trim(),
                      category: newPlaylistCategory.trim() || 'Dokumentasi',
                      url: newPlaylistUrl.trim(),
                      thumbnailUrl:
                        newPlaylistThumb || draft.videoProfile.thumbnailUrl,
                      duration: newPlaylistDuration.trim(),
                    };
                    const nextState: MadrasahCmsState = {
                      ...draft,
                      videoProfile: {
                        ...draft.videoProfile,
                        playlist: [...draft.videoProfile.playlist, newItem],
                      },
                    };
                    setDraft(nextState);
                    setNewPlaylistTitle('');
                    setNewPlaylistUrl('');
                    setNewPlaylistDuration('');
                    await saveDraftSection(nextState, `Tambah Video Playlist (${newItem.title})`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Video</span>
                </button>
              </div>
            </div>

            {draft.videoProfile.playlist.length > 0 && (
              <div className="space-y-3">
                {draft.videoProfile.playlist.map((vid, idx) => (
                  <div
                    key={vid.id}
                    className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-3">
                      <input
                        type="text"
                        aria-label={`Judul video ${idx + 1}`}
                        value={vid.title}
                        onChange={(e) => {
                          const next = [...draft.videoProfile.playlist];
                          next[idx] = { ...vid, title: e.target.value };
                          setDraft((p) => ({
                            ...p,
                            videoProfile: { ...p.videoProfile, playlist: next },
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="text"
                        aria-label={`Kategori video ${idx + 1}`}
                        value={vid.category}
                        onChange={(e) => {
                          const next = [...draft.videoProfile.playlist];
                          next[idx] = { ...vid, category: e.target.value };
                          setDraft((p) => ({
                            ...p,
                            videoProfile: { ...p.videoProfile, playlist: next },
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        aria-label={`URL video ${idx + 1}`}
                        value={vid.url}
                        onChange={(e) => {
                          const next = [...draft.videoProfile.playlist];
                          next[idx] = { ...vid, url: e.target.value };
                          setDraft((p) => ({
                            ...p,
                            videoProfile: { ...p.videoProfile, playlist: next },
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <input
                        type="text"
                        aria-label={`Durasi video ${idx + 1}`}
                        value={vid.duration || ''}
                        onChange={(e) => {
                          const next = [...draft.videoProfile.playlist];
                          next[idx] = { ...vid, duration: e.target.value };
                          setDraft((p) => ({
                            ...p,
                            videoProfile: { ...p.videoProfile, playlist: next },
                          }));
                        }}
                        placeholder="03:00"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextState: MadrasahCmsState = {
                            ...draft,
                            videoProfile: {
                              ...draft.videoProfile,
                              youtubeEmbedUrl: vid.url,
                            },
                          };
                          setDraft(nextState);
                          onSuccessToast(`Video "${vid.title}" dimuat sebagai video utama. Klik Simpan untuk menerbitkan.`);
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-bold text-[#087A48] bg-white border border-[#087A48]/30 hover:bg-emerald-50 rounded-lg cursor-pointer"
                      >
                        Jadikan Utama
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus video ${vid.title}`}
                        onClick={async () => {
                          const nextState: MadrasahCmsState = {
                            ...draft,
                            videoProfile: {
                              ...draft.videoProfile,
                              playlist: draft.videoProfile.playlist.filter(
                                (item) => item.id !== vid.id
                              ),
                            },
                          };
                          setDraft(nextState);
                          await saveDraftSection(nextState, `Hapus Video Playlist (${vid.title})`);
                        }}
                        className="p-1.5 text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: HERO & STATISTIK (ALL 5 CARDS) */}
      {/* =================================================================== */}
      {activeTab === 'hero_stats' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Pengaturan Hero Banner Utama
              </h3>
              <button
                type="button"
                onClick={() => saveDraftSection(draft, 'Hero Banner & Statistik')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Hero &amp; Statistik</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="cms-hero-badge"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Badge / Label Atas Hero
                </label>
                <input
                  id="cms-hero-badge"
                  type="text"
                  value={draft.hero.badge}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, badge: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="cms-hero-headline-full"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Headline Hero Utama
                </label>
                <input
                  id="cms-hero-headline-full"
                  type="text"
                  value={draft.hero.headline}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, headline: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="cms-hero-desc-full"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Deskripsi Hero
                </label>
                <textarea
                  id="cms-hero-desc-full"
                  rows={2}
                  value={draft.hero.description}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, description: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-hero-cta2"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Teks Tombol Utama (SPMB / Gold)
                </label>
                <input
                  id="cms-hero-cta2"
                  type="text"
                  value={draft.hero.secondaryCtaText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, secondaryCtaText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-hero-cta1"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Teks Tombol Kedua (Jelajahi)
                </label>
                <input
                  id="cms-hero-cta1"
                  type="text"
                  value={draft.hero.primaryCtaText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCtaText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                {renderImagePicker(
                  'cms-hero-bg',
                  'Foto Background Hero Madrasah',
                  draft.hero.backgroundImageUrl,
                  (nextUrl) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, backgroundImageUrl: nextUrl },
                    }))
                )}
              </div>
            </div>
          </div>

          {/* 5 Cards Statistics Editor */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Kartu Statistik Madrasah ({draft.statistics.length} Kartu)
                </h3>
                <p className="text-xs text-slate-500">
                  Isi kolom Angka Numerik untuk menampilkan angka, atau kosongkan agar menampilkan Teks Placeholder resmi.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    statistics: [
                      ...p.statistics,
                      {
                        id: `stat-${Date.now()}`,
                        label: 'Indikator Baru',
                        numericValue: null,
                        placeholderText: 'Data Resmi',
                        suffix: '',
                        note: 'Keterangan indikator statistik madrasah',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kartu Statistik</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.statistics.map((st, idx) => (
                <div
                  key={st.id}
                  className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#087A48]">
                      Kartu #{idx + 1}
                    </span>
                    {draft.statistics.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Hapus kartu statistik ${st.label}`}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            statistics: p.statistics.filter((item) => item.id !== st.id),
                          }))
                        }
                        className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Label Kartu
                      </label>
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const next = [...draft.statistics];
                          next[idx] = { ...st, label: e.target.value };
                          setDraft((p) => ({ ...p, statistics: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Angka (Kosong = Placeholder)
                      </label>
                      <input
                        type="number"
                        value={st.numericValue === null ? '' : String(st.numericValue)}
                        onChange={(e) => {
                          const next = [...draft.statistics];
                          const val = e.target.value.trim();
                          next[idx] = {
                            ...st,
                            numericValue: val === '' ? null : Number(val),
                          };
                          setDraft((p) => ({ ...p, statistics: next }));
                        }}
                        placeholder="Kosong = Placeholder"
                        className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Akhiran (Suffix)
                      </label>
                      <input
                        type="text"
                        value={st.suffix}
                        onChange={(e) => {
                          const next = [...draft.statistics];
                          next[idx] = { ...st, suffix: e.target.value };
                          setDraft((p) => ({ ...p, statistics: next }));
                        }}
                        placeholder=" Siswa / Pendidik"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Teks Placeholder (Saat angka kosong)
                      </label>
                      <input
                        type="text"
                        value={st.placeholderText}
                        onChange={(e) => {
                          const next = [...draft.statistics];
                          next[idx] = { ...st, placeholderText: e.target.value };
                          setDraft((p) => ({ ...p, statistics: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Catatan Bawah
                      </label>
                      <input
                        type="text"
                        value={st.note}
                        onChange={(e) => {
                          const next = [...draft.statistics];
                          next[idx] = { ...st, note: e.target.value };
                          setDraft((p) => ({ ...p, statistics: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: PROFIL, IDENTITAS RESMI & VISI-MISI */}
      {/* =================================================================== */}
      {activeTab === 'profil_visi' && (
        <div className="space-y-6">
          {/* Identitas Madrasah */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Identitas Resmi &amp; Legalitas Madrasah
              </h3>
              <button
                type="button"
                onClick={() =>
                  saveDraftSection(draft, 'Profil, Identitas & Visi-Misi')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Profil &amp; Visi-Misi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Nama Resmi Madrasah
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.schoolName}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: { ...p.schoolIdentity, schoolName: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  NPSN
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.npsn}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: { ...p.schoolIdentity, npsn: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Tautan Referensi NPSN Kemdikbud
                </label>
                <input
                  type="url"
                  value={draft.schoolIdentity.npsnReferenceUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: {
                        ...p.schoolIdentity,
                        npsnReferenceUrl: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Akreditasi
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.accreditation}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: {
                        ...p.schoolIdentity,
                        accreditation: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Status Sekolah
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.schoolStatus}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: {
                        ...p.schoolIdentity,
                        schoolStatus: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Bentuk Pendidikan
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.educationLevel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: {
                        ...p.schoolIdentity,
                        educationLevel: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Alamat Lengkap Resmi
                </label>
                <input
                  type="text"
                  value={draft.schoolIdentity.fullAddress}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      schoolIdentity: {
                        ...p.schoolIdentity,
                        fullAddress: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Tentang Madrasah (Section 01) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#102B3F]">
              Konten Tentang Madrasah (Section 01)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Kicker Bagian Tentang
                </label>
                <input
                  type="text"
                  value={draft.about.kicker}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      about: { ...p.about, kicker: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Judul Bagian Tentang
                </label>
                <input
                  type="text"
                  value={draft.about.title}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      about: { ...p.about, title: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Paragraf Sejarah &amp; Lokasi Madrasah
                </label>
                <textarea
                  rows={3}
                  value={draft.about.historyText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      about: { ...p.about, historyText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Paragraf Identitas &amp; Pendampingan
                </label>
                <textarea
                  rows={3}
                  value={draft.about.identityText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      about: { ...p.about, identityText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="cms-about-excellence"
                  className="block text-xs font-bold text-[#102B3F] mb-1"
                >
                  Poin Keunggulan Madrasah (1 poin per baris)
                </label>
                <textarea
                  id="cms-about-excellence"
                  rows={4}
                  value={draft.about.excellenceList.join('\n')}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        excellenceList: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                {renderImagePicker(
                  'cms-about-img',
                  'Foto Profil Gedung Madrasah',
                  draft.about.imageUrl,
                  (nextUrl) =>
                    setDraft((p) => ({
                      ...p,
                      about: { ...p.about, imageUrl: nextUrl },
                    }))
                )}
              </div>
            </div>
          </div>

          {/* Visi dan Misi (Section 02) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Visi &amp; Misi Resmi Madrasah (Section 02)
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visionMission.isPlaceholder}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      visionMission: {
                        ...p.visionMission,
                        isPlaceholder: e.target.checked,
                      },
                    }))
                  }
                />
                <span>Tandai masih status Draft / Placeholder</span>
              </label>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Judul Section Visi &amp; Misi
                </label>
                <input
                  type="text"
                  value={draft.visionMission.visionTitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      visionMission: {
                        ...p.visionMission,
                        visionTitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Rumusan Teks Visi Madrasah
                </label>
                <textarea
                  rows={3}
                  value={draft.visionMission.visionText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      visionMission: {
                        ...p.visionMission,
                        visionText: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#102B3F]">
                    Daftar Poin Misi Madrasah ({draft.visionMission.missionList.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        visionMission: {
                          ...p.visionMission,
                          missionList: [
                            ...p.visionMission.missionList,
                            'Misi baru madrasah...',
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Poin Misi</span>
                  </button>
                </div>
                {draft.visionMission.missionList.map((misi, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs font-mono-tabular font-bold text-[#087A48] w-6">
                      0{idx + 1}.
                    </span>
                    <input
                      type="text"
                      aria-label={`Poin misi ${idx + 1}`}
                      value={misi}
                      onChange={(e) => {
                        const next = [...draft.visionMission.missionList];
                        next[idx] = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          visionMission: { ...p.visionMission, missionList: next },
                        }));
                      }}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      aria-label={`Hapus poin misi ${idx + 1}`}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          visionMission: {
                            ...p.visionMission,
                            missionList: p.visionMission.missionList.filter(
                              (_, i) => i !== idx
                            ),
                          },
                        }))
                      }
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: PROGRAM UNGGULAN & FASILITAS MADRASAH */}
      {/* =================================================================== */}
      {activeTab === 'program_fasilitas' && (
        <div className="space-y-6">
          {/* Program Unggulan Editor */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Manajemen Program Unggulan ({draft.programs.length} Program)
                </h3>
                <p className="text-xs text-slate-500">
                  Tambah, ubah materi, foto, dan rincian kompetensi pada tab Program Unggulan di halaman utama.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const newProg: ProgramTabItem = {
                      id: `prog-${Date.now()}`,
                      name: 'Program Unggulan Baru',
                      description: 'Deskripsi singkat program unggulan madrasah.',
                      whatIsLearned: ['Materi Inti 1', 'Materi Inti 2'],
                      activities: ['Kegiatan pembiasaan harian'],
                      competencies: ['Kompetensi lulusan yang ditargetkan'],
                      outcomes: ['Manfaat program bagi peserta didik.'],
                      imageUrl: draft.gallery[0]?.url || '',
                      statusNote: 'Kurikulum resmi MTs NU NURUSSALAM KUDUS.',
                    };
                    const nextProgs = [...draft.programs, newProg];
                    setDraft((p) => ({ ...p, programs: nextProgs }));
                    setSelectedProgramIdx(nextProgs.length - 1);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Program</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveDraftSection(draft, 'Program Unggulan & Fasilitas')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Program &amp; Fasilitas</span>
                </button>
              </div>
            </div>

            {/* Headings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F5F7F5] border border-slate-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Kicker Section Program
                </label>
                <input
                  type="text"
                  value={draft.sectionHeadings.programsKicker}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sectionHeadings: {
                        ...p.sectionHeadings,
                        programsKicker: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Judul Section Program
                </label>
                <input
                  type="text"
                  value={draft.sectionHeadings.programsTitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sectionHeadings: {
                        ...p.sectionHeadings,
                        programsTitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Subjudul Section Program
                </label>
                <input
                  type="text"
                  value={draft.sectionHeadings.programsSubtitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sectionHeadings: {
                        ...p.sectionHeadings,
                        programsSubtitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Program Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {draft.programs.map((prog, idx) => (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSelectedProgramIdx(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    idx === selectedProgramIdx
                      ? 'bg-[#102B3F] text-white'
                      : 'bg-[#F5F7F5] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {idx + 1}. {prog.name}
                </button>
              ))}
            </div>

            {currentProgram && (
              <div className="p-5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#087A48]">
                    Mengedit Tab: {currentProgram.name}
                  </span>
                  {draft.programs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = draft.programs.filter(
                          (pr) => pr.id !== currentProgram.id
                        );
                        setDraft((p) => ({ ...p, programs: filtered }));
                        setSelectedProgramIdx(0);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Program Ini</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Nama Program
                    </label>
                    <input
                      type="text"
                      value={currentProgram.name}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          name: e.target.value,
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Catatan Status
                    </label>
                    <input
                      type="text"
                      value={currentProgram.statusNote}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          statusNote: e.target.value,
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Deskripsi Program
                    </label>
                    <textarea
                      rows={2}
                      value={currentProgram.description}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          description: e.target.value,
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Apa yang Dipelajari (1 item/baris)
                    </label>
                    <textarea
                      rows={4}
                      value={currentProgram.whatIsLearned.join('\n')}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          whatIsLearned: e.target.value.split('\n').filter((x) => x.trim()),
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Materi &amp; Aktivitas Utama (1 item/baris)
                    </label>
                    <textarea
                      rows={4}
                      value={currentProgram.activities.join('\n')}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          activities: e.target.value.split('\n').filter((x) => x.trim()),
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Kompetensi yang Dikembangkan (1 item/baris)
                    </label>
                    <textarea
                      rows={3}
                      value={currentProgram.competencies.join('\n')}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          competencies: e.target.value.split('\n').filter((x) => x.trim()),
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#102B3F] mb-1">
                      Hasil &amp; Manfaat Program (1 item/baris)
                    </label>
                    <textarea
                      rows={3}
                      value={currentProgram.outcomes.join('\n')}
                      onChange={(e) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          outcomes: e.target.value.split('\n').filter((x) => x.trim()),
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    {renderImagePicker(
                      `cms-prog-img-${currentProgram.id}`,
                      'Foto Program Unggulan',
                      currentProgram.imageUrl,
                      (nextUrl) => {
                        const next = [...draft.programs];
                        next[selectedProgramIdx] = {
                          ...currentProgram,
                          imageUrl: nextUrl,
                        };
                        setDraft((p) => ({ ...p, programs: next }));
                      }
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Fasilitas Madrasah Editor */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Manajemen Fasilitas &amp; Sarana Prasarana ({draft.facilities.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Tambah, edit rincian spesifikasi, ganti foto, atau hapus kartu fasilitas madrasah.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const newFac: FacilityItem = {
                    id: `fac-${Date.now()}`,
                    name: 'Fasilitas Baru Madrasah',
                    category: 'Sarana Penunjang',
                    description: 'Deskripsi fasilitas penunjang pembelajaran.',
                    details: ['Kapasitas memadai dan terawat'],
                    imageUrl: draft.gallery[0]?.url || '',
                    isVerifiedDoc: true,
                  };
                  setDraft((p) => ({ ...p, facilities: [...p.facilities, newFac] }));
                }}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Fasilitas Baru</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F5F7F5] border border-slate-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Judul Section Galeri (06)
                </label>
                <input
                  type="text"
                  value={draft.sectionHeadings.galleryTitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sectionHeadings: {
                        ...p.sectionHeadings,
                        galleryTitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Judul Section Fasilitas (07)
                </label>
                <input
                  type="text"
                  value={draft.sectionHeadings.facilitiesTitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sectionHeadings: {
                        ...p.sectionHeadings,
                        facilitiesTitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-4">
              {draft.facilities.map((fac, idx) => (
                <div
                  key={fac.id}
                  className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#087A48]">
                      Fasilitas #{idx + 1}: {fac.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          facilities: p.facilities.filter((f) => f.id !== fac.id),
                        }))
                      }
                      className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Nama Fasilitas
                      </label>
                      <input
                        type="text"
                        value={fac.name}
                        onChange={(e) => {
                          const next = [...draft.facilities];
                          next[idx] = { ...fac, name: e.target.value };
                          setDraft((p) => ({ ...p, facilities: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Kategori
                      </label>
                      <input
                        type="text"
                        value={fac.category}
                        onChange={(e) => {
                          const next = [...draft.facilities];
                          next[idx] = { ...fac, category: e.target.value };
                          setDraft((p) => ({ ...p, facilities: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Deskripsi
                      </label>
                      <textarea
                        rows={3}
                        value={fac.description}
                        onChange={(e) => {
                          const next = [...draft.facilities];
                          next[idx] = { ...fac, description: e.target.value };
                          setDraft((p) => ({ ...p, facilities: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Daftar Spesifikasi (1 poin/baris)
                      </label>
                      <textarea
                        rows={3}
                        value={fac.details.join('\n')}
                        onChange={(e) => {
                          const next = [...draft.facilities];
                          next[idx] = {
                            ...fac,
                            details: e.target.value.split('\n').filter((x) => x.trim()),
                          };
                          setDraft((p) => ({ ...p, facilities: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      {renderImagePicker(
                        `cms-fac-img-${fac.id}`,
                        'Foto Fasilitas',
                        fac.imageUrl,
                        (nextUrl) => {
                          const next = [...draft.facilities];
                          next[idx] = { ...fac, imageUrl: nextUrl };
                          setDraft((p) => ({ ...p, facilities: next }));
                        }
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: BERITA, KALENDER PENDIDIKAN & PENGUMUMAN */}
      {/* =================================================================== */}
      {activeTab === 'berita_agenda' && (
        <div className="space-y-6">
          {/* Berita */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-extrabold text-[#102B3F]">
                  Manajemen Berita Madrasah ({draft.news.length} Artikel)
                </h3>
                <p className="text-xs text-slate-500">
                  Edit penuh judul, ringkasan, isi lengkap artikel, gambar, status terbit, dan tandai Berita Utama.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const item: NewsItem = {
                      id: `news-${Date.now()}`,
                      title: 'Judul Berita Baru Madrasah',
                      category: 'Kegiatan Madrasah',
                      publishedAt: new Date().toISOString().slice(0, 10),
                      summary: 'Ringkasan singkat artikel berita madrasah.',
                      content: 'Isi lengkap berita atau laporan kegiatan MTs NU NURUSSALAM KUDUS.',
                      imageUrl: draft.gallery[0]?.url || '',
                      isFeatured: false,
                      status: 'published',
                    };
                    setDraft((p) => ({ ...p, news: [item, ...p.news] }));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Berita</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveDraftSection(draft, 'Berita, Kalender & Pengumuman')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Berita &amp; Agenda</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {draft.news.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-extrabold text-[#087A48]">
                        Artikel #{idx + 1}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B3F] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.isFeatured}
                          onChange={(e) => {
                            const next = draft.news.map((n, nIdx) => ({
                              ...n,
                              isFeatured:
                                nIdx === idx
                                  ? e.target.checked
                                  : e.target.checked
                                  ? false
                                  : n.isFeatured,
                            }));
                            setDraft((p) => ({ ...p, news: next }));
                          }}
                        />
                        <span>Jadikan Berita Utama</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          news: p.news.filter((n) => n.id !== item.id),
                        }))
                      }
                      className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                    >
                      Hapus Artikel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Judul Berita
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const next = [...draft.news];
                          next[idx] = { ...item, title: e.target.value };
                          setDraft((p) => ({ ...p, news: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Kategori
                        </label>
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => {
                            const next = [...draft.news];
                            next[idx] = { ...item, category: e.target.value };
                            setDraft((p) => ({ ...p, news: next }));
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Status
                        </label>
                        <select
                          value={item.status}
                          onChange={(e) => {
                            const next = [...draft.news];
                            next[idx] = {
                              ...item,
                              status: e.target.value as 'published' | 'draft',
                            };
                            setDraft((p) => ({ ...p, news: next }));
                          }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                      </div>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Ringkasan Singkat
                      </label>
                      <input
                        type="text"
                        value={item.summary}
                        onChange={(e) => {
                          const next = [...draft.news];
                          next[idx] = { ...item, summary: e.target.value };
                          setDraft((p) => ({ ...p, news: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Isi Lengkap Berita
                      </label>
                      <textarea
                        rows={3}
                        value={item.content}
                        onChange={(e) => {
                          const next = [...draft.news];
                          next[idx] = { ...item, content: e.target.value };
                          setDraft((p) => ({ ...p, news: next }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      {renderImagePicker(
                        `cms-news-img-${item.id}`,
                        'Gambar Berita',
                        item.imageUrl,
                        (nextUrl) => {
                          const next = [...draft.news];
                          next[idx] = { ...item, imageUrl: nextUrl };
                          setDraft((p) => ({ ...p, news: next }));
                        }
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Kalender & Pengumuman */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Kalender */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#087A48]" />
                  <span>Kalender Pendidikan ({draft.calendarAgendas.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const ag: CalendarAgendaItem = {
                      id: `cal-${Date.now()}`,
                      title: 'Agenda Baru Madrasah',
                      date: '2026-12-05',
                      type: 'akademik',
                      description: 'Keterangan kegiatan akademik madrasah.',
                    };
                    setDraft((p) => ({
                      ...p,
                      calendarAgendas: [...p.calendarAgendas, ag],
                    }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Agenda</span>
                </button>
              </div>
              <div className="space-y-3">
                {draft.calendarAgendas.map((ag, idx) => (
                  <div
                    key={ag.id}
                    className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        aria-label={`Judul agenda ${idx + 1}`}
                        value={ag.title}
                        onChange={(e) => {
                          const next = [...draft.calendarAgendas];
                          next[idx] = { ...ag, title: e.target.value };
                          setDraft((p) => ({ ...p, calendarAgendas: next }));
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            calendarAgendas: p.calendarAgendas.filter(
                              (a) => a.id !== ag.id
                            ),
                          }))
                        }
                        aria-label={`Hapus agenda ${ag.title}`}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={ag.date}
                        onChange={(e) => {
                          const next = [...draft.calendarAgendas];
                          next[idx] = { ...ag, date: e.target.value };
                          setDraft((p) => ({ ...p, calendarAgendas: next }));
                        }}
                        className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                      <select
                        value={ag.type}
                        onChange={(e) => {
                          const next = [...draft.calendarAgendas];
                          next[idx] = {
                            ...ag,
                            type: e.target.value as CalendarAgendaItem['type'],
                          };
                          setDraft((p) => ({ ...p, calendarAgendas: next }));
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="akademik">Akademik</option>
                        <option value="spmb">SPMB</option>
                        <option value="keislaman">Keislaman</option>
                        <option value="kegiatan">Kegiatan</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={ag.description}
                      onChange={(e) => {
                        const next = [...draft.calendarAgendas];
                        next[idx] = { ...ag, description: e.target.value };
                        setDraft((p) => ({ ...p, calendarAgendas: next }));
                      }}
                      placeholder="Deskripsi agenda..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Pengumuman */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#102B3F]">
                  Pengumuman Resmi ({draft.announcements.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const ann: AnnouncementItem = {
                      id: `ann-${Date.now()}`,
                      title: 'Pengumuman Resmi Baru',
                      category: 'Informasi Madrasah',
                      date: new Date().toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }),
                      detail: 'Rincian pengumuman resmi MTs NU NURUSSALAM KUDUS.',
                      isPriority: false,
                    };
                    setDraft((p) => ({
                      ...p,
                      announcements: [ann, ...p.announcements],
                    }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pengumuman</span>
                </button>
              </div>
              <div className="space-y-3">
                {draft.announcements.map((ann, idx) => (
                  <div
                    key={ann.id}
                    className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        aria-label={`Judul pengumuman ${idx + 1}`}
                        value={ann.title}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, title: e.target.value };
                          setDraft((p) => ({ ...p, announcements: next }));
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            announcements: p.announcements.filter(
                              (a) => a.id !== ann.id
                            ),
                          }))
                        }
                        aria-label={`Hapus pengumuman ${ann.title}`}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <input
                        type="text"
                        value={ann.category}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, category: e.target.value };
                          setDraft((p) => ({ ...p, announcements: next }));
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={ann.date}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, date: e.target.value };
                          setDraft((p) => ({ ...p, announcements: next }));
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={ann.detail}
                      onChange={(e) => {
                        const next = [...draft.announcements];
                        next[idx] = { ...ann, detail: e.target.value };
                        setDraft((p) => ({ ...p, announcements: next }));
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B3F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ann.isPriority}
                        onChange={(e) => {
                          const next = [...draft.announcements];
                          next[idx] = { ...ann, isPriority: e.target.checked };
                          setDraft((p) => ({ ...p, announcements: next }));
                        }}
                      />
                      <span>Tandai Pengumuman Prioritas Utama</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 6: MITRA, PRESTASI & TESTIMONI */}
      {/* =================================================================== */}
      {activeTab === 'mitra_prestasi' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Mitra Kerja Sama, Prestasi Siswa &amp; Testimoni Publik
              </h3>
              <p className="text-xs text-slate-500">
                Tambah, edit, tampilkan/sembunyikan, atau hapus mitra, prestasi kejuaraan, dan testimoni terverifikasi.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                saveDraftSection(draft, 'Mitra, Prestasi & Testimoni')
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Semua Bagian Ini</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Mitra */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-1.5">
                  <Handshake className="w-4 h-4 text-[#087A48]" />
                  <span>Mitra Resmi ({draft.partners.length})</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const pItem: PartnerItem = {
                      id: `part-${Date.now()}`,
                      name: 'Instansi / Mitra Baru',
                      category: 'Mitra Pendidikan',
                      description: 'Kerja sama resmi bidang pendidikan & pembinaan siswa.',
                      websiteUrl: '',
                      logoText: 'MR',
                      isVisible: true,
                      orderIndex: draft.partners.length + 1,
                    };
                    setDraft((p) => ({ ...p, partners: [...p.partners, pItem] }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
              <div className="space-y-3">
                {draft.partners.map((pt, idx) => (
                  <div
                    key={pt.id}
                    className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#087A48] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pt.isVisible}
                          onChange={(e) => {
                            const next = [...draft.partners];
                            next[idx] = { ...pt, isVisible: e.target.checked };
                            setDraft((p) => ({ ...p, partners: next }));
                          }}
                        />
                        <span>Tampilkan di Beranda</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            partners: p.partners.filter((x) => x.id !== pt.id),
                          }))
                        }
                        className="text-xs font-bold text-red-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                    <input
                      type="text"
                      value={pt.name}
                      onChange={(e) => {
                        const next = [...draft.partners];
                        next[idx] = { ...pt, name: e.target.value };
                        setDraft((p) => ({ ...p, partners: next }));
                      }}
                      placeholder="Nama Mitra"
                      className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={pt.category}
                      onChange={(e) => {
                        const next = [...draft.partners];
                        next[idx] = { ...pt, category: e.target.value };
                        setDraft((p) => ({ ...p, partners: next }));
                      }}
                      placeholder="Kategori"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={pt.description}
                      onChange={(e) => {
                        const next = [...draft.partners];
                        next[idx] = { ...pt, description: e.target.value };
                        setDraft((p) => ({ ...p, partners: next }));
                      }}
                      placeholder="Deskripsi singkat"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="url"
                      value={pt.websiteUrl}
                      onChange={(e) => {
                        const next = [...draft.partners];
                        next[idx] = { ...pt, websiteUrl: e.target.value };
                        setDraft((p) => ({ ...p, partners: next }));
                      }}
                      placeholder="URL Website Mitra (opsional)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Prestasi */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#087A48]" />
                  <span>Prestasi Siswa ({draft.achievements.length})</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const ach: AchievementItem = {
                      id: `ach-${Date.now()}`,
                      title: 'Juara I Lomba Madrasah',
                      eventName: 'Kompetisi Sains / Keislaman',
                      level: 'Kabupaten Kudus',
                      year: '2026',
                      imageUrl: draft.gallery[3]?.url || '',
                    };
                    setDraft((p) => ({
                      ...p,
                      achievements: [ach, ...p.achievements],
                    }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
              <div className="space-y-3">
                {draft.achievements.map((ach, idx) => (
                  <div
                    key={ach.id}
                    className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#087A48]">
                        Prestasi #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            achievements: p.achievements.filter(
                              (x) => x.id !== ach.id
                            ),
                          }))
                        }
                        className="text-xs font-bold text-red-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                    <input
                      type="text"
                      value={ach.title}
                      onChange={(e) => {
                        const next = [...draft.achievements];
                        next[idx] = { ...ach, title: e.target.value };
                        setDraft((p) => ({ ...p, achievements: next }));
                      }}
                      placeholder="Judul Prestasi"
                      className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={ach.eventName}
                      onChange={(e) => {
                        const next = [...draft.achievements];
                        next[idx] = { ...ach, eventName: e.target.value };
                        setDraft((p) => ({ ...p, achievements: next }));
                      }}
                      placeholder="Nama Ajang / Lomba"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={ach.level}
                        onChange={(e) => {
                          const next = [...draft.achievements];
                          next[idx] = { ...ach, level: e.target.value };
                          setDraft((p) => ({ ...p, achievements: next }));
                        }}
                        placeholder="Tingkat"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={ach.year}
                        onChange={(e) => {
                          const next = [...draft.achievements];
                          next[idx] = { ...ach, year: e.target.value };
                          setDraft((p) => ({ ...p, achievements: next }));
                        }}
                        placeholder="Tahun"
                        className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <select
                      value={ach.imageUrl}
                      onChange={(e) => {
                        const next = [...draft.achievements];
                        next[idx] = { ...ach, imageUrl: e.target.value };
                        setDraft((p) => ({ ...p, achievements: next }));
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      {draft.gallery.map((g) => (
                        <option key={g.id} value={g.url}>
                          Foto: {g.title}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Testimoni */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#102B3F]">
                  Testimoni ({draft.testimonials.length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const t: TestimonialItem = {
                      id: `testi-${Date.now()}`,
                      authorName: 'H. Ahmad Syafi’i',
                      roleLabel: 'Wali Murid Kelas VII',
                      quote:
                        'Pembinaan akhlak dan pembelajaran teknologi di MTs NU NURUSSALAM KUDUS sangat baik.',
                    };
                    setDraft((p) => ({
                      ...p,
                      testimonials: [t, ...p.testimonials],
                    }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
              <div className="space-y-3">
                {draft.testimonials.map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#087A48]">
                        Testimoni #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.filter(
                              (x) => x.id !== t.id
                            ),
                          }))
                        }
                        className="text-xs font-bold text-red-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                    <input
                      type="text"
                      value={t.authorName}
                      onChange={(e) => {
                        const next = [...draft.testimonials];
                        next[idx] = { ...t, authorName: e.target.value };
                        setDraft((p) => ({ ...p, testimonials: next }));
                      }}
                      placeholder="Nama Pemberi Testimoni"
                      className="w-full px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={t.roleLabel}
                      onChange={(e) => {
                        const next = [...draft.testimonials];
                        next[idx] = { ...t, roleLabel: e.target.value };
                        setDraft((p) => ({ ...p, testimonials: next }));
                      }}
                      placeholder="Peran (Wali Murid / Alumni / Siswa)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={3}
                      value={t.quote}
                      onChange={(e) => {
                        const next = [...draft.testimonials];
                        next[idx] = { ...t, quote: e.target.value };
                        setDraft((p) => ({ ...p, testimonials: next }));
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 7: NAVBAR, FOOTER, SPMB, KONTAK, PETA & SEO + BACKUP/RESET */}
      {/* =================================================================== */}
      {activeTab === 'navbar_spmb_seo' && (
        <div className="space-y-6">
          {/* Top Bar, Sosial Media & Footer */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Top Bar, Media Sosial, Kontak, Peta &amp; Footer Website
              </h3>
              <button
                type="button"
                onClick={() =>
                  saveDraftSection(draft, 'Navbar, SPMB, Kontak & SEO')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Pengaturan Situs</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Nomor WhatsApp Resmi Admin
                </label>
                <input
                  type="text"
                  value={draft.topBar.whatsappDisplay}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, whatsappDisplay: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Info Sekretariat Top Bar
                </label>
                <input
                  type="text"
                  value={draft.topBar.contactInfo}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, contactInfo: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Label Lokasi Top Bar
                </label>
                <input
                  type="text"
                  value={draft.topBar.locationLabel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, locationLabel: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  URL Instagram Resmi
                </label>
                <input
                  type="url"
                  value={draft.topBar.instagramUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, instagramUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  URL TikTok Resmi
                </label>
                <input
                  type="url"
                  value={draft.topBar.tiktokUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, tiktokUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  URL Facebook Resmi
                </label>
                <input
                  type="url"
                  value={draft.topBar.facebookUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, facebookUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  URL YouTube Top Bar
                </label>
                <input
                  type="url"
                  value={draft.topBar.youtubeUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      topBar: { ...p.topBar, youtubeUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Jam Operasional Madrasah
                </label>
                <input
                  type="text"
                  value={draft.contact.operationalHours}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contact: { ...p.contact, operationalHours: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Koordinat Google Maps Embed
                </label>
                <input
                  type="text"
                  value={draft.contact.mapsEmbedQuery}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contact: { ...p.contact, mapsEmbedQuery: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Tautan Langsung Google Maps
                </label>
                <input
                  type="url"
                  value={draft.contact.mapsDirectUrl || INITIAL_CMS_STATE.contact.mapsDirectUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contact: { ...p.contact, mapsDirectUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Deskripsi Profil Footer
                </label>
                <textarea
                  rows={2}
                  value={draft.footer.description}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      footer: { ...p.footer, description: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Teks Hak Cipta Footer
                </label>
                <input
                  type="text"
                  value={draft.footer.copyrightText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      footer: { ...p.footer, copyrightText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Konfigurasi SPMB & Gelombang */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Konfigurasi SPMB &amp; Gelombang Pendaftaran
              </h3>
              <button
                type="button"
                onClick={() => {
                  const wave: SpmbWaveConfig = {
                    id: `gelombang-${Date.now()}`,
                    name: `Gelombang ${draft.spmbConfig.waves.length + 1}`,
                    period: 'Diatur Panitia SPMB',
                    quota: 'Sesuai Kuota',
                    registrationFee: 'Sesuai Ketentuan',
                    status: 'Segera Dibuka',
                  };
                  setDraft((p) => ({
                    ...p,
                    spmbConfig: {
                      ...p.spmbConfig,
                      waves: [...p.spmbConfig.waves, wave],
                    },
                  }));
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Gelombang</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Tahun Ajaran SPMB
                </label>
                <input
                  type="text"
                  value={draft.spmbConfig.academicYear}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spmbConfig: { ...p.spmbConfig, academicYear: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Headline Banner SPMB
                </label>
                <input
                  type="text"
                  value={draft.spmbConfig.headline}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spmbConfig: { ...p.spmbConfig, headline: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Deskripsi Ajakan SPMB
                </label>
                <input
                  type="text"
                  value={draft.spmbConfig.description}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spmbConfig: { ...p.spmbConfig, description: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Informasi Rekening Bank Resmi Madrasah
                </label>
                <input
                  type="text"
                  value={draft.spmbConfig.bankAccountInfo}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spmbConfig: { ...p.spmbConfig, bankAccountInfo: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  WA Panitia SPMB
                </label>
                <input
                  type="text"
                  value={draft.spmbConfig.committeeWhatsapp}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      spmbConfig: {
                        ...p.spmbConfig,
                        committeeWhatsapp: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {draft.spmbConfig.waves.map((wave, idx) => (
                <div
                  key={wave.id}
                  className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#087A48]">
                      Gelombang #{idx + 1}
                    </span>
                    {draft.spmbConfig.waves.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            spmbConfig: {
                              ...p.spmbConfig,
                              waves: p.spmbConfig.waves.filter(
                                (w) => w.id !== wave.id
                              ),
                            },
                          }))
                        }
                        className="text-xs font-bold text-red-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={wave.name}
                      onChange={(e) => {
                        const next = [...draft.spmbConfig.waves];
                        next[idx] = { ...wave, name: e.target.value };
                        setDraft((p) => ({
                          ...p,
                          spmbConfig: { ...p.spmbConfig, waves: next },
                        }));
                      }}
                      className="px-2.5 py-1.5 text-xs font-bold bg-white border border-slate-300 rounded-lg"
                    />
                    <select
                      value={wave.status}
                      onChange={(e) => {
                        const next = [...draft.spmbConfig.waves];
                        next[idx] = {
                          ...wave,
                          status: e.target.value as SpmbWaveConfig['status'],
                        };
                        setDraft((p) => ({
                          ...p,
                          spmbConfig: { ...p.spmbConfig, waves: next },
                        }));
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Dibuka">Dibuka</option>
                      <option value="Segera Dibuka">Segera Dibuka</option>
                      <option value="Ditutup">Ditutup</option>
                    </select>
                    <input
                      type="text"
                      value={wave.period}
                      onChange={(e) => {
                        const next = [...draft.spmbConfig.waves];
                        next[idx] = { ...wave, period: e.target.value };
                        setDraft((p) => ({
                          ...p,
                          spmbConfig: { ...p.spmbConfig, waves: next },
                        }));
                      }}
                      placeholder="Periode"
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={wave.quota}
                      onChange={(e) => {
                        const next = [...draft.spmbConfig.waves];
                        next[idx] = { ...wave, quota: e.target.value };
                        setDraft((p) => ({
                          ...p,
                          spmbConfig: { ...p.spmbConfig, waves: next },
                        }));
                      }}
                      placeholder="Kuota"
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={wave.registrationFee}
                      onChange={(e) => {
                        const next = [...draft.spmbConfig.waves];
                        next[idx] = { ...wave, registrationFee: e.target.value };
                        setDraft((p) => ({
                          ...p,
                          spmbConfig: { ...p.spmbConfig, waves: next },
                        }));
                      }}
                      placeholder="Biaya Pendaftaran"
                      className="col-span-2 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SEO & Backup / Restore */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Pengaturan SEO &amp; Judul Tab Browser
              </h3>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Meta Title Website
                </label>
                <input
                  type="text"
                  value={draft.seo.metaTitle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      seo: { ...p.seo, metaTitle: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#102B3F] mb-1">
                  Meta Description Website
                </label>
                <textarea
                  rows={3}
                  value={draft.seo.metaDescription}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      seo: { ...p.seo, metaDescription: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-extrabold text-[#102B3F]">
                Backup, Pulihkan JSON &amp; Reset Pengaturan Awal
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unduh seluruh konfigurasi CMS madrasah sebagai file cadangan JSON, pulihkan konfigurasi dari file cadangan, atau kembalikan ke pengaturan awal resmi MTs NU NURUSSALAM KUDUS.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] border border-slate-300 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#087A48]" />
                  <span>Ekspor Backup JSON</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] border border-slate-300 hover:bg-slate-200 rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#087A48]" />
                  <span>Impor JSON</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="sr-only"
                  />
                </label>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Default CMS</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-200">
                    <span className="text-[11px] font-bold text-red-800">
                      Yakin reset ke default?
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await resetCmsToDefault();
                        setConfirmReset(false);
                        onSuccessToast('Seluruh konten CMS berhasil dikembalikan ke pengaturan default resmi.');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-white bg-red-700 rounded cursor-pointer"
                    >
                      Ya, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
