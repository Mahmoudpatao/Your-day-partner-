/**
 * Your Day Core — Root Module Entry Point
 *
 * Single place where the gateway implementation is chosen. The local browser
 * implementation remains the default; the HTTP implementation is enabled only
 * by explicit configuration.
 *
 * The selection is validated at module load: `VITE_CORE_MODE=http` without a
 * `VITE_CORE_BASE_URL` throws here, at startup, instead of failing later or —
 * worse — quietly serving local data as if it were Core's.
 */

import { LocalFakeCore } from './gateway/LocalFakeCore';
import { HttpCoreGateway } from './gateway/HttpCoreGateway';
import { CoreHttpClient } from './http/CoreHttpClient';
import { SessionStore } from './http/sessionStore';
import { resolveCoreConfig, type CoreClientConfig } from './http/config';
import type { CoreGateway } from './gateway/CoreGateway';

export * from './contracts';
export * from './adapters';
export * from './gateway/CoreGateway';
export * from './gateway/LocalFakeCore';
export * from './gateway/HttpCoreGateway';
export * from './http/errors';
export * from './http/errorCatalog';
export * from './http/errorMapper';
export * from './http/config';
export * from './http/sessionStore';
export { CoreHttpClient } from './http/CoreHttpClient';

export interface CoreRuntime {
  gateway: CoreGateway;
  config: CoreClientConfig;
  /** Present only in http mode. */
  session?: SessionStore;
  /** Present only in http mode — used by AuthContext for login/logout. */
  httpGateway?: HttpCoreGateway;
}

/**
 * Build the runtime. Exported so tests can construct it with injected
 * fetch/clock instead of relying on the module-level singleton.
 */
export function createCoreRuntime(options?: {
  config?: CoreClientConfig;
  fetchImpl?: typeof fetch;
  now?: () => number;
  persistSession?: boolean;
  onSessionExpired?: () => void;
}): CoreRuntime {
  const config = options?.config ?? resolveCoreConfig();

  if (config.mode === 'local') {
    return { gateway: new LocalFakeCore(), config };
  }

  const session = new SessionStore({ persist: options?.persistSession });
  const http = new CoreHttpClient({
    config,
    session,
    fetchImpl: options?.fetchImpl,
    now: options?.now,
    onSessionExpired: options?.onSessionExpired,
  });
  const httpGateway = new HttpCoreGateway({ http, session });

  return { gateway: httpGateway, config, session, httpGateway };
}

/**
 * Module-level runtime, created once per page load.
 *
 * NOTE: the boolean below is `isCoreHttpMode`, deliberately NOT `isHttpMode` —
 * `isHttpMode()` is the callable check exported from ./http/config. Writing
 * `if (isHttpMode)` where the call was meant is always truthy; distinct names
 * make that mistake a type error instead of a silent local/http mix.
 */
const runtime = createCoreRuntime({
  // Tab-scoped persistence (sessionStorage) so a page refresh does not log the
  // user out. Without it, "create a booking, reload, booking is still there"
  // cannot hold: the session dies with the JS context and every list is empty.
  // Still never localStorage, and still never the password.
  persistSession: true,
});

/** The gateway every screen should import. */
export const coreGateway: CoreGateway = runtime.gateway;

/** Exposed for AuthContext (http mode only). */
export const coreSessionStore: SessionStore | undefined = runtime.session;
export const coreHttpGateway: HttpCoreGateway | undefined = runtime.httpGateway;
export const coreConfig: CoreClientConfig = runtime.config;
export const isCoreHttpMode: boolean = runtime.config.mode === 'http';
