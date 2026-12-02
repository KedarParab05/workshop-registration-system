/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LandingPage } from './components/public/LandingPage';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const WorkshopList = lazy(() => import('./components/public/WorkshopList').then((m) => ({ default: m.WorkshopList })));
const WorkshopDetail = lazy(() => import('./components/public/WorkshopDetail').then((m) => ({ default: m.WorkshopDetail })));
const OurStoryPage = lazy(() => import('./components/public/OurStoryPage').then((m) => ({ default: m.OurStoryPage })));
const ContactPage = lazy(() => import('./components/public/ContactPage').then((m) => ({ default: m.ContactPage })));
const AuthModal = lazy(() => import('./components/auth/AuthModal').then((m) => ({ default: m.AuthModal })));
const AdminAuthModal = lazy(() => import('./components/auth/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal })));
const ResetPasswordModal = lazy(() => import('./components/auth/ResetPasswordModal').then((m) => ({ default: m.ResetPasswordModal })));
const RoleSelectorModal = lazy(() => import('./components/common/RoleSelectorModal').then((m) => ({ default: m.RoleSelectorModal })));
const ProfileModal = lazy(() => import('./components/common/ProfileModal').then((m) => ({ default: m.ProfileModal })));
const ParticipantDashboard = lazy(() => import('./components/participant/ParticipantDashboard').then((m) => ({ default: m.ParticipantDashboard })));
const MyRegistrations = lazy(() => import('./components/participant/MyRegistrations').then((m) => ({ default: m.MyRegistrations })));
const OrganizerDashboard = lazy(() => import('./components/organizer/OrganizerDashboard').then((m) => ({ default: m.OrganizerDashboard })));
const WorkshopRegistrations = lazy(() => import('./components/organizer/WorkshopRegistrations').then((m) => ({ default: m.WorkshopRegistrations })));
const VolunteerGatePortal = lazy(() => import('./components/volunteer/VolunteerGatePortal').then((m) => ({ default: m.VolunteerGatePortal })));
const SuperAdminDashboard = lazy(() => import('./components/admin/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard })));

const PageLoader: React.FC = () => (
  <div className="max-w-6xl mx-auto px-4 py-12 space-y-6 animate-pulse">
    <div className="h-10 w-64 bg-[#FFD6B0]/60 rounded-xl border-2 border-[#101D32]/20" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-64 bg-white rounded-2xl border-2 border-[#101D32]/20 p-4 space-y-3">
          <div className="h-32 bg-[#FFF5E9] rounded-xl" />
          <div className="h-5 w-3/4 bg-[#FFD6B0]/50 rounded" />
          <div className="h-4 w-1/2 bg-[#FFD6B0]/40 rounded" />
        </div>
      ))}
    </div>
  </div>
);

const MainContent: React.FC = () => {
  const { currentUser, currentVolunteer, activePage, alerts, dismissAlert } = useApp();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState<'PARTICIPANT' | 'ORGANIZER' | 'VOLUNTEER' | undefined>(undefined);
  const [authInitialEmail, setAuthInitialEmail] = useState<string | undefined>(undefined);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Password Reset from Email Link
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    // Check for ?resetToken=...&email=... in URL (email verification link)
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('resetToken') || params.get('token');
      const email = params.get('email');

      if (token) {
        setResetToken(token);
        setResetEmail(email || '');
        setResetModalOpen(true);
      }
    } catch {}
  }, []);

  const renderCurrentPage = () => {
    switch (activePage) {
      case 'home':
        return (
          <LandingPage
            onOpenAuth={() => { setAuthInitialRole(undefined); setAuthModalOpen(true); }}
            onOpenRoleSelector={() => setRoleModalOpen(true)}
          />
        );
      case 'workshops':
        return <WorkshopList />;
      case 'workshop-detail':
        return <WorkshopDetail onOpenAuth={() => { setAuthInitialRole(undefined); setAuthModalOpen(true); }} />;
      case 'participant-dashboard':
        return (
          <ProtectedRoute
            allowedRoles={['PARTICIPANT', 'ORGANIZER', 'SUPER_ADMIN']}
            workspaceName="Student Desk"
            requiredRoleForAuth="PARTICIPANT"
            onOpenAuth={(role) => {
              setAuthInitialRole(role || 'PARTICIPANT');
              setAuthModalOpen(true);
            }}
          >
            {currentUser?.role === 'ORGANIZER' ? <OrganizerDashboard /> : <ParticipantDashboard />}
          </ProtectedRoute>
        );
      case 'my-registrations':
        return (
          <ProtectedRoute
            allowedRoles={['PARTICIPANT', 'ORGANIZER', 'SUPER_ADMIN']}
            workspaceName="My Passes"
            requiredRoleForAuth="PARTICIPANT"
            onOpenAuth={(role) => {
              setAuthInitialRole(role || 'PARTICIPANT');
              setAuthModalOpen(true);
            }}
          >
            {currentUser?.role === 'ORGANIZER' ? <OrganizerDashboard /> : <MyRegistrations />}
          </ProtectedRoute>
        );
      case 'organizer-dashboard':
      case 'organizer-workshops':
        return (
          <ProtectedRoute
            allowedRoles={['ORGANIZER', 'SUPER_ADMIN']}
            workspaceName="Faculty Organizer Studio"
            requiredRoleForAuth="ORGANIZER"
            onOpenAuth={(role) => {
              setAuthInitialRole(role || 'ORGANIZER');
              setAuthModalOpen(true);
            }}
          >
            <OrganizerDashboard />
          </ProtectedRoute>
        );
      case 'organizer-registrations':
        return (
          <ProtectedRoute
            allowedRoles={['ORGANIZER', 'SUPER_ADMIN']}
            workspaceName="Workshop Attendee Rosters"
            requiredRoleForAuth="ORGANIZER"
            onOpenAuth={(role) => {
              setAuthInitialRole(role || 'ORGANIZER');
              setAuthModalOpen(true);
            }}
          >
            <WorkshopRegistrations />
          </ProtectedRoute>
        );
      case 'admin-dashboard':
        return (
          <ProtectedRoute
            allowedRoles={['SUPER_ADMIN']}
            workspaceName="Super Administrator Console"
            requiredRoleForAuth="ORGANIZER"
            onOpenAuth={(role) => {
              setAuthInitialRole(role || 'ORGANIZER');
              setAuthModalOpen(true);
            }}
          >
            <SuperAdminDashboard />
          </ProtectedRoute>
        );
      case 'volunteer-portal':
        return <VolunteerGatePortal />;
      case 'our-story':
        return <OurStoryPage />;
      case 'contact':
        return <ContactPage />;
      default:
        return (
          <LandingPage
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenRoleSelector={() => setRoleModalOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5E9] font-sans text-[#101D32] selection:bg-[#FFD6B0] selection:text-[#101D32] transition-colors duration-200 w-full max-w-full overflow-x-clip relative">
      <Navbar
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAdminAuth={() => setAdminModalOpen(true)}
        onOpenRoleSelector={() => setRoleModalOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      {/* Toast Notification Container with Motion */}
      <div className="fixed bottom-4 sm:bottom-5 right-4 sm:right-5 z-50 flex flex-col gap-2 w-full max-w-[calc(100vw-32px)] sm:max-w-sm pointer-events-none">
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto p-3.5 rounded-xl border-2 border-[#101D32] shadow-[4px_4px_0px_0px_#101D32] flex items-start gap-2.5 text-xs ${
                alert.type === 'success'
                  ? 'bg-[#101D32] text-white shadow-[4px_4px_0px_0px_#F4511E]'
                  : alert.type === 'error'
                  ? 'bg-[#F4511E] text-white'
                  : 'bg-[#FFD6B0] text-[#101D32] font-semibold'
              }`}
            >
              {alert.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#F4511E] shrink-0 mt-0.5" />}
              {alert.type === 'error' && <AlertCircle className="w-4 h-4 text-white shrink-0 mt-0.5" />}
              {alert.type === 'info' && <Info className="w-4 h-4 text-[#101D32] shrink-0 mt-0.5" />}
              <div className="flex-1 leading-snug">{alert.message}</div>
              <button
                onClick={() => dismissAlert(alert.id)}
                className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <main className={`flex-1 w-full max-w-full overflow-x-clip ${activePage === 'home' ? 'pt-0' : 'pt-24 sm:pt-28'}`}>
        <Suspense fallback={<PageLoader />}>
          {renderCurrentPage()}
        </Suspense>
      </main>

      <Footer
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenRoleSelector={() => setRoleModalOpen(true)}
      />

      <Suspense fallback={null}>
        {authModalOpen && (
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            initialRole={authInitialRole}
            initialEmail={authInitialEmail}
          />
        )}
        {adminModalOpen && (
          <AdminAuthModal
            isOpen={adminModalOpen}
            onClose={() => setAdminModalOpen(false)}
          />
        )}
        {resetModalOpen && (
          <ResetPasswordModal
            isOpen={resetModalOpen}
            token={resetToken}
            email={resetEmail}
            onClose={() => {
              setResetModalOpen(false);
              window.history.replaceState({}, document.title, window.location.pathname);
            }}
            onSuccess={(email) => {
              setResetModalOpen(false);
              window.history.replaceState({}, document.title, window.location.pathname);
              setAuthInitialEmail(email);
              setAuthModalOpen(true);
            }}
          />
        )}
        {roleModalOpen && (
          <RoleSelectorModal
            isOpen={roleModalOpen}
            onClose={() => setRoleModalOpen(false)}
            onOpenAuthModal={(role) => {
              setRoleModalOpen(false);
              setAuthInitialRole(role);
              setAuthModalOpen(true);
            }}
          />
        )}
        {profileModalOpen && (
          <ProfileModal isOpen={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
        )}
      </Suspense>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
