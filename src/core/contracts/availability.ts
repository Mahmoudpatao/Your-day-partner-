/**
 * Your Day Core — Availability & Slot Collision Contract
 * Provides cross-sector availability queries and collision detection rules
 * to prevent double-booking across Wedding Halls, Cars, DJ, Makeups, Barbers, and Attire.
 */

import { BusinessType } from '../../types';

export interface SlotAvailabilityQuery {
  businessId: string;
  branchId?: string;
  businessType: BusinessType;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string;   // HH:mm
  targetItemId?: string; // specific carId, hallId, stylistId, or attire sku
}

export interface SlotAvailabilityResult {
  isAvailable: boolean;
  businessId: string;
  businessType: BusinessType;
  date: string;
  timeSlot?: {
    startTime: string;
    endTime: string;
  };
  conflictReason?: string;
  conflictingBookingId?: string;
  alternativeSlots?: Array<{
    date: string;
    startTime: string;
    endTime: string;
  }>;
}

export interface CoreAvailabilityContract {
  checkSlotAvailability(query: SlotAvailabilityQuery): Promise<SlotAvailabilityResult>;
  getAvailableDates(
    businessId: string,
    month: string // YYYY-MM
  ): Promise<string[]>; // list of available dates in YYYY-MM-DD
  validateBookingRequestTimes(
    businessType: BusinessType,
    date: string,
    startTime?: string,
    endTime?: string
  ): { isValid: boolean; error?: string };
}
