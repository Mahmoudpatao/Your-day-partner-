import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { LEGAL_DOCUMENTS } from './legalContent';
import { pathForPublicRoute, type PublicRoute } from './publicRoutes';

/**
 * A static legal page: /privacy or /terms.
 *
 * Intentionally dependency-free — no auth context, no Core client, no fetch. A
 * visitor who is not signed in must be able to read it, and in http mode this
 * must not make a single network call (asserted by a test that installs a fetch
 * spy and renders the page).
 */

interface LegalPageProps {
  route: PublicRoute;
  /** Navigate inside the SPA (no full reload). */
  onNavigate?: (path: string) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ route, onNavigate }) => {
  const doc = LEGAL_DOCUMENTS[route];

  const go = (path: string) => (event: React.MouseEvent) => {
    if (!onNavigate) return; // plain anchor: the browser navigates
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-['Cairo',sans-serif] px-4 py-10 sm:py-14"
    >
      <main className="max-w-3xl mx-auto">
        <a
          href="/"
          onClick={go('/')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#582F8E] hover:underline mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
          العودة إلى الموقع
        </a>

        <article className="bg-white border border-[#E2E8F0] rounded-[16px] p-6 sm:p-9 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{doc.title}</h1>
          {doc.updatedOn && (
            <p className="text-[11px] text-[#64748B] mt-1">آخر تحديث: {doc.updatedOn}</p>
          )}

          {doc.ownerLines && doc.ownerLines.length > 0 && (
            <div className="mt-2 space-y-0.5">
              {doc.ownerLines.map((line, i) => (
                <p key={`owner-${i}`} className="text-xs font-semibold text-[#475569]">
                  {line}
                </p>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-5">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-sm font-bold text-[#1E293B] mb-1.5">{section.heading}</h2>

                {section.paragraphs.map((paragraph, i) => (
                  <p
                    key={`${section.heading}-p-${i}`}
                    className="text-xs text-[#475569] leading-relaxed mb-2 last:mb-0"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 text-xs text-[#475569] leading-relaxed mt-1">
                    {section.bullets.map((bullet, i) => (
                      <li key={`${section.heading}-b-${i}`}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>

        <nav className="mt-6 flex items-center justify-center gap-4 text-xs text-[#64748B]">
          {route !== 'privacy' && (
            <a
              href={pathForPublicRoute('privacy')}
              onClick={go(pathForPublicRoute('privacy'))}
              className="hover:text-[#582F8E] hover:underline font-semibold"
            >
              سياسة الخصوصية
            </a>
          )}
          {route !== 'terms' && (
            <a
              href={pathForPublicRoute('terms')}
              onClick={go(pathForPublicRoute('terms'))}
              className="hover:text-[#582F8E] hover:underline font-semibold"
            >
              شروط الاستخدام
            </a>
          )}
        </nav>
      </main>
    </div>
  );
};
