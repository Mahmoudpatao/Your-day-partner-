/**
 * Subscription state — one pure resolver, no clock surprises.
 *
 * Why this exists: a brand-new account showed «انتهت الفترة التجريبية» on the
 * first screen. Nothing had expired. In http mode `currentSubscription` is
 * simply **absent** — Core's subscription is not fetched — and "absent" was being
 * rendered as "expired". The banner was announcing an expiry the service never
 * reported.
 *
 * Two rules, both from the service's own data:
 *
 * 1. **No subscription means unknown, not expired.** Unknown is a legitimate
 *    state; the UI must not claim an end date it was never told.
 * 2. **The end date is `period_end`.** Core sets `period_start = current_date`
 *    and `period_end = current_date + 30`. Deriving the end from
 *    `period_start + plan.trial_days` (14) would declare an active subscription
 *    dead on day 15 while Core still honours it until day 30. The plan's
 *    `trial_days` describes a default for *newly created plans*, never the
 *    deadline of an existing subscription.
 */

import type { SubscriptionStatus } from '../../types/subscription';

/** 'unknown' — the ERP has no subscription record; nothing may be claimed. */
export type ResolvedSubscriptionStatus = SubscriptionStatus | 'unknown';

export interface SubscriptionWindow {
  status?: SubscriptionStatus | null;
  /** Authoritative end of the current period, from Core. */
  currentPeriodEnd?: string | null;
  /** Authoritative end of the trial, from Core. */
  trialEndDate?: string | null;
  /** Grace days after `currentPeriodEnd` before the account is truly late. */
  gracePeriodDays?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parse(value?: string | null): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Resolve the effective status.
 *
 * @param sub      the subscription, or null when the ERP has none
 * @param nowMs    injectable clock (tests)
 */
export function resolveSubscriptionStatus(
  sub: SubscriptionWindow | null | undefined,
  nowMs: number = Date.now()
): ResolvedSubscriptionStatus {
  if (!sub) return 'unknown';

  // Explicit terminal states are Core's word; never re-derive them.
  if (sub.status === 'suspended' || sub.status === 'cancelled' || sub.status === 'expired') {
    return sub.status;
  }

  if (sub.status === 'trial') {
    // period_end wins over trialEndDate when both exist: Core may grant a trial
    // longer than the plan's default, and the granted date is the real one.
    const end = parse(sub.currentPeriodEnd) ?? parse(sub.trialEndDate);
    if (end === null) return 'trial'; // granted, no end reported yet — not expired
    return nowMs > end ? 'expired' : 'trial';
  }

  if (sub.status === 'active') {
    const end = parse(sub.currentPeriodEnd) ?? parse(sub.trialEndDate);
    if (end === null) return 'active';
    if (nowMs <= end) return 'active';
    const graceEnd = end + (sub.gracePeriodDays ?? 7) * DAY_MS;
    return nowMs > graceEnd ? 'expired' : 'past_due';
  }

  // A status the type does not model: report unknown rather than guess.
  return sub.status ? (sub.status as ResolvedSubscriptionStatus) : 'unknown';
}

/** Remaining whole days until `period_end`. 0 when absent or past. */
export function remainingDays(
  sub: SubscriptionWindow | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!sub) return 0;
  const end = parse(sub.currentPeriodEnd) ?? parse(sub.trialEndDate);
  if (end === null) return 0;
  const diff = end - nowMs;
  return diff <= 0 ? 0 : Math.ceil(diff / DAY_MS);
}

/**
 * Should the «trial ended» banner be shown?
 *
 * Only for a subscription the service actually reported as expired. Unknown or
 * active never shows it.
 */
export function shouldShowExpiryNotice(
  status: ResolvedSubscriptionStatus
): boolean {
  return status === 'expired';
}
