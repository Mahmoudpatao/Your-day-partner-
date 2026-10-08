/**
 * Wedding Cars & Transportation Scheduling & Interval Utilities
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

export function validateCarTimes(
  eventDate: string,
  startTime: string,
  endTime: string,
  preparationBufferMinutes = 60,
  postTripBufferMinutes = 45
): { valid: boolean; error?: string } {
  if (!isValidDateFormat(eventDate)) {
    return { valid: false, error: `تاريخ الرحلة / الزفاف (${eventDate}) غير صالح. التنسيق المطلوب: YYYY-MM-DD.` };
  }
  if (!isValidTimeFormat(startTime)) {
    return { valid: false, error: `وقت بدء الرحلة (${startTime}) غير صالح. التنسيق المطلوب: HH:mm.` };
  }
  if (!isValidTimeFormat(endTime)) {
    return { valid: false, error: `وقت انتهاء الرحلة (${endTime}) غير صالح. التنسيق المطلوب: HH:mm.` };
  }
  if (startTime.trim() === endTime.trim()) {
    return { valid: false, error: 'وقت بدء الرحلة ووقت الانتهاء متطابقان (مدة المشوار لا يمكن أن تكون صفراً).' };
  }
  if (preparationBufferMinutes < 0 || preparationBufferMinutes > 720) {
    return { valid: false, error: `فترة تجهيز وتزيين السيارة (${preparationBufferMinutes} دقيقة) غير صالحة. يجب أن تكون بين 0 و 720 دقيقة.` };
  }
  if (postTripBufferMinutes < 0 || postTripBufferMinutes > 720) {
    return { valid: false, error: `فترة عودة وفحص السيارة (${postTripBufferMinutes} دقيقة) غير صالحة. يجب أن تكون بين 0 و 720 دقيقة.` };
  }
  return { valid: true };
}

export function getEventAbsoluteInterval(
  eventDate: string,
  startTime: string,
  endTime: string,
  preparationBufferMinutes = 60,
  postTripBufferMinutes = 45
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
  const effectiveStartMs = startMs - Math.max(0, preparationBufferMinutes) * 60 * 1000;
  const effectiveEndMs = endMs + Math.max(0, postTripBufferMinutes) * 60 * 1000;

  return {
    startMs,
    endMs,
    effectiveStartMs,
    effectiveEndMs,
    durationMinutes,
    isCrossMidnight,
  };
}

export function calcDiffMinutes(laterTime: string, earlierTime: string): number {
  const [lH, lM] = (laterTime || '00:00').split(':').map(Number);
  const [eH, eM] = (earlierTime || '00:00').split(':').map(Number);
  const diff = ((lH || 0) * 60 + (lM || 0)) - ((eH || 0) * 60 + (eM || 0));
  return Math.max(0, diff < 0 ? diff + 1440 : diff);
}

export const carTimeUtils = {
  isValidTimeFormat,
  isValidDateFormat,
  validateCarTimes,
  getEventAbsoluteInterval,
  calcDiffMinutes,
};
