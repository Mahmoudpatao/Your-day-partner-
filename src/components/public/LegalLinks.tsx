import React from 'react';
import { pathForPublicRoute, PUBLIC_ROUTES } from './publicRoutes';

/**
 * Footer links to /privacy and /terms.
 *
 * Plain anchors, not router calls: these paths are handled by the top-level
 * public router in App.tsx, and a real href means they also work when the page is
 * opened in a new tab or crawled. No JS state is involved, so they work on the
 * sign-in screen, the sign-up screen, and inside the workspace footer alike.
 */

const LABELS: Record<'privacy' | 'terms', string> = {
  privacy: 'سياسة الخصوصية',
  terms: 'شروط الاستخدام',
};

export const LegalLinks: React.FC<{ className?: string }> = ({ className }) => (
  <nav
    aria-label="صفحات قانونية"
    className={className ?? 'flex items-center justify-center gap-4 text-[11px] text-[#64748B]'}
  >
    {PUBLIC_ROUTES.map((route) => (
      <a
        key={route}
        href={pathForPublicRoute(route)}
        className="hover:text-[#582F8E] hover:underline font-semibold transition-colors"
      >
        {LABELS[route]}
      </a>
    ))}
  </nav>
);
