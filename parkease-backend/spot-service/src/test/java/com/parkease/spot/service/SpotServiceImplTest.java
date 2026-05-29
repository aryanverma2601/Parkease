package com.parkease.spot.service;

import com.parkease.spot.entity.ParkingSpot;
import com.parkease.spot.repository.SpotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link SpotServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SpotService Unit Tests")
class SpotServiceImplTest {

    @Mock private SpotRepository repository;
    @InjectMocks private SpotServiceImpl service;

    private ParkingSpot sampleSpot;

    @BeforeEach
    void setUp() {
        sampleSpot = ParkingSpot.builder()
                .spotId(1)
                .lotId(1)
                .spotNumber("A1")
                .floor(1)
                .spotType(ParkingSpot.SpotType.STANDARD)
                .vehicleType(ParkingSpot.VehicleType.FOUR_WHEELER)
                .status(ParkingSpot.SpotStatus.AVAILABLE)
                .pricePerHour(50.0)
                .build();
    }

    @Test
    @DisplayName("addSpot() should persist a new spot")
    void addSpot_persistsSpot() {
        ParkingSpot input = ParkingSpot.builder()
                .lotId(1).spotNumber("B1").floor(1)
                .spotType(ParkingSpot.SpotType.COMPACT)
                .vehicleType(ParkingSpot.VehicleType.FOUR_WHEELER)
                .pricePerHour(40.0)
                .build();

        when(repository.save(any(ParkingSpot.class))).thenAnswer(inv -> inv.getArgument(0));

        ParkingSpot result = service.addSpot(input);

        assertNotNull(result);
        verify(repository).save(input);
    }

    @Test
    @DisplayName("reserveSpot() should fail if spot is not AVAILABLE")
    void reserveSpot_failsIfNotAvailable() {
        sampleSpot.setStatus(ParkingSpot.SpotStatus.OCCUPIED);
        when(repository.findBySpotId(1)).thenReturn(Optional.of(sampleSpot));

        assertThrows(RuntimeException.class, () -> service.reserveSpot(1));
    }

    @Test
    @DisplayName("reserveSpot() should set status to RESERVED when AVAILABLE")
    void reserveSpot_setsReserved() {
        when(repository.findBySpotId(1)).thenReturn(Optional.of(sampleSpot));
        when(repository.save(any(ParkingSpot.class))).thenAnswer(inv -> inv.getArgument(0));

        service.reserveSpot(1);

        verify(repository).save(argThat(s -> s.getStatus() == ParkingSpot.SpotStatus.RESERVED));
    }

    @Test
    @DisplayName("occupySpot() should move RESERVED → OCCUPIED")
    void occupySpot_movesToOccupied() {
        sampleSpot.setStatus(ParkingSpot.SpotStatus.RESERVED);
        when(repository.findBySpotId(1)).thenReturn(Optional.of(sampleSpot));
        when(repository.save(any(ParkingSpot.class))).thenAnswer(inv -> inv.getArgument(0));

        service.occupySpot(1);

        verify(repository).save(argThat(s -> s.getStatus() == ParkingSpot.SpotStatus.OCCUPIED));
    }

    @Test
    @DisplayName("releaseSpot() should return spot to AVAILABLE")
    void releaseSpot_returnsAvailable() {
        sampleSpot.setStatus(ParkingSpot.SpotStatus.OCCUPIED);
        when(repository.findBySpotId(1)).thenReturn(Optional.of(sampleSpot));
        when(repository.save(any(ParkingSpot.class))).thenAnswer(inv -> inv.getArgument(0));

        service.releaseSpot(1);

        verify(repository).save(argThat(s -> s.getStatus() == ParkingSpot.SpotStatus.AVAILABLE));
    }

    @Test
    @DisplayName("getAvailableSpots() should call repository's AVAILABLE filter")
    void getAvailable_callsRepoFilter() {
        when(repository.findByLotIdAndStatus(1, ParkingSpot.SpotStatus.AVAILABLE))
                .thenReturn(List.of(sampleSpot));
        List<ParkingSpot> result = service.getAvailableSpots(1);
        assertEquals(1, result.size());
    }

    @Test
    @DisplayName("addBulkSpots() should save all provided spots")
    void addBulkSpots_savesAll() {
        List<ParkingSpot> spots = List.of(sampleSpot, sampleSpot);
        when(repository.saveAll(anyList())).thenReturn(spots);

        List<ParkingSpot> result = service.addBulkSpots(spots);
        assertEquals(2, result.size());
    }
}
