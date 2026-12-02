import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { Lock, ShieldAlert, ArrowRight, LogIn, Compass, Home } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  workspaceName: string;
  onOpenAuth: (role?: 'PARTICIPANT' | 'ORGANIZER' | 'VOLUNTEER') => void;
  requiredRoleForAuth?: 'PARTICIPANT' | 'ORGANIZER' | 'VOLUNTEER';
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  workspaceName,
  onOpenAuth,
  requiredRoleForAuth,
}) => {
  const { currentUser, navigateTo, logoutUser } = useApp();
  const hasPromptedRef = useRef(false);

  // If unauthenticated, trigger the AuthModal once automatically (so closing it works cleanly)
  useEffect(() => {
    if (!currentUser && !hasPromptedRef.current) {
      hasPromptedRef.current = true;
      onOpenAuth(requiredRoleForAuth);
    } else if (currentUser) {
      hasPromptedRef.current = false;
    }
  }, [currentUser, onOpenAuth, requiredRoleForAuth]);

  // 1. Unauthenticated Guard
  if (!currentUser) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border-2 border-[#101D32] shadow-[6px_6px_0px_0px_#101D32] p-6 sm:p-8 text-center space-y-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-heading font-extrabold uppercase tracking-wider bg-[#FFD6B0] border border-[#101D32] text-[#101D32]">
            <Lock className="w-3.5 h-3.5 text-[#F4511E]" />
            <span>Protected Workspace</span>
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFF5E9] border-2 border-[#101D32] shadow-[3px_3px_0px_0px_#101D32] flex items-center justify-center text-[#F4511E]">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#101D32] tracking-tight">
              Sign In Required
            </h2>
            <p className="text-xs sm:text-sm text-[#101D32]/80 font-sans font-medium leading-relaxed">
              Access to <strong className="text-[#101D32]">{workspaceName}</strong> requires an authenticated session. Please sign in with your credentials to proceed.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={() => onOpenAuth(requiredRoleForAuth)}
              className="w-full py-3.5 bg-[#F4511E] hover:bg-[#E84316] text-white font-heading font-extrabold text-sm rounded-xl border-2 border-[#101D32] shadow-[4px_4px_0px_0px_#101D32] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#101D32] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to Continue</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>

            <button
              onClick={() => navigateTo('workshops')}
              className="w-full py-3 bg-[#FFF5E9] hover:bg-[#FFD6B0] text-[#101D32] font-heading font-extrabold text-xs rounded-xl border-2 border-[#101D32] shadow-[3px_3px_0px_0px_#101D32] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_#101D32] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#F4511E]" />
              <span>Explore Public Workshops</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Role Authorization Guard (if specific roles are required)
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const roleLabels: Record<UserRole, string> = {
      SUPER_ADMIN: 'Super Administrator',
      ORGANIZER: 'Faculty Organizer',
      PARTICIPANT: 'Student / Participant',
      VOLUNTEER: 'Gate Volunteer',
    };

    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border-2 border-[#101D32] shadow-[6px_6px_0px_0px_#101D32] p-6 sm:p-8 text-center space-y-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-heading font-extrabold uppercase tracking-wider bg-[#FFD6B0] border border-[#101D32] text-[#101D32]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#F4511E]" />
            <span>Access Restricted</span>
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFF5E9] border-2 border-[#101D32] shadow-[3px_3px_0px_0px_#101D32] flex items-center justify-center text-[#F4511E]">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-[#101D32] tracking-tight">
              Insufficient Privileges
            </h2>
            <p className="text-xs sm:text-sm text-[#101D32]/80 font-sans font-medium leading-relaxed">
              You are currently signed in as <strong className="text-[#101D32]">{currentUser.fullName}</strong> ({roleLabels[currentUser.role] || currentUser.role}). This workspace requires{' '}
              <strong className="text-[#F4511E]">
                {allowedRoles.map((r) => roleLabels[r] || r).join(' or ')}
              </strong>{' '}
              privileges.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {currentUser.role === 'PARTICIPANT' && (
              <button
                onClick={() => navigateTo('participant-dashboard')}
                className="w-full py-3.5 bg-[#F4511E] hover:bg-[#E84316] text-white font-heading font-extrabold text-sm rounded-xl border-2 border-[#101D32] shadow-[4px_4px_0px_0px_#101D32] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#101D32] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Go to Student Desk</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </button>
            )}

            {currentUser.role === 'ORGANIZER' && (
              <button
                onClick={() => navigateTo('organizer-dashboard')}
                className="w-full py-3.5 bg-[#F4511E] hover:bg-[#E84316] text-white font-heading font-extrabold text-sm rounded-xl border-2 border-[#101D32] shadow-[4px_4px_0px_0px_#101D32] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#101D32] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Go to Organizer Studio</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </button>
            )}

            <button
              onClick={() => {
                logoutUser();
                onOpenAuth(requiredRoleForAuth);
              }}
              className="w-full py-3 bg-[#FFF5E9] hover:bg-[#FFD6B0] text-[#101D32] font-heading font-extrabold text-xs rounded-xl border-2 border-[#101D32] shadow-[3px_3px_0px_0px_#101D32] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_#101D32] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#F4511E]" />
              <span>Switch Account / Sign In with Another Role</span>
            </button>

            <button
              onClick={() => navigateTo('home')}
              className="w-full py-2.5 bg-white hover:bg-[#FFF5E9] text-[#101D32] font-heading font-bold text-xs rounded-xl border border-[#101D32] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. User is authorized
  return <>{children}</>;
};
