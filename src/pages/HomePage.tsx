import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  GraduationCap,
  Handshake,
  Hash,
  MapPin,
  Monitor,
  Newspaper,
  Play,
  Quote,
  Star,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { AnnouncementItem, MadrasahPhotoAsset, NewsItem } from '../data/initialCmsData';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import {
  buildWhatsappChatUrl,
  formatIslamicWaTemplate,
  parseVideoSource,
} from '../utils/schoolLogic';

gsap.registerPlugin(ScrollTrigger);

export const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#064D32] to-[#102B3F] text-white flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Building2 className="w-8 h-8 text-[#C8A44D] mb-2" />
        <span className="text-xs font-medium text-white/85">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const HomePage: React.FC = () => {
  const { cms } = useSchool();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const aboutImgRef = useRef<HTMLDivElement>(null);
  const galleryTrackRef = useRef<HTMLDivElement>(null);

  // Interactive states
  const [activeProgramIdx, setActiveProgramIdx] = useState(0);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [lightboxPhoto, setLightboxPhoto] = useState<MadrasahPhotoAsset | null>(null);
  const [selectedNewsModal, setSelectedNewsModal] = useState<NewsItem | null>(null);
  const [selectedAnnouncementModal, setSelectedAnnouncementModal] =
    useState<AnnouncementItem | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('main');
  const [copiedNewsId, setCopiedNewsId] = useState<string | null>(null);

  // Educational Calendar state (default November 2026)
  const [calendarMonth, setCalendarMonth] = useState(10); // 0-indexed: 10 = November
  const [calendarYear, setCalendarYear] = useState(2026);
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-11-30');

  const scrollToHomeSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // GSAP Parallax & ScrollReveal Setup (respecting prefers-reduced-motion & mobile)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      if (heroBgRef.current) {
        gsap.to(heroBgRef.current, {
          yPercent: 16,
          ease: 'none',
          scrollTrigger: {
            trigger: '#beranda',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (aboutImgRef.current) {
        gsap.fromTo(
          aboutImgRef.current,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: '#tentang',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              toggleActions: 'play none none none',
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const activeProgram = cms.programs[activeProgramIdx] || cms.programs[0];

  const publishedNews = useMemo(
    () => cms.news.filter((n) => n.status === 'published'),
    [cms.news]
  );
  const featuredNews = useMemo(
    () => publishedNews.find((n) => n.isFeatured) || publishedNews[0],
    [publishedNews]
  );
  const latestNewsList = useMemo(() => publishedNews.slice(0, 4), [publishedNews]);

  // Calendar helper
  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const cells: { day: number | null; dateStr: string }[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: null, dateStr: '' });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(calendarMonth + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ day: d, dateStr: `${calendarYear}-${m}-${dayStr}` });
    }
    return cells;
  }, [calendarMonth, calendarYear]);

  const agendasByDate = useMemo(() => {
    const map = new Map<string, typeof cms.calendarAgendas>();
    cms.calendarAgendas.forEach((ag) => {
      const list = map.get(ag.date) || [];
      list.push(ag);
      map.set(ag.date, list);
    });
    return map;
  }, [cms.calendarAgendas]);

  const selectedDateAgendas = agendasByDate.get(selectedDateStr) || [];

  const handleGallerySlide = (direction: 'prev' | 'next') => {
    const total = cms.gallery.length;
    if (total === 0) return;
    const nextIdx =
      direction === 'next'
        ? (activeGalleryIdx + 1) % total
        : (activeGalleryIdx - 1 + total) % total;
    setActiveGalleryIdx(nextIdx);
    if (galleryTrackRef.current) {
      const cardWidth = galleryTrackRef.current.clientWidth * 0.75;
      galleryTrackRef.current.scrollTo({
        left: nextIdx * Math.min(cardWidth, 420),
        behavior: 'smooth',
      });
    }
  };

  const statIcons = [Building2, Users, GraduationCap, Award, Handshake];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#F5F7F5] text-[#102B3F]">
      {/* SECTION 03 — HERO PARALLAX */}
      <section
        id="beranda"
        className="relative min-h-[82vh] flex items-center overflow-hidden bg-[#064D32]"
      >
        <div
          ref={heroBgRef}
          className="absolute inset-0 -top-12 -bottom-12 w-full h-[120%] pointer-events-none"
        >
          <ResilientImage
            src={cms.hero.backgroundImageUrl}
            alt="Gedung Utama MTs NU NURUSSALAM KUDUS"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#064D32]/95 via-[#102B3F]/80 to-[#064D32]/65" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 w-full">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs sm:text-sm font-medium text-[#C8A44D] tracking-wide">
              {cms.hero.badge}
            </p>

            <h1
              className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-white leading-[1.12] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {cms.hero.headline}
            </h1>

            <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
              {cms.hero.description}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/spmb"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#d6b359] rounded-lg transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <span>{cms.hero.secondaryCtaText}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={() => scrollToHomeSection('tentang')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{cms.hero.primaryCtaText}</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04 — STATISTICS COUNTER (5 Horizontal White Cards) */}
      <section
        id="statistik"
        aria-label="Statistik MTs NU NURUSSALAM KUDUS"
        className="relative z-20 -mt-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {cms.statistics.map((stat, idx) => {
            const IconComponent = statIcons[idx % statIcons.length];
            const hasNumber = stat.numericValue !== null;
            return (
              <div
                key={stat.id}
                className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-500">
                    {stat.label}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[#087A48]/10 text-[#087A48] flex items-center justify-center shrink-0">
                    <IconComponent className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div
                    className={`font-extrabold text-[#102B3F] tracking-tight ${
                      hasNumber
                        ? 'text-2xl sm:text-3xl font-mono-tabular'
                        : 'text-base sm:text-lg'
                    }`}
                  >
                    {hasNumber
                      ? `${stat.numericValue}${stat.suffix}`
                      : stat.placeholderText}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
                    {stat.note}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 05 — TENTANG MTs NU NURUSSALAM KUDUS (Editorial Asymmetric Split) */}
      <section
        id="tentang"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24 gsap-reveal"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left: Authentic Madrasah Building Photograph with light parallax */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[340px]">
            <div ref={aboutImgRef} className="w-full h-full">
              <ResilientImage
                src={cms.about.imageUrl}
                alt="Gedung MTs NU NURUSSALAM KUDUS"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-bold text-[#087A48]">
                MTs NU NURUSSALAM KUDUS · NPSN {cms.schoolIdentity.npsn} · Akreditasi {cms.schoolIdentity.accreditation}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {cms.schoolIdentity.fullAddress}
              </p>
            </div>
          </div>

          {/* Right: Editorial Profile Prose & Identitas Resmi Sekolah */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#087A48] tracking-wide">
                01. {cms.about.kicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] leading-tight">
                {cms.about.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {cms.about.historyText}
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {cms.about.identityText}
              </p>
            </div>

            {/* Identitas & Akreditasi Resmi (Akreditasi, Status Sekolah, NPSN, Bentuk Pendidikan + Alamat) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-[#087A48]/20 text-[#087A48] flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4 fill-current" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Akreditasi</span>
                    <strong className="text-sm font-extrabold text-[#102B3F]">
                      {cms.schoolIdentity.accreditation}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-[#087A48]/20 text-[#087A48] flex items-center justify-center shrink-0">
                    <BadgeCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Status Sekolah</span>
                    <strong className="text-sm font-extrabold text-[#102B3F]">
                      {cms.schoolIdentity.schoolStatus}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-[#087A48]/20 text-[#087A48] flex items-center justify-center shrink-0">
                    <Hash className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">NPSN</span>
                    <a
                      href={cms.schoolIdentity.npsnReferenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-extrabold font-mono-tabular text-[#087A48] hover:underline"
                    >
                      <span>{cms.schoolIdentity.npsn}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-[#087A48]/20 text-[#087A48] flex items-center justify-center shrink-0">
                    <Flag className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">
                      Bentuk Pendidikan
                    </span>
                    <strong className="text-sm font-extrabold text-[#102B3F]">
                      {cms.schoolIdentity.educationLevel}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600">
                <MapPin className="w-4 h-4 text-[#087A48] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#102B3F] block">Alamat Madrasah:</span>
                  <span>{cms.schoolIdentity.fullAddress}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <h3 className="text-xs font-bold text-[#102B3F]">
                Keunggulan Pendidikan Madrasah:
              </h3>
              <ul className="space-y-2">
                {cms.about.excellenceList.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#087A48] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToHomeSection('program-unggulan')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors cursor-pointer"
              >
                <span>Lihat Program Unggulan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/portal?module=cms&cmsTab=profil_visi"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#102B3F] border border-slate-300 hover:bg-white rounded-lg transition-colors"
              >
                <span>Kelola Profil di CMS</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 06 — VISI DAN MISI */}
      <section
        id="visi-misi"
        className="bg-white border-y border-slate-200/80 py-20 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                02. Arah &amp; Landasan Pendidikan
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
                {cms.visionMission.visionTitle}
              </h2>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=profil_visi"
              className="text-xs font-semibold text-[#087A48] hover:underline whitespace-nowrap"
            >
              Ubah Visi &amp; Misi di Dashboard CMS →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Card Visi */}
            <div className="lg:col-span-5 bg-[#064D32] text-white rounded-2xl p-8 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#C8A44D]">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-extrabold text-white">Visi Madrasah</h3>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                  {cms.visionMission.visionText}
                </p>
              </div>
              <p className="mt-6 pt-4 border-t border-white/15 text-xs text-[#C8A44D]">
                Dapat disesuaikan dengan dokumen resmi madrasah melalui CMS Admin.
              </p>
            </div>

            {/* Daftar Misi */}
            <div className="lg:col-span-7 bg-[#F5F7F5] border border-slate-200 rounded-2xl p-8 space-y-5">
              <h3 className="text-lg font-extrabold text-[#102B3F]">
                Misi Penyelenggaraan Pendidikan
              </h3>
              <div className="space-y-4">
                {cms.visionMission.missionList.map((misi, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-4 pb-4 border-b border-slate-200/70 last:border-b-0 last:pb-0"
                  >
                    <span className="font-mono-tabular text-sm font-bold text-[#087A48] shrink-0 mt-0.5">
                      0{idx + 1}.
                    </span>
                    <p className="text-sm text-slate-700 leading-relaxed">{misi}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 07 — KERJA SAMA DAN MITRA */}
      <section
        id="mitra"
        className="bg-white border-b border-slate-200/80 py-16 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.partnersKicker}
              </p>
              <h2 className="text-2xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.partnersTitle}
              </h2>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=mitra_prestasi"
              className="text-xs font-semibold text-[#087A48] hover:underline"
            >
              Kelola Mitra Resmi di CMS →
            </Link>
          </div>

          {cms.partners.filter((p) => p.isVisible).length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {cms.partners
                .filter((p) => p.isVisible)
                .sort((a, b) => a.orderIndex - b.orderIndex)
                .map((partner) => (
                  <a
                    key={partner.id}
                    href={partner.websiteUrl || '#mitra'}
                    target={partner.websiteUrl ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="p-5 rounded-xl border border-slate-200 bg-[#F5F7F5] hover:bg-white transition-colors flex flex-col justify-between"
                  >
                    <div className="text-sm font-bold text-[#102B3F]">
                      {partner.name}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{partner.description}</p>
                    <span className="mt-3 text-[11px] text-[#087A48] font-medium">
                      {partner.category}
                    </span>
                  </a>
                ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-[#F5F7F5] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#102B3F]">
                  Ruang Showcase Mitra &amp; Kerja Sama Resmi {cms.schoolIdentity.schoolName}
                </p>
                <p className="text-xs text-slate-600">
                  Data mitra ditampilkan hanya setelah dikonfirmasi dan diunggah oleh Admin Madrasah melalui modul CMS (nama mitra, logo, kategori, dan tautan resmi).
                </p>
              </div>
              <Link
                to="/portal?module=cms&cmsTab=mitra_prestasi"
                className="px-4 py-2 text-xs font-semibold text-[#087A48] border border-[#087A48]/30 rounded-lg hover:bg-[#087A48] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Tambah Mitra di CMS
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 08 — VIDEO PROFIL MADRASAH */}
      {(() => {
        const playlist = cms.videoProfile.playlist || [];
        const activePlaylistVideo = playlist.find((v) => v.id === selectedPlaylistId) || null;
        const activeRawUrl = activePlaylistVideo
          ? activePlaylistVideo.url
          : cms.videoProfile.youtubeEmbedUrl;
        const activeThumb =
          activePlaylistVideo?.thumbnailUrl || cms.videoProfile.thumbnailUrl;
        const activeTitle = activePlaylistVideo?.title || cms.videoProfile.title;
        const videoSource = parseVideoSource(activeRawUrl);

        return (
          <section
            id="video-profil"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 gsap-reveal"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-bold text-[#087A48]">
                  {cms.videoProfile.kicker}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F]">
                  {cms.videoProfile.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {cms.videoProfile.description}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={cms.videoProfile.youtubeChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors"
                  >
                    <span>{cms.videoProfile.primaryCtaText}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <Link
                    to="/portal?module=cms&cmsTab=video"
                    className="px-4 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-white transition-colors"
                  >
                    {cms.videoProfile.secondaryCtaText}
                  </Link>
                </div>

                {playlist.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <div className="text-xs font-bold text-[#102B3F]">
                      Daftar Putar Video Madrasah ({playlist.length + 1})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPlaylistId('main')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                          selectedPlaylistId === 'main'
                            ? 'bg-[#087A48] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Video Profil Utama
                      </button>
                      {playlist.map((vid) => (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => setSelectedPlaylistId(vid.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            selectedPlaylistId === vid.id
                              ? 'bg-[#087A48] text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {vid.title}
                          {vid.duration ? ` (${vid.duration})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="relative aspect-video rounded-2xl overflow-hidden border-2 border-[#087A48]/30 shadow-md bg-[#102B3F]">
                  {videoSource.kind === 'iframe_embed' ? (
                    <iframe
                      src={videoSource.playableUrl}
                      title={activeTitle}
                      className="w-full h-full"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : videoSource.kind === 'direct_video' ? (
                    <video
                      src={videoSource.playableUrl}
                      poster={activeThumb}
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <ResilientImage
                        src={activeThumb}
                        alt={`Thumbnail ${activeTitle}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#102B3F]/90 via-[#102B3F]/45 to-transparent flex flex-col items-center justify-center p-6 text-center">
                        <button
                          type="button"
                          onClick={() => setShowVideoModal(true)}
                          aria-label={`Putar atau buka ${activeTitle}`}
                          className="w-16 h-16 rounded-full bg-[#C8A44D] hover:bg-[#d8b55d] text-[#102B3F] flex items-center justify-center shadow-lg transition-transform duration-200 hover:scale-105 cursor-pointer"
                        >
                          <Play className="w-7 h-7 fill-current ml-0.5" />
                        </button>
                        <p className="mt-4 text-sm font-bold text-white">
                          {activePlaylistVideo
                            ? activePlaylistVideo.title
                            : cms.videoProfile.overlayTitle}
                        </p>
                        <p className="text-xs text-white/80 mt-1">
                          {activePlaylistVideo?.description ||
                            cms.videoProfile.overlaySubtitle}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* SECTION 09 — PROGRAM UNGGULAN MADRASAH (Interactive Horizontal Tabs) */}
      <section
        id="program-unggulan"
        className="bg-white border-y border-slate-200 py-20 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-8">
            <p className="text-xs font-bold text-[#087A48]">
              {cms.sectionHeadings.programsKicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
              {cms.sectionHeadings.programsTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              {cms.sectionHeadings.programsSubtitle}
            </p>
          </div>

          {/* Horizontal Interactive Tabs */}
          <div
            role="tablist"
            aria-label="Kategori Program Unggulan"
            className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-slate-200"
          >
            {cms.programs.map((prog, index) => {
              const isActive = index === activeProgramIdx;
              return (
                <button
                  key={prog.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveProgramIdx(index)}
                  className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#087A48] text-white shadow-xs'
                      : 'bg-[#F5F7F5] text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {prog.name}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content Panel */}
          {activeProgram && (
            <div className="bg-[#F5F7F5] border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
              {/* Top: Program Name & Description */}
              <div className="pb-6 mb-8 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#102B3F]">
                    {activeProgram.name}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {activeProgram.description}
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {activeProgram.statusNote}
                </span>
              </div>

              {/* Content Split: Left (Learning/Activities/Competencies) & Right (Outcomes + Photo) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-[#087A48] mb-2.5">
                      Apa yang Dipelajari?
                    </h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeProgram.whatIsLearned.map((item, i) => (
                        <li
                          key={i}
                          className="bg-white border border-slate-200/80 rounded-lg px-3.5 py-2.5 text-xs font-semibold text-[#102B3F] flex items-center gap-2"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#087A48] shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                    <div>
                      <h4 className="text-xs font-bold text-[#087A48] mb-2">
                        Materi &amp; Aktivitas Utama
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                        {activeProgram.activities.map((act, i) => (
                          <li key={i} className="leading-relaxed">
                            · {act}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-[#087A48] mb-2">
                        Kompetensi yang Dikembangkan
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                        {activeProgram.competencies.map((comp, i) => (
                          <li key={i} className="leading-relaxed">
                            · {comp}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 bg-white group">
                    <ResilientImage
                      src={activeProgram.imageUrl}
                      alt={activeProgram.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxPhoto({
                          id: activeProgram.id,
                          title: activeProgram.name,
                          category: 'Program Unggulan',
                          caption: activeProgram.description,
                          url: activeProgram.imageUrl,
                          dateAdded: '2026-11-30',
                        })
                      }
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102B3F]/85 text-white text-xs font-semibold hover:bg-[#087A48] transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Perbesar Foto Program</span>
                    </button>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <h4 className="text-xs font-bold text-[#102B3F] mb-1.5">
                      Hasil &amp; Manfaat Program
                    </h4>
                    {activeProgram.outcomes.map((out, i) => (
                      <p key={i} className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {out}
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom: CTA & Program Navigation Buttons */}
              <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/spmb"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors"
                  >
                    <span>Daftar Siswa Baru 2027/2028</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveProgramIdx(
                        (prev) => (prev - 1 + cms.programs.length) % cms.programs.length
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-[#102B3F] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    ← Program Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveProgramIdx((prev) => (prev + 1) % cms.programs.length)
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-[#102B3F] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Program Berikutnya →
                  </button>
                </div>
                <Link
                  to="/portal?module=cms&cmsTab=program_fasilitas"
                  className="text-xs font-semibold text-[#102B3F] hover:text-[#087A48]"
                >
                  Kelola Rincian Program di CMS →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 10 — GALERI KEGIATAN HORIZONTAL (Thin Green Border Container + Lightbox) */}
      <section
        id="galeri"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 gsap-reveal"
      >
        <div className="border border-[#087A48]/40 bg-white rounded-2xl p-6 sm:p-8 lg:p-10 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.galleryKicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.galleryTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGallerySlide('prev')}
                aria-label="Foto Sebelumnya"
                className="p-2.5 rounded-lg border border-slate-200 hover:bg-[#F5F7F5] text-[#102B3F] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleGallerySlide('next')}
                aria-label="Foto Berikutnya"
                className="p-2.5 rounded-lg border border-slate-200 hover:bg-[#F5F7F5] text-[#102B3F] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Horizontal Cards Track */}
          <div
            ref={galleryTrackRef}
            className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4"
          >
            {cms.gallery.map((photo, index) => (
              <div
                key={photo.id}
                className="min-w-[280px] sm:min-w-[360px] lg:min-w-[400px] snap-start bg-[#F5F7F5] border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative aspect-video overflow-hidden bg-slate-200">
                  <ResilientImage
                    src={photo.url}
                    alt={photo.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGalleryIdx(index);
                      setLightboxPhoto(photo);
                    }}
                    aria-label={`Perbesar foto ${photo.title}`}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102B3F]/85 text-white text-xs font-semibold hover:bg-[#087A48] transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Perbesar</span>
                  </button>
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-xs text-slate-500">
                    <span>{photo.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-tabular">{photo.dateAdded}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#102B3F]">
                    {photo.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {photo.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Dots */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {cms.gallery.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveGalleryIdx(idx);
                    if (galleryTrackRef.current) {
                      galleryTrackRef.current.scrollTo({
                        left: idx * 380,
                        behavior: 'smooth',
                      });
                    }
                  }}
                  aria-label={`Pilih slide galeri ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeGalleryIdx
                      ? 'w-6 bg-[#087A48]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
            <Link
              to="/portal?module=media"
              className="text-xs font-semibold text-[#087A48] hover:underline"
            >
              Unggah Foto Baru di Media Library →
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 11 — FASILITAS MADRASAH */}
      <section
        id="fasilitas"
        className="bg-white border-y border-slate-200 py-20 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.facilitiesKicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.facilitiesTitle}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {cms.sectionHeadings.facilitiesSubtitle}
              </p>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=program_fasilitas"
              className="text-xs font-semibold text-[#087A48] hover:underline whitespace-nowrap"
            >
              Tambah Fasilitas di CMS →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {cms.facilities.map((fac) => (
              <div
                key={fac.id}
                className="bg-[#F5F7F5] border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-slate-200 overflow-hidden group">
                  <ResilientImage
                    src={fac.imageUrl}
                    alt={fac.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        id: fac.id,
                        title: fac.name,
                        category: fac.category,
                        caption: fac.description,
                        url: fac.imageUrl,
                        dateAdded: '2026-11-30',
                      })
                    }
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102B3F]/85 text-white text-xs font-semibold hover:bg-[#087A48] transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Perbesar Foto Fasilitas</span>
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <p className="text-xs text-[#087A48] font-semibold">
                      {fac.category}
                    </p>
                    <h3 className="text-xl font-extrabold text-[#102B3F] mt-1">
                      {fac.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {fac.description}
                    </p>
                  </div>
                  <ul className="space-y-1.5 pt-3 border-t border-slate-200/80 text-xs text-slate-700">
                    {fac.details.map((dt, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Monitor className="w-3.5 h-3.5 text-[#087A48] shrink-0" />
                        <span>{dt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 12 — PRESTASI SISWA */}
      <section
        id="prestasi"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 gsap-reveal"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-[#087A48]">
              {cms.sectionHeadings.achievementsKicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
              {cms.sectionHeadings.achievementsTitle}
            </h2>
          </div>
          <Link
            to="/portal?module=cms&cmsTab=mitra_prestasi"
            className="text-xs font-semibold text-[#087A48] hover:underline"
          >
            Input Data Prestasi Resmi di CMS →
          </Link>
        </div>

        {cms.achievements.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cms.achievements.map((ach) => (
              <div
                key={ach.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                <div className="aspect-video bg-slate-100">
                  <ResilientImage
                    src={ach.imageUrl}
                    alt={ach.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500">
                    <span>{ach.level}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-tabular">{ach.year}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#102B3F]">
                    {ach.title}
                  </h3>
                  <p className="text-xs text-slate-600">{ach.eventName}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-[#087A48] text-xs font-bold">
                <Award className="w-4 h-4" />
                <span>Arsip Prestasi Resmi Terhubung Cloud Firestore</span>
              </div>
              <h3 className="text-base font-bold text-[#102B3F]">
                Belum Ada Data Prestasi Siswa yang Dipublikasikan
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Sesuai kebijakan keabsahan data madrasah, halaman ini tidak menampilkan data prestasi fiktif. Admin Madrasah dapat menambahkan dokumentasi kejuaraan beserta tingkat lomba dan tahun melalui Dashboard CMS.
              </p>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=mitra_prestasi"
              className="px-4 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Tambah Prestasi di CMS
            </Link>
          </div>
        )}
      </section>

      {/* SECTION 13 — BERITA DAN KALENDER PENDIDIKAN (3-Column Desktop Layout) */}
      <section
        id="berita-kalender"
        className="bg-white border-y border-slate-200 py-20 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.newsKicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.newsTitle}
              </h2>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=berita_agenda"
              className="text-xs font-semibold text-[#087A48] hover:underline"
            >
              Kelola Berita &amp; Agenda di CMS →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Column 1 (Left): Berita Unggulan */}
            <div className="lg:col-span-5">
              {featuredNews ? (
                <div className="bg-[#F5F7F5] border border-slate-200 rounded-2xl overflow-hidden h-full flex flex-col justify-between">
                  <div>
                    <div className="aspect-video bg-slate-200 overflow-hidden">
                      <ResilientImage
                        src={featuredNews.imageUrl}
                        alt={featuredNews.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6 space-y-3">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-[#087A48]">
                          Berita Utama
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{featuredNews.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">
                          {featuredNews.publishedAt}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#102B3F] leading-snug">
                        {featuredNews.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {featuredNews.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <button
                      type="button"
                      onClick={() => setSelectedNewsModal(featuredNews)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#087A48] hover:text-[#064D32] cursor-pointer"
                    >
                      <span>Baca Selengkapnya</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Column 2 (Center): Daftar Berita Terbaru */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#087A48]" />
                  <span>Berita Terbaru</span>
                </h3>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  {latestNewsList.length} Artikel
                </span>
              </div>

              <div className="space-y-3">
                {latestNewsList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedNewsModal(item)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200/80 hover:bg-[#F5F7F5] transition-colors flex gap-3.5 items-start cursor-pointer"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] text-slate-500">
                        <span>{item.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">{item.publishedAt}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[#102B3F] line-clamp-2 leading-snug">
                        {item.title}
                      </h4>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Column 3 (Right): Kalender Pendidikan Interaktif */}
            <div className="lg:col-span-3">
              <div className="bg-[#F5F7F5] border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-[#087A48]" />
                    <h3 className="text-sm font-extrabold text-[#102B3F]">
                      {monthNames[calendarMonth]} {calendarYear}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (calendarMonth === 0) {
                          setCalendarMonth(11);
                          setCalendarYear((y) => y - 1);
                        } else {
                          setCalendarMonth((m) => m - 1);
                        }
                      }}
                      aria-label="Bulan Sebelumnya"
                      className="p-1.5 rounded-md hover:bg-slate-200/70 text-slate-700 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (calendarMonth === 11) {
                          setCalendarMonth(0);
                          setCalendarYear((y) => y + 1);
                        } else {
                          setCalendarMonth((m) => m + 1);
                        }
                      }}
                      aria-label="Bulan Berikutnya"
                      className="p-1.5 rounded-md hover:bg-slate-200/70 text-slate-700 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Day headers */}
                <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-500">
                  <span>Min</span>
                  <span>Sen</span>
                  <span>Sel</span>
                  <span>Rab</span>
                  <span>Kam</span>
                  <span>Jum</span>
                  <span>Sab</span>
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {calendarDays.map((cell, i) => {
                    if (!cell.day) {
                      return <div key={`empty-${i}`} className="h-8" />;
                    }
                    const hasAgenda = agendasByDate.has(cell.dateStr);
                    const isSelected = selectedDateStr === cell.dateStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => setSelectedDateStr(cell.dateStr)}
                        aria-label={`Tanggal ${cell.day} ${monthNames[calendarMonth]} ${calendarYear}`}
                        className={`h-8 rounded-lg text-xs font-mono-tabular font-semibold flex flex-col items-center justify-center relative transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#087A48] text-white'
                            : hasAgenda
                            ? 'bg-[#C8A44D]/25 text-[#102B3F] font-bold hover:bg-[#C8A44D]/40'
                            : 'hover:bg-slate-200/60 text-slate-700'
                        }`}
                      >
                        <span>{cell.day}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Agenda Detail Box */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-slate-500 font-mono-tabular">
                      Agenda Tanggal: {selectedDateStr}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarYear(2026);
                        setCalendarMonth(10);
                        setSelectedDateStr('2026-11-30');
                      }}
                      className="text-[11px] font-bold text-[#087A48] hover:underline cursor-pointer"
                    >
                      Lihat Agenda Utama
                    </button>
                  </div>
                  {selectedDateAgendas.length > 0 ? (
                    selectedDateAgendas.map((ag) => (
                      <div
                        key={ag.id}
                        className="bg-white border border-slate-200 rounded-lg p-3 space-y-1"
                      >
                        <div className="text-[11px] font-bold text-[#087A48] uppercase">
                          {ag.type}
                        </div>
                        <div className="text-xs font-bold text-[#102B3F]">
                          {ag.title}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug">
                          {ag.description}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Tidak ada agenda tercatat pada tanggal ini. Jadwal resmi diatur Admin melalui CMS.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 14 — PENGUMUMAN */}
      <section
        id="pengumuman"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 gsap-reveal"
      >
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.announcementsKicker}
              </p>
              <h2 className="text-2xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.announcementsTitle}
              </h2>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=berita_agenda"
              className="text-xs font-semibold text-[#087A48] hover:underline"
            >
              Kelola Pengumuman di CMS →
            </Link>
          </div>

          <div className="space-y-4">
            {cms.announcements.map((ann) => (
              <div
                key={ann.id}
                className="p-5 rounded-xl bg-[#F5F7F5] border border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="text-xs text-slate-500">
                    <span className="font-bold text-[#087A48]">
                      {ann.isPriority ? 'Prioritas Utama' : 'Pengumuman'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{ann.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-tabular">{ann.date}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#102B3F]">
                    {ann.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {ann.detail}
                  </p>
                </div>
                <div className="shrink-0 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAnnouncementModal(ann)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Detail Pengumuman</span>
                  </button>
                  <Link
                    to="/spmb"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors"
                  >
                    <span>Buka Portal SPMB</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 15 — CTA SPMB 2027/2028 */}
      <section
        id="cta-spmb"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 gsap-reveal"
      >
        <div className="relative rounded-2xl overflow-hidden bg-[#064D32] text-white p-8 sm:p-12 border border-[#C8A44D]/30">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold text-[#C8A44D] tracking-wide">
                PENERIMAAN PESERTA DIDIK BARU · TAHUN AJARAN {cms.spmbConfig.academicYear}
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                {cms.spmbConfig.headline}
              </h2>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                {cms.spmbConfig.description} Pendaftaran daring dilengkapi nomor registrasi unik, unggah dokumen persyaratan, cetak bukti PDF, dan pelacakan status seleksi.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/spmb"
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#d8b55d] rounded-lg transition-colors"
                >
                  <span>Daftar Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={buildWhatsappChatUrl(
                    cms.topBar.whatsappDisplay,
                    formatIslamicWaTemplate('spmb_info', {
                      recipientName: 'Panitia SPMB / Admin MTs NU NURUSSALAM KUDUS',
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                  <span>WhatsApp Admin ({cms.spmbConfig.committeeWhatsapp})</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              {cms.spmbConfig.waves.map((wave) => (
                <div
                  key={wave.id}
                  className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{wave.name}</span>
                    <span className="text-[#C8A44D] font-semibold">
                      Status: {wave.status}
                    </span>
                  </div>
                  <div className="text-xs text-white/80">
                    Jadwal: {wave.period} · Kuota: {wave.quota}
                  </div>
                  <div className="text-[11px] text-white/70">
                    Biaya Pendaftaran: {wave.registrationFee}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 16 — TESTIMONI */}
      <section
        id="testimoni"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 gsap-reveal"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-[#087A48]">
              {cms.sectionHeadings.testimonialsKicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
              {cms.sectionHeadings.testimonialsTitle}
            </h2>
          </div>
          <Link
            to="/portal?module=cms&cmsTab=mitra_prestasi"
            className="text-xs font-semibold text-[#087A48] hover:underline"
          >
            Input Testimoni Terverifikasi di CMS →
          </Link>
        </div>

        {cms.testimonials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cms.testimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col justify-between"
              >
                <Quote className="w-6 h-6 text-[#087A48]/40" />
                <p className="text-sm text-slate-700 leading-relaxed">
                  “{t.quote}”
                </p>
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-bold text-[#102B3F]">
                    {t.authorName}
                  </div>
                  <div className="text-[11px] text-slate-500">{t.roleLabel}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#102B3F]">
                Belum Ada Testimoni yang Dipublikasikan
              </p>
              <p className="text-xs text-slate-600">
                Untuk menjaga keaslian informasi publik, testimoni hanya ditampilkan apabila telah diinput dan diverifikasi oleh Admin Madrasah melalui CMS.
              </p>
            </div>
            <Link
              to="/portal?module=cms&cmsTab=mitra_prestasi"
              className="px-4 py-2 text-xs font-semibold text-[#087A48] border border-[#087A48]/30 rounded-lg hover:bg-[#087A48] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Tambah Testimoni di CMS
            </Link>
          </div>
        )}
      </section>

      {/* SECTION 17 — KONTAK DAN LOKASI */}
      <section
        id="kontak"
        className="bg-white border-t border-slate-200 py-20 gsap-reveal"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                {cms.sectionHeadings.contactKicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] mt-1">
                {cms.sectionHeadings.contactTitle}
              </h2>
            </div>
            <a
              href={cms.contact.mapsDirectUrl || `https://www.google.com/maps?q=${encodeURIComponent(cms.contact.mapsEmbedQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Buka Peta Lokasi di Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 bg-[#F5F7F5] border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-bold text-[#087A48]">
                    Alamat Resmi &amp; Identitas Madrasah
                  </h3>
                  <p className="text-sm sm:text-base font-bold text-[#102B3F] mt-1 leading-snug">
                    {cms.schoolIdentity.fullAddress}
                  </p>
                  <p className="text-xs font-mono-tabular text-slate-600 mt-1.5">
                    NPSN: {cms.schoolIdentity.npsn} · Akreditasi: {cms.schoolIdentity.accreditation} · Status: {cms.schoolIdentity.schoolStatus} · Bentuk: {cms.schoolIdentity.educationLevel}
                  </p>
                  <a
                    href={cms.contact.mapsDirectUrl || `https://www.google.com/maps?q=${encodeURIComponent(cms.contact.mapsEmbedQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087A48] hover:underline mt-2"
                  >
                    <span>{cms.contact.mapsDirectUrl || `https://www.google.com/maps?q=${cms.contact.mapsEmbedQuery}`}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#087A48]">
                    WhatsApp Admin Resmi Madrasah &amp; Panitia SPMB
                  </h3>
                  <a
                    href={buildWhatsappChatUrl(
                      cms.topBar.whatsappDisplay,
                      formatIslamicWaTemplate('contact_admin', {
                        recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
                        senderName: 'Calon Wali / Tamu Madrasah',
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-lg font-extrabold text-[#102B3F] hover:text-[#087A48] font-mono-tabular mt-1"
                  >
                    <WhatsAppIcon className="w-5 h-5 text-[#16A34A]" />
                    <span>{cms.topBar.whatsappDisplay}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#087A48]">
                    Kanal Media Sosial Resmi
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 mt-2 text-xs font-semibold">
                    <a
                      href={cms.topBar.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#087A48] text-[#102B3F] flex items-center justify-between"
                    >
                      <span>Instagram</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                    <a
                      href={cms.topBar.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#087A48] text-[#102B3F] flex items-center justify-between"
                    >
                      <span>TikTok</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                    <a
                      href={cms.topBar.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#087A48] text-[#102B3F] flex items-center justify-between"
                    >
                      <span>Facebook</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                    <a
                      href={cms.topBar.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#087A48] text-[#102B3F] flex items-center justify-between"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {cms.contact.operationalHours}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[340px]">
              <iframe
                title={`Peta Lokasi ${cms.schoolIdentity.schoolName} (${cms.contact.mapsEmbedQuery})`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(cms.contact.mapsEmbedQuery)}&output=embed`}
                className="w-full h-full min-h-[340px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* LIGHTBOX MODAL FOR GALLERY */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
        >
          <div className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div>
                <h3 id="lightbox-title" className="text-sm font-bold text-[#102B3F]">
                  {lightboxPhoto.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {lightboxPhoto.category} · {lightboxPhoto.dateAdded}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {cms.gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx =
                          (activeGalleryIdx - 1 + cms.gallery.length) %
                          cms.gallery.length;
                        setActiveGalleryIdx(prevIdx);
                        setLightboxPhoto(cms.gallery[prevIdx]);
                      }}
                      className="px-2.5 py-1 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      ← Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (activeGalleryIdx + 1) % cms.gallery.length;
                        setActiveGalleryIdx(nextIdx);
                        setLightboxPhoto(cms.gallery[nextIdx]);
                      }}
                      className="px-2.5 py-1 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Berikutnya →
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="Tutup tampilan foto"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-black max-h-[70vh] flex items-center justify-center overflow-hidden">
              <ResilientImage
                src={lightboxPhoto.url}
                alt={lightboxPhoto.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="p-4 bg-[#F5F7F5] flex items-center justify-between gap-4 text-xs text-slate-700">
              <span>{lightboxPhoto.caption}</span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="px-3 py-1.5 font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0"
              >
                Tutup Foto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEWS READER MODAL */}
      {selectedNewsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-modal-title"
        >
          <div className="max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <span className="text-xs font-bold text-[#087A48]">
                {selectedNewsModal.category} · {selectedNewsModal.publishedAt}
              </span>
              <button
                type="button"
                onClick={() => setSelectedNewsModal(null)}
                aria-label="Tutup berita"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-4">
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-100">
                <ResilientImage
                  src={selectedNewsModal.imageUrl}
                  alt={selectedNewsModal.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <h3
                id="news-modal-title"
                className="text-xl font-extrabold text-[#102B3F]"
              >
                {selectedNewsModal.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedNewsModal.content}
              </p>
            </div>
            <div className="px-6 py-4 bg-[#F5F7F5] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                  setCopiedNewsId(selectedNewsModal.id);
                  setTimeout(() => setCopiedNewsId(null), 2500);
                }}
                className="px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {copiedNewsId === selectedNewsModal.id
                  ? '✓ Tautan Berita Tersalin'
                  : 'Salin Tautan Berita'}
              </button>
              <div className="flex items-center gap-2">
                <Link
                  to="/spmb"
                  onClick={() => setSelectedNewsModal(null)}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg"
                >
                  Daftar SPMB 2027/2028
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedNewsModal(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENT DETAIL MODAL */}
      {selectedAnnouncementModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-modal-title"
        >
          <div className="max-w-xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#064D32] text-white">
              <span className="text-xs font-bold text-[#C8A44D]">
                PENGUMUMAN RESMI · {selectedAnnouncementModal.category.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setSelectedAnnouncementModal(null)}
                aria-label="Tutup pengumuman"
                className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-xs text-slate-500 font-mono-tabular">
                Tanggal Terbit: {selectedAnnouncementModal.date}
              </div>
              <h3
                id="announcement-modal-title"
                className="text-lg font-extrabold text-[#102B3F]"
              >
                {selectedAnnouncementModal.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedAnnouncementModal.detail}
              </p>
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAnnouncementModal(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-[#F5F7F5] hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Tutup
                </button>
                <Link
                  to="/spmb"
                  onClick={() => setSelectedAnnouncementModal(null)}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg"
                >
                  Buka Portal SPMB →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIDEO PROFILE INFO MODAL */}
      {showVideoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
        >
          <div className="max-w-lg w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="video-modal-title" className="text-base font-extrabold text-[#102B3F]">
                Kanal YouTube Resmi MTs NU NURUSSALAM KUDUS
              </h3>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                aria-label="Tutup jendela video"
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tonton dokumentasi kegiatan dan video profil resmi melalui kanal YouTube MTs NU NURUSSALAM KUDUS. Admin Madrasah juga dapat memasukkan URL embed video spesifik melalui menu CMS.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Tutup
              </button>
              <a
                href={cms.videoProfile.youtubeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg"
              >
                <span>Buka YouTube Resmi</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
