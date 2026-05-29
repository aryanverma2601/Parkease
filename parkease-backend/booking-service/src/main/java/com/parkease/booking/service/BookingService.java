package com.parkease.booking.service;

import com.parkease.booking.entity.Booking;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BookingService {
    Booking createBooking(Booking booking);
    Optional<Booking> getBookingById(Integer bookingId);
    List<Booking> getBookingsByUser(Integer userId);
    List<Booking> getBookingsByLot(Integer lotId);
    List<Booking> getActiveBookings(Integer lotId);
    void cancelBooking(Integer bookingId);
    Booking checkIn(Integer bookingId);
    Booking checkOut(Integer bookingId);
    Booking extendBooking(Integer bookingId, LocalDateTime newEndTime);
    double calculateAmount(Integer bookingId);
    List<Booking> getBookingHistory(Integer userId);
    List<Booking> getAllBookings();
}
