import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function FullPageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4] dark:bg-[#0A0907]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-amber-500/25 border-t-amber-500 animate-spin" />
        <p className="text-sm text-stone-500 dark:text-stone-400">Verifying DriveNest session…</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, isAuthTransitioning } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user && !isAuthTransitioning) return <Navigate to="/chat" replace />;
  return <>{children}</>;
}
