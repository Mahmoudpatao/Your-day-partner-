/**
 * The button/summary rules that decide what a user can even attempt.
 *
 * These live in one pure module so they can be tested without rendering React,
 * and so the UI cannot drift from Core's state machine.
 */

import { describe, expect, it } from 'vitest';
import {
  statusButtonsFor,
  canReject,
  rejectReasonCodes,
  isStatusTransitionAllowed,
  normStatus,
  ALL_STATUS_BUTTONS,
} from './bookingUiPolicy';

describe('١) «قيد التنفيذ» in http mode', () => {
  it('is not offered on a confirmed booking in http mode', () => {
    const buttons = statusButtonsFor({ mode: 'http', status: 'confirmed' });
    expect(buttons).not.toContain('in_progress');
  });

  it('is offered on a confirmed booking in local mode (unchanged)', () => {
    const buttons = statusButtonsFor({ mode: 'local', status: 'confirmed' });
    expect(buttons).toContain('in_progress');
  });

  it('every core-backed button has a matching gateway call', () => {
    // in_progress is the only one without an endpoint, and it is excluded above.
    for (const b of statusButtonsFor({ mode: 'http', status: 'pending' })) {
      expect(b).not.toBe('in_progress');
    }
  });
});

describe('٢) local mode keeps exactly the buttons it always had', () => {
  it('renders all four buttons regardless of current status', () => {
    for (const status of ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'] as const) {
      expect(statusButtonsFor({ mode: 'local', status })).toEqual(ALL_STATUS_BUTTONS);
    }
  });

  it('the local set is the historical four, in order', () => {
    expect(ALL_STATUS_BUTTONS).toEqual(['confirmed', 'in_progress', 'completed', 'cancelled']);
  });
});

describe('٣) rejection', () => {
  it('is offered only for a pending booking', () => {
    expect(canReject({ mode: 'http', status: 'pending' })).toBe(true);
    expect(canReject({ mode: 'http', status: 'SUBMITTED' })).toBe(true);
    // Accepting first makes rejection a 409 booking_state.
    expect(canReject({ mode: 'http', status: 'confirmed' })).toBe(false);
    expect(canReject({ mode: 'http', status: 'ACCEPTED' })).toBe(false);
    expect(canReject({ mode: 'http', status: 'completed' })).toBe(false);
    expect(canReject({ mode: 'http', status: 'cancelled' })).toBe(false);
  });

  it('local mode keeps its previous behaviour (no reject action existed)', () => {
    expect(canReject({ mode: 'local', status: 'pending' })).toBe(false);
  });

  it('exposes exactly Core\'s six reason codes', () => {
    expect(rejectReasonCodes()).toEqual([
      'DATE_UNAVAILABLE',
      'PRICE_MISMATCH',
      'OUT_OF_CAPACITY',
      'LOGISTICAL_CONFLICT',
      'CUSTOMER_REQUEST',
      'OTHER',
    ]);
  });
});

describe('status normalisation', () => {
  it('maps Core uppercase to the ERP vocabulary', () => {
    expect(normStatus('ACCEPTED')).toBe('confirmed');
    expect(normStatus('SUBMITTED')).toBe('pending');
    expect(normStatus('IN_PROGRESS')).toBe('in_progress');
  });
  it('http mode never offers a transition Core would refuse', () => {
    expect(isStatusTransitionAllowed('confirmed', 'rejected')).toBe(false);
    expect(isStatusTransitionAllowed('completed', 'cancelled')).toBe(false);
    expect(isStatusTransitionAllowed('pending', 'confirmed')).toBe(true);
  });
});

describe('reject wiring: reason code and details reach Core', () => {
  it('the chosen code is sent as reasonCode and the text as details', async () => {
    const { CoreHttpClient } = await import('../http/CoreHttpClient');
    const { SessionStore } = await import('../http/sessionStore');
    const { resolveCoreConfig } = await import('../http/config');
    const { HttpCoreGateway } = await import('./HttpCoreGateway');
    const { createFakeFetch, jsonResponse, TEST_BASE_URL } = await import('../http/testUtils');
    const { SESSION_PROFILE, BOOKINGS_PAGE } = await import('../http/__fixtures__/coreResponses');

    const { fetchImpl, requests } = createFakeFetch([
      () => jsonResponse({ body: BOOKINGS_PAGE.items[0] }),
    ]);
    const session = new SessionStore();
    const client = new CoreHttpClient({
      config: resolveCoreConfig({ mode: 'http', baseUrl: TEST_BASE_URL }),
      session,
      fetchImpl,
    });
    session.setSession(
      {
        accessToken: 't',
        refreshToken: 'r',
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      },
      SESSION_PROFILE as never
    );

    const gw = new HttpCoreGateway({ http: client, session });
    await gw.rejectOrder('bk-1', 'OUT_OF_CAPACITY', 'القاعة ممتلئة', 'idem');

    const body = requests[0].body as Record<string, unknown>;
    expect(body.reasonCode).toBe('OUT_OF_CAPACITY');
    expect(body.details).toBe('القاعة ممتلئة');
    // The old, silently-dropped name must never appear.
    expect(body.reasonDetails).toBeUndefined();
  });
});
