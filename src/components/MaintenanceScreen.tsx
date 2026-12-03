import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Lock, MapPin, ShieldAlert } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { buildWhatsappChatUrl, formatIslamicWaTemplate } from '../utils/schoolLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

export const MaintenanceScreen: React.FC = () => {
  const { cms, siteControl } = useSchool();

  return (
    <div
      data-testid="site-maintenance-screen"
      className="min-h-screen bg-[#F5F7F5] text-[#102B3F] flex flex-col justify-between px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="max-w-2xl w-full mx-auto my-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#064D32] text-white px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo-madrasah.png"
              alt="Logo MTs NU NURUSSALAM KUDUS"
              className="w-11 h-11 object-contain shrink-0"
            />
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">
                {cms.schoolIdentity.schoolName}
              </div>
              <div className="text-[11px] font-semibold text-[#C8A44D]">
                NPSN: {cms.schoolIdentity.npsn} · Terakreditasi {cms.schoolIdentity.accreditation}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400/20 border border-[#C8A44D]/50 text-[#FDE68A] text-[11px] font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Pemeliharaan</span>
          </span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
              PEMBERITAHUAN RESMI SUPER ADMIN MADRASAH
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102B3F] leading-tight">
              {siteControl.maintenanceTitle}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {siteControl.maintenanceMessage}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#087A48] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#102B3F]">Perkiraan Aktif Kembali</div>
                <div className="text-slate-600 mt-0.5">{siteControl.estimatedReopen}</div>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#087A48] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#102B3F]">Alamat Resmi Madrasah</div>
                <div className="text-slate-600 mt-0.5">{cms.schoolIdentity.fullAddress}</div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 text-white" />
              <span>Hubungi Admin ({cms.topBar.whatsappDisplay})</span>
            </a>

            <Link
              to="/portal"
              data-testid="maintenance-superadmin-login-link"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#087A48]" />
              <span>Login Super Admin</span>
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-500 mt-6">
        © 2026 {cms.schoolIdentity.schoolName} · {cms.schoolIdentity.fullAddress}
      </p>
    </div>
  );
};
