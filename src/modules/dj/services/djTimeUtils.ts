/**
 * DJ & Entertainment Scheduling & Interval Utilities
 * Pure functions with zero side-effects and zero circular dependencies.
 */

export function isValidTimeFormat(t: string): boolean {
  if (!t || typeof t !== 'string') return false;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t.trim());
}

export function isValidDateFormat(d: string): boolean {
  if (!d || typeof d !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.trim())) return false;
  const parsed = Date.parse(d);
  return !isNaN(parsed);
}

export function validateEventTimes(
  eventDate: string,
  startTime: string,
  endTime: string,
  setupMinutes = 60,
  teardownMinutes = 45
): { valid: boolean; error?: string } {
  if (!isValidDateFormat(eventDate)) {
    return { valid: false, error: `تاريخ الحجز (${eventDate}) غير صالح. التنسيق المطلوب: YYYY-MM-DD.` };
  }
  if (!isValidTimeFormat(startTime)) {
    return { valid: false, error: `وقت البدء (${startTime}) غير صالح. التنسيق المطلوب: HH:mm.` };
  }
  if (!isValidTimeFormat(endTime)) {
    return { valid: false, error: `وقت الانتهاء (${endTime}) غير صالح. التنسيق المطلوب: HH:mm.` };
  }
  if (startTime.trim() === endTime.trim()) {
    return { valid: false, error: 'وقت البدء ووقت الانتهاء متطابقان (مدة الفعالية لا يمكن أن تكون صفراً).' };
  }
  if (setupMinutes < 0 || setupMinutes > 720) {
    return { valid: false, error: `فترة التجهيز (${setupMinutes} دقيقة) غير صالحة. يجب أن تكون بين 0 و720 دقيقة.` };
  }
  if (teardownMinutes < 0 || teardownMinutes > 720) {
    return { valid: false, error: `فترة فك المعدات (${teardownMinutes} دقيقة) غير صالحة. يجب أن تكون بين 0 و720 دقيقة.` };
  }
  return { valid: true };
}

export function getEventAbsoluteInterval(
  eventDate: string,
  startTime: string,
  endTime: string,
  setupMinutes = 60,
  teardownMinutes = 45
): {
  startMs: number;
  endMs: number;
  effectiveStartMs: number;
  effectiveEndMs: number;
  durationMinutes: number;
  isCrossMidnight: boolean;
} {
  const [sH, sM] = startTime.split(':').map(Number);
  const [eH, eM] = endTime.split(':').map(Number);
  const startMinsOfDay = (sH || 0) * 60 + (sM || 0);
  const endMinsOfDay = (eH || 0) * 60 + (eM || 0);

  const [y, m, d] = eventDate.split('-').map(Number);
  const baseDate = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  const baseMs = baseDate.getTime();

  const startMs = baseMs + startMinsOfDay * 60 * 1000;
  const isCrossMidnight = endMinsOfDay <= startMinsOfDay;

  const endMs = isCrossMidnight
    ? baseMs + (1440 + endMinsOfDay) * 60 * 1000
    : baseMs + endMinsOfDay * 60 * 1000;

  const durationMinutes = Math.max(1, Math.round((endMs - startMs) / (60 * 1000)));
  const effectiveStartMs = startMs - Math.max(0, setupMinutes) * 60 * 1000;
  const effectiveEndMs = endMs + Math.max(0, teardownMinutes) * 60 * 1000;

  return {
    startMs,
    endMs,
    effectiveStartMs,
    effectiveEndMs,
    durationMinutes,
    isCrossMidnight,
  };
}
