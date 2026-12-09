import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { MobileInstallBanner, PWAInstallButton } from './PWAInstallPrompt';
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  YouTubeIcon,
} from './SocialIcons';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  buildWhatsappChatUrl,
  formatIslamicWaTemplate,
  sanitizeExternalUrl,
} from '../utils/schoolLogic';

export const TopAndNavbar: React.FC = () => {
  const { cms, loggedInAccount } = useSchool();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="sticky top-0 z-40 w-full no-print">
      {/* SECTION 01 — TOP INFORMATION BAR */}
      <div className="bg-[#064D32] text-white/90 border-b border-white/10 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar whitespace-nowrap">
            <a
              href={buildWhatsappChatUrl(
                cms.topBar.whatsappDisplay,
                formatIslamicWaTemplate('contact_admin', {
                  recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
                  senderName: 'Pengunjung Website',
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#C8A44D] transition-colors font-mono-tabular"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
              <span>WA Admin: {cms.topBar.whatsappDisplay}</span>
            </a>
            <span aria-hidden="true" className="text-white/30 hidden sm:inline">·</span>
            <span className="hidden md:inline text-white/80">
              {cms.topBar.contactInfo}
            </span>
            <span aria-hidden="true" className="text-white/30 hidden md:inline">·</span>
            <a
              href={sanitizeExternalUrl(
                cms.contact.mapsDirectUrl ||
                  `https://www.google.com/maps?q=${encodeURIComponent(cms.contact.mapsEmbedQuery)}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-white/85 hover:text-[#C8A44D] transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#C8A44D]" />
              <span>{cms.topBar.locationLabel}</span>
            </a>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <a
                href={sanitizeExternalUrl(cms.topBar.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Resmi MTs NU NURUSSALAM KUDUS"
                className="hover:text-[#C8A44D] transition-colors"
              >
                Instagram
              </a>
              <span aria-hidden="true" className="text-white/30">·</span>
              <a
                href={sanitizeExternalUrl(cms.topBar.tiktokUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Resmi MTs NU NURUSSALAM KUDUS"
                className="hover:text-[#C8A44D] transition-colors"
              >
                TikTok
              </a>
              <span aria-hidden="true" className="text-white/30 hidden sm:inline">·</span>
              <a
                href={sanitizeExternalUrl(cms.topBar.facebookUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Resmi MTs NU NURUSSALAM KUDUS"
                className="hidden sm:inline hover:text-[#C8A44D] transition-colors"
              >
                Facebook
              </a>
              <span aria-hidden="true" className="text-white/30 hidden sm:inline">·</span>
              <a
                href={sanitizeExternalUrl(cms.topBar.youtubeUrl)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube Resmi MTs NU NURUSSALAM KUDUS"
                className="hidden sm:inline hover:text-[#C8A44D] transition-colors"
              >
                YouTube
              </a>
            </div>
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* SECTION 02 — NAVBAR (3-Zone Contract) */}
      <header
        className={`w-full transition-colors duration-200 border-b ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md border-slate-200 shadow-xs'
            : 'bg-white border-slate-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 xl:gap-6">
          {/* Zone 1: Brand Wordmark & Official Emblem */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-[#064D32] min-w-0"
          >
            <img
              src="/logo-madrasah.png"
              alt="Logo Resmi MTs NU NURUSSALAM KUDUS"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
            />
            <span className="truncate">{cms.schoolIdentity.schoolName}</span>
          </Link>

          {/* Zone 2: Navigation Links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium text-[#102B3F]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </button>

            {/* Dropdown Profil */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('profil')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'profil' ? null : 'profil')
                }
                aria-expanded={openDropdown === 'profil'}
                className="inline-flex items-center gap-1 hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                <span>Profil</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'profil' && (
                <div className="absolute left-0 top-full w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => scrollToSection('tentang')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Tentang MTs NU NURUSSALAM KUDUS
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('visi-misi')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Visi dan Misi
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('video-profil')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Video Profil Madrasah
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('fasilitas')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Fasilitas Madrasah
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('program-unggulan')}
              className="hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Program
            </button>

            {/* Dropdown Akademik & Informasi */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('informasi')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'informasi' ? null : 'informasi')
                }
                aria-expanded={openDropdown === 'informasi'}
                className="inline-flex items-center gap-1 hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                <span>Akademik</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'informasi' && (
                <div className="absolute left-0 top-full w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => scrollToSection('berita-kalender')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Berita &amp; Kalender Pendidikan
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('pengumuman')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Pengumuman Resmi
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('prestasi')}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Prestasi Siswa
                  </button>
                  <Link
                    to="/portal"
                    onClick={() => setOpenDropdown(null)}
                    className="block w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Sistem Akademik &amp; E-Rapor
                  </Link>
                </div>
              )}
            </div>

            {/* Dropdown SPMB & Lacak Status */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('spmb')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'spmb' ? null : 'spmb')
                }
                aria-expanded={openDropdown === 'spmb'}
                className="inline-flex items-center gap-1 hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                <span>SPMB</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openDropdown === 'spmb' && (
                <div className="absolute left-0 top-full w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                  <Link
                    to="/spmb"
                    onClick={() => setOpenDropdown(null)}
                    className="block w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Formulir Daftar Siswa Baru (2027/2028)
                  </Link>
                  <Link
                    to="/spmb?tab=status"
                    onClick={() => setOpenDropdown(null)}
                    className="block w-full text-left px-4 py-2 text-xs font-bold text-[#087A48] bg-emerald-50/60 hover:bg-emerald-50"
                  >
                    Lacak Status Pendaftaran SPMB
                  </Link>
                  <Link
                    to="/spmb?tab=proof"
                    onClick={() => setOpenDropdown(null)}
                    className="block w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#087A48]"
                  >
                    Cetak Kartu Bukti Pendaftaran PDF
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('galeri')}
              className="hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Galeri
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('kontak')}
              className="hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kontak
            </button>
          </nav>

          {/* Zone 3: Login, Lacak Status & Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/portal"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#102B3F] hover:text-[#087A48] transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-[#087A48]" />
              <span>
                {loggedInAccount
                  ? `Portal (${loggedInAccount.username})`
                  : 'Login Portal'}
              </span>
            </Link>

            <Link
              to="/spmb?tab=status"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#087A48] bg-emerald-50 hover:bg-emerald-100 border border-[#087A48]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Lacak Status</span>
            </Link>

            <Link
              to="/spmb"
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              SPMB 2027/2028
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-[#102B3F] hover:bg-slate-100 rounded-lg"
              aria-label={mobileMenuOpen ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tentang')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Profil &amp; Visi Misi
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('program-unggulan')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Program Unggulan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('galeri')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Galeri &amp; Fasilitas
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('berita-kalender')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Berita &amp; Kalender Pendidikan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('kontak')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#102B3F] hover:bg-slate-50 rounded-lg"
            >
              Kontak &amp; Lokasi
            </button>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <Link
                to="/spmb?tab=status"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-2.5 text-xs font-bold text-[#087A48] bg-emerald-50 border border-[#087A48]/30 rounded-lg"
              >
                <Search className="w-4 h-4" />
                <span>Lacak Status Pendaftaran SPMB</span>
              </Link>
              <div className="flex items-center gap-2">
                <Link
                  to="/portal"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 text-xs font-semibold text-[#102B3F] border border-slate-300 rounded-lg"
                >
                  Login Portal Madrasah
                </Link>
                <Link
                  to="/spmb"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 text-xs font-semibold text-white bg-[#087A48] rounded-lg"
                >
                  Daftar SPMB 2027/2028
                </Link>
              </div>
            </div>
            <div className="pt-1">
              <PWAInstallButton
                variant="drawer"
                onAfterClick={() => setMobileMenuOpen(false)}
              />
            </div>
          </div>
        )}
      </header>
      <MobileInstallBanner />
    </div>
  );
};

export const FooterAndFloatingWA: React.FC = () => {
  const { cms } = useSchool();

  return (
    <>
      {/* SECTION 18 — FOOTER PREMIUM */}
      <footer className="bg-[#064D32] text-white border-t border-white/10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Col 1: Identity */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src="/logo-madrasah.png"
                  alt="Logo Resmi MTs NU NURUSSALAM KUDUS"
                  className="w-11 h-11 object-contain shrink-0"
                />
                <div className="text-lg font-extrabold tracking-tight text-white">
                  {cms.schoolIdentity.schoolName}
                </div>
              </div>
              <p className="text-xs text-[#C8A44D] font-medium leading-relaxed">
                {cms.schoolIdentity.fullAddress}
              </p>
              <p className="text-xs font-mono-tabular text-white/85">
                NPSN: {cms.schoolIdentity.npsn} · Akreditasi {cms.schoolIdentity.accreditation} · Status {cms.schoolIdentity.schoolStatus} · Bentuk {cms.schoolIdentity.educationLevel}
              </p>
              <p className="text-sm text-white/80 leading-relaxed">
                {cms.footer.description}
              </p>
            </div>

            {/* Col 2: Quick Menu */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white tracking-wide">
                Navigasi Cepat
              </h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <Link to="/" className="hover:text-[#C8A44D] transition-colors">
                    Beranda &amp; Profil Madrasah
                  </Link>
                </li>
                <li>
                  <Link to="/spmb" className="hover:text-[#C8A44D] transition-colors">
                    Portal SPMB Online 2027/2028
                  </Link>
                </li>
                <li>
                  <Link to="/spmb?tab=status" className="hover:text-[#C8A44D] transition-colors">
                    Lacak Status Pendaftaran SPMB
                  </Link>
                </li>
                <li>
                  <Link to="/portal" className="hover:text-[#C8A44D] transition-colors">
                    Sistem Informasi Akademik &amp; E-Rapor
                  </Link>
                </li>
                <li>
                  <Link to="/portal" className="hover:text-[#C8A44D] transition-colors">
                    Portal Guru, Siswa &amp; Wali Murid
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Contact */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white tracking-wide">
                Kontak &amp; Sekretariat
              </h3>
              <div className="space-y-2 text-sm text-white/80">
                <p>{cms.contact.districtLabel}</p>
                <p className="font-mono-tabular">
                  WhatsApp Resmi: {cms.topBar.whatsappDisplay}
                </p>
                <a
                  href={sanitizeExternalUrl(
                    cms.contact.mapsDirectUrl ||
                      `https://www.google.com/maps?q=${encodeURIComponent(cms.contact.mapsEmbedQuery)}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#C8A44D] hover:underline"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Buka Lokasi Google Maps ({cms.contact.mapsEmbedQuery})</span>
                </a>
                <p className="text-xs text-white/70">
                  {cms.contact.operationalHours}
                </p>
              </div>
            </div>

            {/* Col 4: Social & Registration CTA */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white tracking-wide">
                Media Sosial Resmi
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                <a
                  href={sanitizeExternalUrl(cms.topBar.instagramUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  Instagram
                </a>
                <a
                  href={sanitizeExternalUrl(cms.topBar.tiktokUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  TikTok
                </a>
                <a
                  href={sanitizeExternalUrl(cms.topBar.facebookUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={sanitizeExternalUrl(cms.topBar.youtubeUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                >
                  YouTube
                </a>
              </div>
              <div className="pt-1">
                <Link
                  to="/spmb"
                  className="inline-flex items-center justify-center w-full px-4 py-2.5 text-xs font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#b8933e] rounded-lg transition-colors"
                >
                  {cms.footer.ctaButtonText}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/70">
            <p>© {new Date().getFullYear()} {cms.footer.copyrightText}</p>
            <p>
              NPSN {cms.schoolIdentity.npsn} · Akreditasi {cms.schoolIdentity.accreditation} · {cms.schoolIdentity.fullAddress}
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Social Media & Official WhatsApp Dock (Fixed Bottom-Right, Stationary During Scroll) */}
      <div
        data-testid="floating-social-wa-dock"
        className="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5"
      >
        <nav
          aria-label="Kanal Media Sosial Resmi Madrasah"
          className="flex flex-col items-end gap-2"
        >
          {cms.topBar.tiktokUrl?.trim() && (
            <a
              href={sanitizeExternalUrl(cms.topBar.tiktokUrl)}
              target="_blank"
              rel="noopener noreferrer"
              title="TikTok Resmi MTs NU NURUSSALAM KUDUS"
              aria-label="TikTok Resmi MTs NU NURUSSALAM KUDUS"
              className="group relative w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-[#102B3F] hover:bg-[#102B3F] hover:text-white border border-slate-200/90 hover:border-[#102B3F] shadow-md flex items-center justify-center transition-all duration-200 hover:-translate-x-0.5"
            >
              <TikTokIcon className="w-4 h-4" />
              <span className="pointer-events-none hidden sm:inline-block absolute right-12 px-2.5 py-1 rounded-md bg-[#102B3F] text-white text-[11px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                TikTok
              </span>
            </a>
          )}

          {cms.topBar.instagramUrl?.trim() && (
            <a
              href={sanitizeExternalUrl(cms.topBar.instagramUrl)}
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram Resmi MTs NU NURUSSALAM KUDUS"
              aria-label="Instagram Resmi MTs NU NURUSSALAM KUDUS"
              className="group relative w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-[#E1306C] hover:bg-[#E1306C] hover:text-white border border-slate-200/90 hover:border-[#E1306C] shadow-md flex items-center justify-center transition-all duration-200 hover:-translate-x-0.5"
            >
              <InstagramIcon className="w-4 h-4" />
              <span className="pointer-events-none hidden sm:inline-block absolute right-12 px-2.5 py-1 rounded-md bg-[#102B3F] text-white text-[11px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                Instagram
              </span>
            </a>
          )}

          {cms.topBar.facebookUrl?.trim() && (
            <a
              href={sanitizeExternalUrl(cms.topBar.facebookUrl)}
              target="_blank"
              rel="noopener noreferrer"
              title="Facebook Resmi MTs NU NURUSSALAM KUDUS"
              aria-label="Facebook Resmi MTs NU NURUSSALAM KUDUS"
              className="group relative w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-[#1877F2] hover:bg-[#1877F2] hover:text-white border border-slate-200/90 hover:border-[#1877F2] shadow-md flex items-center justify-center transition-all duration-200 hover:-translate-x-0.5"
            >
              <FacebookIcon className="w-4 h-4" />
              <span className="pointer-events-none hidden sm:inline-block absolute right-12 px-2.5 py-1 rounded-md bg-[#102B3F] text-white text-[11px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                Facebook
              </span>
            </a>
          )}

          {cms.topBar.youtubeUrl?.trim() && (
            <a
              href={sanitizeExternalUrl(cms.topBar.youtubeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              title="YouTube Resmi MTs NU NURUSSALAM KUDUS"
              aria-label="YouTube Resmi MTs NU NURUSSALAM KUDUS"
              className="group relative w-10 h-10 rounded-full bg-white/95 backdrop-blur-md text-[#FF0000] hover:bg-[#FF0000] hover:text-white border border-slate-200/90 hover:border-[#FF0000] shadow-md flex items-center justify-center transition-all duration-200 hover:-translate-x-0.5"
            >
              <YouTubeIcon className="w-4 h-4" />
              <span className="pointer-events-none hidden sm:inline-block absolute right-12 px-2.5 py-1 rounded-md bg-[#102B3F] text-white text-[11px] font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                YouTube
              </span>
            </a>
          )}
        </nav>

        <a
          href={buildWhatsappChatUrl(
            cms.topBar.whatsappDisplay,
            formatIslamicWaTemplate('contact_admin', {
              recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
              senderName: 'Pengunjung Website / Wali Murid',
            })
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hubungi WhatsApp Admin Resmi MTs NU NURUSSALAM KUDUS"
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#087A48] hover:bg-[#064D32] text-white text-xs font-semibold shadow-lg border border-white/20 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
          <span>WhatsApp Admin</span>
        </a>
      </div>
    </>
  );
};
