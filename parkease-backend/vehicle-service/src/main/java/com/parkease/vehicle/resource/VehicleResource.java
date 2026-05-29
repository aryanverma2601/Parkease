package com.parkease.vehicle.resource;

import com.parkease.vehicle.entity.Vehicle;
import com.parkease.vehicle.service.VehicleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/vehicles")
@RequiredArgsConstructor
public class VehicleResource {

    private final VehicleService service;

    @PostMapping
    public ResponseEntity<?> register(@RequestBody Vehicle vehicle) {
        try {
            return ResponseEntity.ok(service.registerVehicle(vehicle));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Integer id) {
        return service.getVehicleById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<List<Vehicle>> getByOwner(@PathVariable Integer ownerId) {
        return ResponseEntity.ok(service.getVehiclesByOwner(ownerId));
    }

    @GetMapping("/plate/{plate}")
    public ResponseEntity<?> getByPlate(@PathVariable String plate) {
        return service.getByLicensePlate(plate)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping
    public ResponseEntity<List<Vehicle>> getAll() {
        return ResponseEntity.ok(service.getAllVehicles());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Integer id, @RequestBody Vehicle vehicle) {
        try {
            return ResponseEntity.ok(service.updateVehicle(id, vehicle));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        service.deleteVehicle(id);
        return ResponseEntity.ok(Map.of("message", "Vehicle deleted"));
    }

    @GetMapping("/{id}/type")
    public ResponseEntity<?> getType(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(Map.of("type", service.getVehicleType(id)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/isEV")
    public ResponseEntity<?> isEV(@PathVariable Integer id) {
        return ResponseEntity.ok(Map.of("isEV", service.isEVVehicle(id)));
    }
}
