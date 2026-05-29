package com.parkease.booking.service;

import com.parkease.booking.entity.Booking;
import com.parkease.booking.repository.BookingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link BookingServiceImpl}.
 * Covers booking creation, check-in / check-out, fare calculation,
 * cancellation, and validation rules.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("BookingService Unit Tests")
class BookingServiceImplTest {

    @Mock private BookingRepository bookingRepository;
    @Mock private RestTemplate restTemplate;

    @InjectMocks private BookingServiceImpl bookingService;

    private Booking sampleBooking;

    @BeforeEach
    void setUp() {
        // Inject URL fields normally read from application.properties
        ReflectionTestUtils.setField(bookingService, "spotServiceUrl", "http://localhost:8083");
        ReflectionTestUtils.setField(bookingService, "lotServiceUrl", "http://localhost:8082");

        // Default RestTemplate.put to no-op so inter-service calls don't fail in tests
        lenient().doNothing().when(restTemplate).put(anyString(), any());

        sampleBooking = Booking.builder()
                .bookingId(1)
                .userId(1)
                .lotId(1)
                .spotId(1)
                .vehiclePlate("UP85AB1234")
                .vehicleType("FOUR_WHEELER")
                .bookingType(Booking.BookingType.PRE_BOOKING)
                .startTime(LocalDateTime.now().plusMinutes(30))
                .endTime(LocalDateTime.now().plusHours(2))
                .status(Booking.BookingStatus.RESERVED)
                .createdAt(LocalDateTime.now())
                .build();
    }

    @Test
    @DisplayName("createBooking() should persist booking with RESERVED status")
    void createBooking_persistsAsReserved() {
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setBookingId(1);
            return b;
        });

        Booking input = Booking.builder()
                .userId(1).lotId(1).spotId(1)
                .vehiclePlate("UP85AB1234")
                .vehicleType("FOUR_WHEELER")
                .bookingType(Booking.BookingType.PRE_BOOKING)
                .startTime(LocalDateTime.now().plusMinutes(30))
                .endTime(LocalDateTime.now().plusHours(2))
                .build();

        Booking result = bookingService.createBooking(input);

        assertEquals(Booking.BookingStatus.RESERVED, result.getStatus());
        verify(bookingRepository).save(any(Booking.class));
    }

    @Test
    @DisplayName("getBookingById() should return booking when found")
    void getBookingById_returnsBooking() {
        when(bookingRepository.findByBookingId(1)).thenReturn(Optional.of(sampleBooking));
        Optional<Booking> result = bookingService.getBookingById(1);
        assertTrue(result.isPresent());
        assertEquals("UP85AB1234", result.get().getVehiclePlate());
    }

    @Test
    @DisplayName("getBookingHistory() should return user bookings sorted by repo")
    void getBookingHistory_returnsUserBookings() {
        when(bookingRepository.findByUserIdOrderByCreatedAtDesc(1))
                .thenReturn(List.of(sampleBooking));
        List<Booking> result = bookingService.getBookingHistory(1);
        assertEquals(1, result.size());
    }

    @Test
    @DisplayName("checkIn() should move RESERVED booking to ACTIVE and stamp time")
    void checkIn_setsActiveAndTimestamp() {
        when(bookingRepository.findByBookingId(1)).thenReturn(Optional.of(sampleBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        Booking result = bookingService.checkIn(1);

        assertEquals(Booking.BookingStatus.ACTIVE, result.getStatus());
        assertNotNull(result.getCheckInTime());
    }

    @Test
    @DisplayName("checkIn() should reject when booking is not in RESERVED status")
    void checkIn_rejects_whenNotReserved() {
        sampleBooking.setStatus(Booking.BookingStatus.COMPLETED);
        when(bookingRepository.findByBookingId(1)).thenReturn(Optional.of(sampleBooking));

        assertThrows(RuntimeException.class, () -> bookingService.checkIn(1));
    }

    @Test
    @DisplayName("checkOut() should compute total amount and mark COMPLETED")
    void checkOut_computesAmountAndCompletes() {
        sampleBooking.setStatus(Booking.BookingStatus.ACTIVE);
        sampleBooking.setCheckInTime(LocalDateTime.now().minusHours(2));
        when(bookingRepository.findByBookingId(1)).thenReturn(Optional.of(sampleBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        Booking result = bookingService.checkOut(1);

        assertEquals(Booking.BookingStatus.COMPLETED, result.getStatus());
        assertNotNull(result.getCheckOutTime());
        assertNotNull(result.getTotalAmount());
        assertTrue(result.getTotalAmount() > 0, "Amount should be > 0 for a 2-hour booking");
    }

    @Test
    @DisplayName("cancelBooking() should set status to CANCELLED")
    void cancelBooking_setsCancelled() {
        when(bookingRepository.findByBookingId(1)).thenReturn(Optional.of(sampleBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        bookingService.cancelBooking(1);

        verify(bookingRepository).save(argThat(b -> b.getStatus() == Booking.BookingStatus.CANCELLED));
    }

    @Test
    @DisplayName("getBookingsByLot() should delegate to repository")
    void getBookingsByLot_delegates() {
        when(bookingRepository.findByLotId(1)).thenReturn(List.of(sampleBooking));
        assertEquals(1, bookingService.getBookingsByLot(1).size());
    }
}
