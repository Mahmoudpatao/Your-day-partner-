import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ProviderWorkspaceLayout } from './components/layout/ProviderWorkspaceLayout';
import { CommandCenterShell } from './modules/platform/components/CommandCenterShell';
import { AuthView } from './components/views/AuthView';
import { isPlatformRole } from './types';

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

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </LanguageProvider>
  );
}
