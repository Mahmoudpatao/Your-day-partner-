/**
 * Date, Time & Availability Interval utilities for Makeup Artists Module
 */

export function isValidDateFormat(dateStr: string): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;
  const d = new Date(dateStr);
  return !isNaN(d.getTime());
}

export function isValidTimeFormat(timeStr: string): boolean {
  if (!timeStr || typeof timeStr !== 'string') return false;
  const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return regex.test(timeStr);
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!isValidTimeFormat(timeStr)) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function calcDiffMinutes(laterTime: string, earlierTime: string): number {
  return parseTimeToMinutes(laterTime) - parseTimeToMinutes(earlierTime);
}

export function validateMakeupTimes(
  eventDate: string,
  startTime: string,
  endTime: string,
  bufferBeforeMinutes = 30,
  bufferAfterMinutes = 30
): { valid: boolean; reason?: string } {
  if (!isValidDateFormat(eventDate)) {
    return { valid: false, reason: 'تنسيق التاريخ غير صحيح (يجب أن يكون بتنسيق YYYY-MM-DD)' };
  }
  if (!isValidTimeFormat(startTime) || !isValidTimeFormat(endTime)) {
    return { valid: false, reason: 'تنسيق الوقت غير صحيح (يجب أن يكون بتنسيق HH:MM)' };
  }

  const startMins = parseTimeToMinutes(startTime);
  const endMins = parseTimeToMinutes(endTime);

  // If start and end are identical, reject zero-length interval
  if (startMins === endMins) {
    return { valid: false, reason: 'وقت نهاية الجلسة لا يمكن أن يكون مطابقاً لوقت البداية (مدة صفرية)' };
  }

  // Cross-midnight intervals (where endMins < startMins, e.g. 22:00 -> 02:00) are valid and span into next day
  const effectiveDurationMins = endMins > startMins ? (endMins - startMins) : ((24 * 60 - startMins) + endMins);
  if (effectiveDurationMins <= 0) {
    return { valid: false, reason: 'مدة الجلسة يجب أن تكون أكبر من صفر' };
  }

  if (bufferBeforeMinutes < 0 || bufferAfterMinutes < 0) {
    return { valid: false, reason: 'الفترات العازلة للتجهيز والتعقيم يجب ألا تكون سالبة' };
  }

  return { valid: true };
}

export interface MakeupAbsoluteInterval {
  eventDate: string;
  nominalStartMs: number;
  nominalEndMs: number;
  effectiveStartMs: number;
  effectiveEndMs: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}

export function getEventAbsoluteInterval(
  eventDate: string,
  startTime: string,
  endTime: string,
  bufferBeforeMinutes = 30,
  bufferAfterMinutes = 30
): MakeupAbsoluteInterval {
  const [startH, startM] = (startTime || '10:00').split(':').map(Number);
  const [endH, endM] = (endTime || '14:00').split(':').map(Number);

  const startTotalMins = startH * 60 + startM;
  const endTotalMins = endH * 60 + endM;
  const crossesMidnight = endTotalMins < startTotalMins;

  const baseDate = new Date(`${eventDate}T00:00:00`);
  const nominalStartMs = baseDate.getTime() + startTotalMins * 60 * 1000;
  // If session crosses midnight, add 24 hours to nominalEndMs
  const midnightOffsetMs = crossesMidnight ? 24 * 60 * 60 * 1000 : 0;
  const nominalEndMs = baseDate.getTime() + endTotalMins * 60 * 1000 + midnightOffsetMs;

  const effectiveStartMs = nominalStartMs - bufferBeforeMinutes * 60 * 1000;
  const effectiveEndMs = nominalEndMs + bufferAfterMinutes * 60 * 1000;

  return {
    eventDate,
    nominalStartMs,
    nominalEndMs,
    effectiveStartMs,
    effectiveEndMs,
    bufferBeforeMinutes,
    bufferAfterMinutes,
  };
}

export function isIntervalOverlapping(
  intervalA: MakeupAbsoluteInterval,
  intervalB: MakeupAbsoluteInterval
): boolean {
  return intervalA.effectiveStartMs < intervalB.effectiveEndMs &&
         intervalB.effectiveStartMs < intervalA.effectiveEndMs;
}

export const makeupTimeUtils = {
  isValidDateFormat,
  isValidTimeFormat,
  parseTimeToMinutes,
  calcDiffMinutes,
  validateMakeupTimes,
  getEventAbsoluteInterval,
  isIntervalOverlapping,
};
