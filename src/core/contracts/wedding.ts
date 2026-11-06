/**
 * Your Day Core — Wedding Event Container Contract
 * Represents the central Wedding aggregator uniting all cross-sector vendor bookings
 * (Halls, Dresses, Suits, DJ, Cars, Makeup, Barbers, Flowers, Accessories) under one lifecycle.
 */

import { Wedding, Booking, BusinessType } from '../../types';

export interface WeddingSummary {
  weddingId: string;
  customerId: string;
  groomName: string;
  brideName: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime?: string;
  venueName?: string;
  city: string;
  guestCount?: number;
  budget?: number;
  status: 'upcoming' | 'in_progress' | 'completed' | 'cancelled';
  totalBookingsCount: number;
  totalCommittedAmount: number;
  totalPaidAmount: number;
  sectorBookings: Partial<Record<BusinessType, Booking[]>>;
}

export interface CreateWeddingPayload {
  customerId: string;
  groomName: string;
  brideName: string;
  weddingDate: string;
  weddingTime?: string;
  venueName?: string;
  city: string;
  guestCount?: number;
  budget?: number;
  notes?: string;
}

export interface CoreWeddingContract {
  getWeddingById(weddingId: string): Promise<WeddingSummary | null>;
  getWeddingsByCustomer(customerId: string): Promise<WeddingSummary[]>;
  createWedding(payload: CreateWeddingPayload): Promise<Wedding>;
  updateWedding(weddingId: string, updates: Partial<CreateWeddingPayload>): Promise<Wedding>;
  linkBookingToWedding(weddingId: string, bookingId: string): Promise<void>;
  getWeddingTimeline(weddingId: string): Promise<Array<{
    bookingId: string;
    businessType: BusinessType;
    businessName: string;
    eventDate: string;
    startTime?: string;
    endTime?: string;
    status: string;
  }>>;
}
