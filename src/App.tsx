import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ProviderWorkspaceLayout } from './components/layout/ProviderWorkspaceLayout';
import { CommandCenterShell } from './modules/platform/components/CommandCenterShell';
import { AuthView } from './components/views/AuthView';
import { LegalPage } from './components/public/LegalPage';
import {
  PUBLIC_ROUTE_TITLES,
  applyTitle,
  matchPublicRoute,
  type PublicRoute,
} from './components/public/publicRoutes';
import { isPlatformRole } from './types';

/** The <title> from index.html, restored when leaving a legal page. */
const APP_TITLE = 'Your Day Partner - شريك يومك | نظام إدارة خدمات الأعراس المتكامل';

const MainAppContent: React.FC = () => {
  const { isAuthenticated, currentUser } = useAuth();
  const [activeWorkspace, setActiveWorkspace] = useState<'provider' | 'command_center'>('command_center');

  if (!isAuthenticated) {
    return <AuthView />;
  }

  // If active user is platform administrator and command center workspace is active, render Platform Control Shell
  if (currentUser && isPlatformRole(currentUser.role) && activeWorkspace === 'command_center') {
    return (
      <CommandCenterShell
        onReturnToProviderERP={() => setActiveWorkspace('provider')}
      />
    );
  }

  return (
    <ProviderWorkspaceLayout
      onOpenCommandCenter={
        currentUser && isPlatformRole(currentUser.role)
          ? () => setActiveWorkspace('command_center')
          : undefined
      }
    />
  );
};

/**
 * Public legal pages: /privacy and /terms.
 *
 * Rendered **outside** AuthProvider and the workspace shell. Two reasons:
 *   1. a visitor who has not signed up must be able to read them, and in http mode
 *      AuthProvider boots a session restore — mounting it would make a Core call
 *      from a page that must make none;
 *   2. they must survive a hard refresh, which they do because the build emits
 *      dist/404.html so the host still serves the app shell for these paths.
 */
const PublicRoutes: React.FC<{ route: PublicRoute }> = ({ route }) => {
  useEffect(() => {
    applyTitle(PUBLIC_ROUTE_TITLES[route]);
    return () => {
      applyTitle(APP_TITLE);
    };
  }, [route]);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return <LegalPage route={route} onNavigate={navigate} />;
};

export default function App() {
  const [publicRoute, setPublicRoute] = useState<PublicRoute | null>(() =>
    typeof window === 'undefined' ? null : matchPublicRoute(window.location.pathname)
  );

  // Keep the route in sync with back/forward and with in-page links.
  useEffect(() => {
    const sync = () => setPublicRoute(matchPublicRoute(window.location.pathname));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  if (publicRoute) {
    // Deliberately not wrapped in AuthProvider: these pages touch no session.
    return <PublicRoutes route={publicRoute} />;
  }

  return (
    <LanguageProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </LanguageProvider>
  );
}
