import React from 'react';
import { useAuthMode } from '../../context/AuthContext';
import { googleClientId, shouldShowGoogleButton } from '../../core/auth/googleAuth';

/**
 * The «أو» divider plus whatever sits under it — the whole block, or nothing.
 *
 * The divider used to be unconditional while the button hid itself, so a build
 * with no client id showed a floating «أو» above no option at all. Hiding the
 * block as a unit is the only way the separator cannot outlive the thing it
 * separates.
 *
 * It decides with the same two conditions the button uses (`shouldShowGoogleButton`),
 * so the two cannot disagree.
 */
interface GoogleOrDividerProps {
  children: React.ReactNode;
  /**
   * Test seam. In the app this is omitted and the value comes from the build's
   * `import.meta.env`, which the test runner cannot substitute per-test.
   */
  clientId?: string | null;
}

export const GoogleOrDivider: React.FC<GoogleOrDividerProps> = ({ children, clientId }) => {
  const { isCoreHttpMode } = useAuthMode();

  const id = clientId === undefined ? googleClientId() : clientId;
  if (!shouldShowGoogleButton(isCoreHttpMode, id)) return null;

  return (
    <>
      <div className="flex items-center gap-3 pt-1">
        <span className="flex-1 h-px bg-[#E2E8F0]" />
        <span className="text-[11px] text-[#64748B]">أو</span>
        <span className="flex-1 h-px bg-[#E2E8F0]" />
      </div>
      {children}
    </>
  );
};
