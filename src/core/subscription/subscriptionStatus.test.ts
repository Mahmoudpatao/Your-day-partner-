/**
 * The «انتهت الفترة التجريبية» banner must never fire for an active account.
 *
 * Reported on a brand-new account. Two distinct faults were possible and both
 * are covered here:
 *
 *   a) no subscription record → rendered as 'expired' (a claim Core never made)
 *   b) deriving the deadline from period_start + plan.trial_days (14) while Core
 *      actually grants period_end = current_date + 30 — the account would be
 *      declared dead on day 15
 */

import { describe, expect, it } from 'vitest';
import {
  resolveSubscriptionStatus,
  remainingDays,
  shouldShowExpiryNotice,
} from './subscriptionStatus';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-12-07T00:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

describe('a new account never shows the trial-ended notice', () => {
  it('no subscription record is unknown, not expired', () => {
    const status = resolveSubscriptionStatus(null, T0);
    expect(status).toBe('unknown');
    expect(shouldShowExpiryNotice(status)).toBe(false);
  });

  it('Core’s real window: period_start = today, period_end = today + 30', () => {
    const status = resolveSubscriptionStatus(
      { status: 'trial', currentPeriodEnd: iso(T0 + 30 * DAY) },
      T0
    );
    expect(status).toBe('trial');
    expect(shouldShowExpiryNotice(status)).toBe(false);
  });

  it('an active subscription shows no notice', () => {
    const status = resolveSubscriptionStatus(
      { status: 'active', currentPeriodEnd: iso(T0 + 30 * DAY) },
      T0
    );
    expect(status).toBe('active');
    expect(shouldShowExpiryNotice(status)).toBe(false);
  });

  it('day 15 is still inside the 30-day grant — the plan’s trial_days cannot shorten it', () => {
    // This is the exact bug: plan.trial_days = 14, Core granted 30.
    const day15 = T0 + 15 * DAY;
    const status = resolveSubscriptionStatus(
      { status: 'trial', currentPeriodEnd: iso(T0 + 30 * DAY) },
      day15
    );
    expect(status).toBe('trial');
    expect(shouldShowExpiryNotice(status)).toBe(false);
    expect(remainingDays({ status: 'trial', currentPeriodEnd: iso(T0 + 30 * DAY) }, day15)).toBe(15);
  });
});

describe('period_end is the only deadline', () => {
  it('expires the day after period_end', () => {
    const status = resolveSubscriptionStatus(
      { status: 'trial', currentPeriodEnd: iso(T0 + 30 * DAY) },
      T0 + 31 * DAY
    );
    expect(status).toBe('expired');
    expect(shouldShowExpiryNotice(status)).toBe(true);
  });

  it('period_end wins over a conflicting trialEndDate', () => {
    // Core may grant longer than the plan default; the granted date is the truth.
    const status = resolveSubscriptionStatus(
      { status: 'trial', currentPeriodEnd: iso(T0 + 30 * DAY), trialEndDate: iso(T0 + 14 * DAY) },
      T0 + 20 * DAY
    );
    expect(status).toBe('trial');
  });

  it('a trial with no end reported is not expired', () => {
    expect(resolveSubscriptionStatus({ status: 'trial' }, T0)).toBe('trial');
  });

  it('active honours the grace period, then expires', () => {
    const end = T0 + 30 * DAY;
    const inGrace = resolveSubscriptionStatus(
      { status: 'active', currentPeriodEnd: iso(end), gracePeriodDays: 7 },
      end + 2 * DAY
    );
    expect(inGrace).toBe('past_due');
    expect(shouldShowExpiryNotice(inGrace)).toBe(false);

    const afterGrace = resolveSubscriptionStatus(
      { status: 'active', currentPeriodEnd: iso(end), gracePeriodDays: 7 },
      end + 9 * DAY
    );
    expect(afterGrace).toBe('expired');
  });

  it('suspended and cancelled are reported verbatim', () => {
    expect(resolveSubscriptionStatus({ status: 'cancelled' }, T0)).toBe('cancelled');
    expect(resolveSubscriptionStatus({ status: 'suspended' }, T0)).toBe('suspended');
  });

  it('remaining days never goes negative', () => {
    expect(remainingDays({ status: 'trial', currentPeriodEnd: iso(T0 - DAY) }, T0)).toBe(0);
    expect(remainingDays(null, T0)).toBe(0);
  });
});
