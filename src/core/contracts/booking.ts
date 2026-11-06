/**
 * Your Day Core — Booking Lifecycle Contract
 * Governs formal booking requests from clients, provider review/acceptance,
 * sector-specific details snapshots, and status state machine invariants.
 */

import {
  Booking,
  BookingStatus,
  PaymentStatus,
  BusinessType,
  HallBookingDetails,
} from '../../types';
import { DressBookingDetails } from '../../modules/dresses/types';
import { SuitBookingDetails } from '../../modules/suits/types';
import { DJBookingDetails } from '../../modules/dj/types';
import { CarBookingDetails } from '../../modules/cars/types';
import { MakeupBookingDetails } from '../../modules/makeup/types';
import { BarberBookingDetails } from '../../modules/barber/types';
import { FlowerBookingDetails } from '../../modules/flowers/types';
import { AccessoryBookingDetails } from '../../modules/accessories/types';

export interface CreateBookingRequestPayload {
  customerId: string;
  weddingId?: string;
  businessId: string;
  branchId?: string;
  serviceIds: string[];
  productIds?: string[];
  eventDate: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  notes?: string;
  depositAmount?: number;
  totalAmount?: number;
  hallDetails?: HallBookingDetails;
  dressDetails?: DressBookingDetails;
  suitDetails?: SuitBookingDetails;
  djDetails?: DJBookingDetails;
  carDetails?: CarBookingDetails;
  makeupDetails?: MakeupBookingDetails;
  barberDetails?: BarberBookingDetails;
  flowerDetails?: FlowerBookingDetails;
  accessoryDetails?: AccessoryBookingDetails;
  idempotencyKey?: string;
}

export interface BookingStatusTransitionPayload {
  bookingId: string;
  newStatus: BookingStatus;
  actorId: string;
  actorType: 'customer' | 'provider' | 'platform_admin';
  reason?: string;
}

export interface CoreBookingContract {
  createBookingRequest(payload: CreateBookingRequestPayload): Promise<Booking>;
  getBookingById(bookingId: string): Promise<Booking | null>;
  getBookingsByCustomer(customerId: string): Promise<Booking[]>;
  getBookingsByWedding(weddingId: string): Promise<Booking[]>;
  getBookingsByBusiness(businessId: string, branchId?: string): Promise<Booking[]>;
  transitionBookingStatus(payload: BookingStatusTransitionPayload): Promise<Booking>;
  cancelBooking(bookingId: string, reason: string, actorId: string): Promise<Booking>;
}
