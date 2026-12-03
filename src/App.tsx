/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Power, ShieldAlert } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { FooterAndFloatingWA, TopAndNavbar } from './components/NavbarAndFooter';
import { OfflineIndicator } from './components/PWAInstallPrompt';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { HomePage } from './pages/HomePage';
import { PortalPage } from './pages/PortalPage';
import { SpmbPage } from './pages/SpmbPage';
import {
  canAccessSuperAdminTools,
  isSiteBlockedForVisitor,
} from './utils/schoolLogic';

const AppShell: React.FC = () => {
  const location = useLocation();
  const {
    siteControl,
    loggedInAccount,
    activeRole,
    activeApprovalStatus,
    updateSiteControl,
  } = useSchool();

  const isBlocked = isSiteBlockedForVisitor({
    siteControl,
    pathname: location.pathname,
    isLoggedIn: Boolean(loggedInAccount),
    activeRole,
    approvalStatus: activeApprovalStatus,
  });

  if (isBlocked) {
    return (
      <>
        <MaintenanceScreen />
        <OfflineIndicator />
      </>
    );
  }

  const showSuperAdminBanner =
    siteControl.isMaintenanceMode &&
    Boolean(loggedInAccount) &&
    canAccessSuperAdminTools(activeRole, activeApprovalStatus);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F5] text-[#102B3F]">
      {showSuperAdminBanner && (
        <div
          data-testid="superadmin-maintenance-banner"
          className="bg-amber-950 text-amber-100 border-b border-amber-700 px-4 py-2 text-xs z-50 no-print"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="w-4 h-4 text-[#C8A44D] shrink-0" />
              <span>
                Mode Pemeliharaan Aktif: Website publik saat ini dinonaktifkan sementara untuk pengunjung umum. Anda melihat preview sebagai Super Admin.
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateSiteControl({ isMaintenanceMode: false })}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-[#087A48] hover:bg-[#064D32] text-white cursor-pointer transition-colors"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Aktifkan Website Kembali</span>
            </button>
          </div>
        </div>
      )}
      <TopAndNavbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/spmb" element={<SpmbPage />} />
          <Route path="/portal" element={<PortalPage />} />
        </Routes>
      </div>
      <FooterAndFloatingWA />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </SchoolProvider>
    </ErrorBoundary>
  );
}
