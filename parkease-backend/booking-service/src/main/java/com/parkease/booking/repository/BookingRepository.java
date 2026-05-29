package com.parkease.booking.repository;

import com.parkease.booking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Integer> {
    List<Booking> findByUserId(Integer userId);
    List<Booking> findByLotId(Integer lotId);
    List<Booking> findBySpotId(Integer spotId);
    List<Booking> findByStatus(Booking.BookingStatus status);
    Optional<Booking> findByBookingId(Integer bookingId);
    Optional<Booking> findFirstBySpotIdAndStatus(Integer spotId, Booking.BookingStatus status);
    List<Booking> findByVehiclePlate(String vehiclePlate);
    long countByLotIdAndStatus(Integer lotId, Booking.BookingStatus status);
    List<Booking> findByStatusAndEndTimeBefore(Booking.BookingStatus status, LocalDateTime time);
    List<Booking> findByStatusAndEndTimeBetween(Booking.BookingStatus status, LocalDateTime from, LocalDateTime to);
    List<Booking> findByUserIdOrderByCreatedAtDesc(Integer userId);
}
