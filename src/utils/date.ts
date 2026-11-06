/**
 * Your Day Partner — Date and Time Utilities
 * Canonical Timezone: Africa/Cairo (EET/EEST)
 * Standard Formats:
 * - Date: YYYY-MM-DD
 * - Time: HH:mm (24-hour)
 * - Timestamp: ISO 8601 UTC
 */

export const CAIRO_TIMEZONE = 'Africa/Cairo';

export const DateUtils = {
  /**
   * Return current timestamp in ISO 8601 UTC string
   */
  nowUtcIso(): string {
    return new Date().toISOString();
  },

  /**
   * Return current date in Africa/Cairo timezone as YYYY-MM-DD
   */
  todayCairo(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: CAIRO_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  },

  /**
   * Return current time in Africa/Cairo timezone as HH:mm
   */
  nowTimeCairo(): string {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: CAIRO_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  },

  /**
   * Validate if string is YYYY-MM-DD
   */
  isValidIsoDate(dateStr?: string | null): boolean {
    if (!dateStr) return false;
    return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !isNaN(Date.parse(dateStr));
  },

  /**
   * Validate if string is HH:mm in 24h
   */
  isValidTime(timeStr?: string | null): boolean {
    if (!timeStr) return false;
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
  },

  /**
   * Format any date or ISO string to Cairo readable Arabic string
   */
  formatArabic(dateOrStr: Date | string): string {
    const d = typeof dateOrStr === 'string' ? new Date(dateOrStr) : dateOrStr;
    if (isNaN(d.getTime())) return String(dateOrStr);
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone: CAIRO_TIMEZONE,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  },
};
