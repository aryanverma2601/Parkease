package com.parkease.parkinglot.service;

import com.parkease.parkinglot.entity.ParkingLot;
import com.parkease.parkinglot.repository.ParkingLotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link ParkingLotServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ParkingLotService Unit Tests")
class ParkingLotServiceImplTest {

    @Mock private ParkingLotRepository repository;
    @InjectMocks private ParkingLotServiceImpl service;

    private ParkingLot sampleLot;

    @BeforeEach
    void setUp() {
        sampleLot = ParkingLot.builder()
                .lotId(1)
                .name("Central Mall")
                .address("MG Road")
                .city("Mathura")
                .latitude(27.4924)
                .longitude(77.6737)
                .totalSpots(50)
                .availableSpots(50)
                .managerId(2)
                .openTime(LocalTime.of(6, 0))
                .closeTime(LocalTime.of(23, 0))
                .build();
        // Lombok generates setOpen / setApproved for is-prefixed boolean fields
        sampleLot.setOpen(true);
        sampleLot.setApproved(false);
    }

    @Test
    @DisplayName("createLot() should save with isApproved=false (pending admin)")
    void createLot_persistsAsPending() {
        ParkingLot input = ParkingLot.builder()
                .name("New Lot").city("Mathura").address("Some Road")
                .totalSpots(20).managerId(2).build();

        when(repository.save(any(ParkingLot.class))).thenAnswer(inv -> {
            ParkingLot l = inv.getArgument(0);
            l.setLotId(2);
            return l;
        });

        ParkingLot result = service.createLot(input);

        assertFalse(result.isApproved(), "Newly created lots must await approval");
        assertEquals(20, result.getAvailableSpots(), "available should default to total");
    }

    @Test
    @DisplayName("getLotsByCity() should delegate to repository")
    void getLotsByCity_delegates() {
        when(repository.findByCityIgnoreCaseAndIsApprovedTrue("Mathura")).thenReturn(List.of(sampleLot));
        assertEquals(1, service.getLotsByCity("Mathura").size());
    }

    @Test
    @DisplayName("getNearbyLots() should use Haversine query")
    void getNearby_usesHaversine() {
        when(repository.findNearby(anyDouble(), anyDouble(), anyDouble()))
                .thenReturn(List.of(sampleLot));
        List<ParkingLot> result = service.getNearbyLots(27.49, 77.67, 5.0);
        assertEquals(1, result.size());
        verify(repository).findNearby(27.49, 77.67, 5.0);
    }

    @Test
    @DisplayName("approveLot() should set isApproved=true")
    void approveLot_setsApproved() {
        when(repository.findByLotId(1)).thenReturn(Optional.of(sampleLot));
        when(repository.save(any(ParkingLot.class))).thenAnswer(inv -> inv.getArgument(0));

        ParkingLot result = service.approveLot(1);

        assertTrue(result.isApproved());
    }

    @Test
    @DisplayName("toggleOpen() should flip the isOpen flag")
    void toggleOpen_flipsFlag() {
        when(repository.findByLotId(1)).thenReturn(Optional.of(sampleLot));
        when(repository.save(any(ParkingLot.class))).thenAnswer(inv -> inv.getArgument(0));

        boolean wasOpen = sampleLot.isOpen();
        service.toggleOpen(1);

        verify(repository).save(argThat(l -> l.isOpen() != wasOpen));
    }

    @Test
    @DisplayName("getPendingLots() should return only unapproved lots")
    void getPendingLots_returnsPending() {
        when(repository.findByIsApprovedFalse()).thenReturn(List.of(sampleLot));
        assertEquals(1, service.getPendingLots().size());
    }
}
