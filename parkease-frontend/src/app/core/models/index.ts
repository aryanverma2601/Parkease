export interface User {
  userId?: number;
  fullName: string;
  email: string;
  passwordHash?: string;
  phone?: string;
  role: 'DRIVER' | 'MANAGER' | 'ADMIN';
  vehiclePlate?: string;
  isActive?: boolean;
  isEmailVerified?: boolean;
  profilePicUrl?: string;
}

export interface Vehicle {
  vehicleId?: number;
  ownerId: number;
  licensePlate: string;
  make?: string;
  model?: string;
  color?: string;
  vehicleType: 'TWO_WHEELER' | 'FOUR_WHEELER' | 'HEAVY';
  isEV?: boolean;
  EV?: boolean;
}

export interface ParkingLot {
  lotId?: number;
  name: string;
  address: string;
  city: string;
  latitude?: number;
  longitude?: number;
  totalSpots: number;
  availableSpots?: number;
  managerId: number;
  isOpen?: boolean;
  isApproved?: boolean;
  openTime?: string;
  closeTime?: string;
  imageUrl?: string;
  description?: string;
}

export interface ParkingSpot {
  spotId?: number;
  lotId: number;
  spotNumber: string;
  floor?: number;
  spotType: 'COMPACT' | 'STANDARD' | 'LARGE' | 'MOTORBIKE' | 'EV';
  vehicleType: 'TWO_WHEELER' | 'FOUR_WHEELER' | 'HEAVY';
  status?: 'AVAILABLE' | 'RESERVED' | 'OCCUPIED';
  isHandicapped?: boolean;
  isEVCharging?: boolean;
  EVCharging?: boolean;
  pricePerHour: number;
}

export interface Booking {
  bookingId?: number;
  userId: number;
  lotId: number;
  spotId: number;
  vehiclePlate?: string;
  vehicleType?: string;
  bookingType: 'PRE_BOOKING' | 'WALK_IN';
  startTime: string;
  endTime: string;
  checkInTime?: string;
  checkOutTime?: string;
  status?: 'RESERVED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  totalAmount?: number;
  createdAt?: string;
}

export interface Payment {
  paymentId?: number;
  bookingId: number;
  userId: number;
  amount: number;
  status?: 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED';
  mode: 'CARD' | 'UPI' | 'WALLET' | 'CASH';
  transactionId?: string;
  gatewayProvider?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  currency?: string;
  paidAt?: string;
  description?: string;
}

export interface Notification {
  notificationId?: number;
  recipientId: number;
  type: 'BOOKING' | 'CHECKIN' | 'EXPIRY' | 'CHECKOUT' | 'PAYMENT' | 'PROMO' | 'SYSTEM';
  title: string;
  message: string;
  channel?: 'APP' | 'EMAIL' | 'SMS';
  relatedId?: number;
  relatedType?: string;
  isRead?: boolean;
  sentAt?: string;
}

export interface AuthResponse {
  token: string;
  type: string;
}
