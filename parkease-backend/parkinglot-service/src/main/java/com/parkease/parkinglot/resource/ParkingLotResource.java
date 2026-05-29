package com.parkease.parkinglot.resource;

import com.parkease.parkinglot.entity.ParkingLot;
import com.parkease.parkinglot.service.ParkingLotService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/lots")
@RequiredArgsConstructor
public class ParkingLotResource {

    private final ParkingLotService service;

    @PostMapping
    public ResponseEntity<?> createLot(@RequestBody ParkingLot lot) {
        try {
            return ResponseEntity.ok(service.createLot(lot));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getLotById(@PathVariable Integer id) {
        return service.getLotById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/city/{city}")
    public ResponseEntity<List<ParkingLot>> getLotsByCity(@PathVariable String city) {
        return ResponseEntity.ok(service.getLotsByCity(city));
    }

    @GetMapping("/nearby")
    public ResponseEntity<List<ParkingLot>> getNearby(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5.0") double radius) {
        return ResponseEntity.ok(service.getNearbyLots(lat, lng, radius));
    }

    @GetMapping("/manager/{managerId}")
    public ResponseEntity<List<ParkingLot>> getByManager(@PathVariable Integer managerId) {
        return ResponseEntity.ok(service.getLotsByManager(managerId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<ParkingLot>> search(@RequestParam String q) {
        return ResponseEntity.ok(service.searchLots(q));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<ParkingLot>> getPending() {
        return ResponseEntity.ok(service.getPendingLots());
    }

    @GetMapping
    public ResponseEntity<List<ParkingLot>> getAll() {
        return ResponseEntity.ok(service.getAllLots());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateLot(@PathVariable Integer id, @RequestBody ParkingLot lot) {
        try {
            return ResponseEntity.ok(service.updateLot(id, lot));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/toggle")
    public ResponseEntity<?> toggleOpen(@PathVariable Integer id) {
        service.toggleOpen(id);
        return ResponseEntity.ok(Map.of("message", "Lot status toggled"));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveLot(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(service.approveLot(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteLot(@PathVariable Integer id) {
        service.deleteLot(id);
        return ResponseEntity.ok(Map.of("message", "Lot deleted"));
    }

    @PutMapping("/{id}/decrement")
    public ResponseEntity<?> decrementAvailable(@PathVariable Integer id) {
        service.decrementAvailable(id);
        return ResponseEntity.ok(Map.of("message", "Available count decremented"));
    }

    @PutMapping("/{id}/increment")
    public ResponseEntity<?> incrementAvailable(@PathVariable Integer id) {
        service.incrementAvailable(id);
        return ResponseEntity.ok(Map.of("message", "Available count incremented"));
    }
}
