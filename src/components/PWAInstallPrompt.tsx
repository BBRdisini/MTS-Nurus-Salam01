import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Global singleton store so early `beforeinstallprompt` events on Chrome Android are never missed
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

if (typeof window !== 'undefined') {
  const checkStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  globalIsInstalled = checkStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    notifyListeners();
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => globalIsInstalled);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    const sync = () => {
      setDeferredPrompt(globalDeferredPrompt);
      setIsInstalled(globalIsInstalled);
    };
    listeners.add(sync);
    sync();

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));
    setIsAndroid(/android/.test(ua));
    setIsInAppBrowser(/wv|fban|fbav|instagram|whatsapp|line|micromessenger/.test(ua));

    return () => {
      listeners.delete(sync);
    };
  }, []);

  const install = async () => {
    const promptEvent = globalDeferredPrompt || deferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      globalIsInstalled = true;
      globalDeferredPrompt = null;
      notifyListeners();
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    install,
  };
}

interface PWAInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  isInstallable: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
}

const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  open,
  onClose,
  isIOS,
  isAndroid,
  isInAppBrowser,
  isInstallable,
  onTriggerNativeInstall,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200 text-[#102B3F]">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo-madrasah.png"
              alt="Ikon Aplikasi MTs NU NURUSSALAM KUDUS"
              className="w-11 h-11 object-contain shrink-0"
            />
            <h3 id="pwa-guide-title" className="text-base font-bold leading-snug">
              Pasang Aplikasi MTs NU NURUSSALAM KUDUS
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded-md shrink-0 cursor-pointer"
            aria-label="Tutup panduan instalasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstallable ? (
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <p>
              Browser Anda mendukung pemasangan langsung aplikasi{' '}
              <strong>MTs NU Kudus</strong> ke layar utama dengan ikon resmi madrasah.
            </p>
            <button
              type="button"
              onClick={async () => {
                await onTriggerNativeInstall();
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#087A48] py-2.5 text-sm font-bold text-white hover:bg-[#064D32] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Instal Aplikasi Sekarang</span>
            </button>
          </div>
        ) : isIOS ? (
          <p className="text-sm text-slate-600 leading-relaxed">
            1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.
            <br />
            2. Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> untuk memunculkan ikon pintasan madrasah.
          </p>
        ) : isAndroid ? (
          <div className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            {isInAppBrowser && (
              <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                Anda membuka halaman melalui browser dalam aplikasi (seperti WhatsApp/Instagram). Ketuk menu <strong>⋮</strong> lalu pilih <strong>Buka di Chrome</strong> terlebih dahulu agar tombol instal otomatis aktif.
              </p>
            )}
            <p>
              <strong>Cara Instal di Chrome Android:</strong>
              <br />
              1. Ketuk ikon titik tiga (<strong>⋮</strong>) di pojok kanan atas Chrome Android.
              <br />
              2. Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.
              <br />
              3. Ketuk <strong>Instal</strong> — ikon logo MTs NU NURUSSALAM KUDUS akan langsung muncul di layar HP Anda.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Klik ikon <strong>Instal Aplikasi</strong> pada bilah alamat browser (Chrome / Edge) atau menu browser Anda (<strong>⋮ → Simpan dan bagikan → Instal halaman sebagai aplikasi</strong>) untuk memasang pintasan MTs NU NURUSSALAM KUDUS di perangkat Anda.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg bg-slate-100 hover:bg-slate-200 py-2 text-sm font-semibold text-[#102B3F] transition-colors cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'mobile-nav' | 'drawer';
  onAfterClick?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'topbar',
  onAfterClick,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterClick?.();
      return;
    }
    setShowGuide(true);
  };

  let buttonClass =
    'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white/90 hover:text-white border border-white/20 rounded-md hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer';
  let label = 'Instal Aplikasi';

  if (variant === 'mobile-nav') {
    buttonClass =
      'lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-[#064D32] bg-emerald-50 hover:bg-emerald-100 border border-[#087A48]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer';
    label = 'Instal App';
  } else if (variant === 'drawer') {
    buttonClass =
      'w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-[#064D32] bg-emerald-50 hover:bg-emerald-100 border border-[#087A48]/30 rounded-lg transition-colors cursor-pointer';
    label = 'Instal Aplikasi MTs NU Kudus di HP';
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        aria-label="Pasang Aplikasi PWA MTs NU NURUSSALAM KUDUS"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      <PWAInstallGuideModal
        open={showGuide}
        onClose={() => {
          setShowGuide(false);
          onAfterClick?.();
        }}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        isInstallable={isInstallable}
        onTriggerNativeInstall={install}
      />
    </>
  );
};

/**
 * Prominent mobile/Android Chrome install bar displayed cleanly below navbar
 * on mobile devices (< lg) so Android users see an instant one-tap Install CTA.
 */
export const MobileInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } =
    usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) return null;

  const handleInstallAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <div
        data-testid="mobile-pwa-install-banner"
        className="lg:hidden bg-emerald-50/95 border-b border-emerald-200 px-3 py-2 no-print"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-madrasah.png"
              alt="Logo MTs NU Kudus"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[#064D32] truncate flex items-center gap-1">
                <Smartphone className="w-3 h-3 text-[#087A48] shrink-0" />
                <span>Aplikasi MTs NU Kudus</span>
              </div>
              <p className="text-[11px] text-slate-600 truncate">
                {isInstallable
                  ? 'Siap dipasang ke layar utama HP Android'
                  : 'Pasang pintasan di layar utama HP Anda'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallAction}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#087A48] hover:bg-[#064D32] text-white text-[11px] font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Instal Apps</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Tutup banner instal aplikasi"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <PWAInstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        isInstallable={isInstallable}
        onTriggerNativeInstall={install}
      />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Mode Luring (Offline) — Menampilkan data tersimpan.</span>
    </div>
  );
};
