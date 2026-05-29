package com.parkease.vehicle.service;

import com.parkease.vehicle.entity.Vehicle;
import com.parkease.vehicle.repository.VehicleRepository;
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
 * Unit tests for {@link VehicleServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("VehicleService Unit Tests")
class VehicleServiceImplTest {

    @Mock private VehicleRepository repository;
    @InjectMocks private VehicleServiceImpl service;

    private Vehicle sampleVehicle;

    @BeforeEach
    void setUp() {
        sampleVehicle = Vehicle.builder()
                .vehicleId(1)
                .ownerId(1)
                .licensePlate("UP85AB1234")
                .make("Maruti")
                .model("Swift")
                .color("White")
                .vehicleType(Vehicle.VehicleType.FOUR_WHEELER)
                .build();
        // Lombok's setters for `private boolean isX` are setX()
        sampleVehicle.setEV(false);
        sampleVehicle.setActive(true);
    }

    @Test
    @DisplayName("registerVehicle() should save a new vehicle when plate is unique")
    void register_savesWhenUnique() {
        when(repository.existsByLicensePlate("UP85AB1234")).thenReturn(false);
        when(repository.save(any(Vehicle.class))).thenReturn(sampleVehicle);

        Vehicle result = service.registerVehicle(sampleVehicle);

        assertNotNull(result);
        assertEquals("UP85AB1234", result.getLicensePlate());
        verify(repository).save(sampleVehicle);
    }

    @Test
    @DisplayName("registerVehicle() should throw on duplicate plate")
    void register_throwsOnDuplicatePlate() {
        when(repository.existsByLicensePlate("UP85AB1234")).thenReturn(true);

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> service.registerVehicle(sampleVehicle));
        assertTrue(ex.getMessage().contains("already registered"));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("getVehiclesByOwner() should return all vehicles for a user")
    void getByOwner_returnsList() {
        when(repository.findByOwnerId(1)).thenReturn(List.of(sampleVehicle));
        List<Vehicle> result = service.getVehiclesByOwner(1);
        assertEquals(1, result.size());
    }

    @Test
    @DisplayName("getByLicensePlate() should look up by exact plate")
    void getByPlate_returnsVehicle() {
        when(repository.findByLicensePlate("UP85AB1234")).thenReturn(Optional.of(sampleVehicle));
        Optional<Vehicle> result = service.getByLicensePlate("UP85AB1234");
        assertTrue(result.isPresent());
    }

    @Test
    @DisplayName("getVehicleType() should return the type for a given vehicleId")
    void getVehicleType_returnsType() {
        when(repository.findByVehicleId(1)).thenReturn(Optional.of(sampleVehicle));
        assertEquals("FOUR_WHEELER", service.getVehicleType(1));
    }

    @Test
    @DisplayName("isEVVehicle() should return false for non-EV")
    void isEV_returnsFalse() {
        when(repository.findByVehicleId(1)).thenReturn(Optional.of(sampleVehicle));
        assertFalse(service.isEVVehicle(1));
    }

    @Test
    @DisplayName("isEVVehicle() should return true for EV")
    void isEV_returnsTrue() {
        sampleVehicle.setEV(true);
        when(repository.findByVehicleId(1)).thenReturn(Optional.of(sampleVehicle));
        assertTrue(service.isEVVehicle(1));
    }

    @Test
    @DisplayName("updateVehicle() should patch only non-null fields")
    void update_patchesNonNull() {
        Vehicle patch = new Vehicle();
        patch.setColor("Red");
        when(repository.findByVehicleId(1)).thenReturn(Optional.of(sampleVehicle));
        when(repository.save(any(Vehicle.class))).thenAnswer(inv -> inv.getArgument(0));

        Vehicle result = service.updateVehicle(1, patch);

        assertEquals("Red", result.getColor());
        // Other fields preserved
        assertEquals("Swift", result.getModel());
    }
}
