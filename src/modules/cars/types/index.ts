/**
 * Domain Types for Wedding Cars / Wedding Car Rental & Chauffeur Module
 * strictly integrated with Your Day Partner Core Architecture
 */

export type VehicleCategory =
  | 'luxury_sedan'
  | 'premium_sedan'
  | 'suv'
  | 'wedding_classic'
  | 'limousine'
  | 'luxury_van'
  | 'convertible';

export type VehicleStatus = 'available' | 'reserved' | 'maintenance' | 'inactive';

export type DriverStatus = 'available' | 'busy' | 'off_duty' | 'inactive';

export interface MaintenanceWindow {
  id?: string;
  date?: string;
  startTime: string;
  endTime: string;
  reason?: string;
}

export interface Vehicle {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name?: string;               // Display or full name e.g. مرسيدس-مايباخ S680
  brand?: string;              // Alias for make
  make: string;               // e.g. مرسيدس-بنز
  model: string;              // e.g. S-Class Maybach
  year: number;               // e.g. 2024
  color: string;              // e.g. أبيض لؤلؤي
  plateNumber: string;        // e.g. ق هـ ر 1984
  category: VehicleCategory;
  capacity?: number;          // Alias for seats
  seats: number;              // e.g. 4
  description?: string;
  images: string[];
  active: boolean;
  status: VehicleStatus;
  baseHourlyRate: number;     // EGP
  baseTripRate: number;       // EGP
  maintenanceNotes?: string;
  maintenanceDate?: string;
  maintenanceStartTime?: string;
  maintenanceEndTime?: string;
  maintenanceWindows?: MaintenanceWindow[];
  // V2 Extensions
  odometerKm?: number;
  fuelType?: 'gasoline_95' | 'gasoline_92' | 'gasoline_98' | 'electric' | 'hybrid';
  fuelTankCapacityLiters?: number;
  chassisNumberLastDigits?: string;
  trafficLicenseExpiry?: string;
  licenseExpiryDate?: string;
  periodicInspectionExpiry?: string;
  insuranceCompany?: string;
  insurancePolicyNumber?: string;
  insuranceExpiry?: string;
  insuranceExpiryDate?: string;
  purchaseDate?: string;
  purchaseCostEgp?: number;
  operationalStatus?: 'in_garage' | 'dispatched' | 'at_venue' | 'in_maintenance' | 'out_of_service';
  createdAt: string;
  updatedAt?: string;
}

export interface Driver {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;               // e.g. الكابتن محمد رجب
  phone: string;              // e.g. +20 100 123 4567
  licenseInfo: string;        // e.g. رخصة مهنية أولى سارية
  experienceYears: number;    // e.g. 10
  active: boolean;
  status: DriverStatus;
  avatarUrl?: string;
  notes?: string;
  // V2 Extensions
  employeeId?: string;        // Link to canonical Core Employee
  isExternalChauffeur?: boolean;
  licenseCategory?: 'first_class' | 'second_class' | 'third_class' | 'private';
  licenseNumber?: string;
  licenseExpiryDate?: string;
  assignedVehicleId?: string;
  payoutBasis?: 'monthly_salary' | 'per_trip' | 'hourly';
  defaultTripCompensationRate?: number;
  totalTripsCompleted?: number;
  rating?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CarPackage {
  id: string;
  providerId: string;
  businessId: string;
  branchId?: string;
  name: string;
  description: string;
  durationHours: number;
  includedHours: number;
  includedTrips: number;
  vehicleCategory: VehicleCategory;
  driverIncluded: boolean;
  basePrice: number;          // EGP
  includedAddons: string[];
  preparationBufferMinutes: number; // e.g. 60 min for floral prep & wash
  postTripBufferMinutes: number;    // e.g. 45 min for return & cleaning
  active: boolean;
  createdAt: string;
}

export interface CarAddon {
  id: string;
  providerId: string;
  businessId: string;
  name: string;
  description?: string;
  price: number;              // EGP
  category: 'decoration' | 'flowers' | 'service' | 'vip';
  active: boolean;
}

export interface TripStop {
  id?: string;
  locationName?: string;
  order: number;
  location: string;
  arrivalTime?: string;
  notes?: string;
}

export interface CarBookingDetails {
  vehicleId: string;
  vehicleName: string;
  vehiclePlate: string;
  vehicleCategory: VehicleCategory;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  withDriver: boolean;
  packageId?: string;
  packageName?: string;
  pickupLocation: string;
  destinationLocation: string;
  pickupTime: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  preparationBufferMinutes: number;
  postTripBufferMinutes: number;
  preparationStartTime?: string;
  postTripEndTime?: string;
  stops?: TripStop[];
  bridePickupLocation?: string;
  groomPickupLocation?: string;
  venueArrivalLocation?: string;
  returnTrip?: boolean;
  returnTripTime?: string;
  dropoffTime?: string;
  specialInstructions?: string;
  customNotes?: string;
  basePrice: number;
  extraHoursCount: number;
  extraHourRate: number;
  extraHoursPrice: number;
  stopsPrice: number;
  driverFee: number;
  addonsPrice: number;
  selectedAddonIds?: string[];
  selectedAddons?: Array<{ id: string; name: string; price: number; quantity: number }>;
  discountAmount: number;
  pricingSnapshot?: any;
}

export interface CarPricingParams {
  packageId?: string;
  vehicleId?: string;
  withDriver: boolean;
  customBasePrice?: number;
  includedHours?: number;
  actualHours?: number;
  extraHourRate?: number;
  stopsCount?: number;
  stopRate?: number;
  driverFee?: number;
  addonIds?: string[];
  discountAmount?: number;
  taxRate: number;
  isTaxEnabled: boolean;
}

export interface CarPricingResult {
  basePrice: number;
  extraHoursCount: number;
  extraHoursPrice: number;
  stopsPrice: number;
  driverFee: number;
  addonsPrice: number;
  subtotalBeforeDiscount: number;
  discount: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
}

export * from './v2';
