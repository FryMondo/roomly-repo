export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export interface CreateBookingInput {
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export interface Booking {
  id: string;
  code: string;
  hotelId: string;
  hotelName: string;
  roomId: string;
  roomNumber: string;
  roomType: string;
  userId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  pricePerNight: number;
  totalPrice: number;
  currency: 'UAH';
  status: BookingStatus;
  createdAt: string;
}
