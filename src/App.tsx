/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FooterAndFloatingWA, TopAndNavbar } from './components/NavbarAndFooter';
import { OfflineIndicator } from './components/PWAInstallPrompt';
import { SchoolProvider } from './context/SchoolContext';
import { HomePage } from './pages/HomePage';
import { PortalPage } from './pages/PortalPage';
import { SpmbPage } from './pages/SpmbPage';

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-[#F5F7F5] text-[#102B3F]">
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
        </BrowserRouter>
      </SchoolProvider>
    </ErrorBoundary>
  );
}
