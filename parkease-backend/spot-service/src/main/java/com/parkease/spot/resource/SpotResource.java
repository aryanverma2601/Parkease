package com.parkease.spot.resource;

import com.parkease.spot.entity.ParkingSpot;
import com.parkease.spot.service.SpotService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/spots")
@RequiredArgsConstructor
public class SpotResource {

    private final SpotService service;

    @PostMapping
    public ResponseEntity<?> addSpot(@RequestBody ParkingSpot spot) {
        return ResponseEntity.ok(service.addSpot(spot));
    }

    @PostMapping("/bulk")
    public ResponseEntity<List<ParkingSpot>> addBulk(@RequestBody List<ParkingSpot> spots) {
        return ResponseEntity.ok(service.addBulkSpots(spots));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Integer id) {
        return service.getSpotById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/lot/{lotId}")
    public ResponseEntity<List<ParkingSpot>> getByLot(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getSpotsByLot(lotId));
    }

    @GetMapping("/lot/{lotId}/available")
    public ResponseEntity<List<ParkingSpot>> getAvailable(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getAvailableSpots(lotId));
    }

    @GetMapping("/lot/{lotId}/type/{type}")
    public ResponseEntity<List<ParkingSpot>> getByType(@PathVariable Integer lotId, @PathVariable String type) {
        return ResponseEntity.ok(service.getByTypeAndLot(lotId, type));
    }

    @GetMapping("/lot/{lotId}/count")
    public ResponseEntity<?> countAvailable(@PathVariable Integer lotId) {
        return ResponseEntity.ok(Map.of("availableCount", service.countAvailable(lotId)));
    }

    @PutMapping("/{id}/occupy")
    public ResponseEntity<?> occupy(@PathVariable Integer id) {
        service.occupySpot(id);
        return ResponseEntity.ok(Map.of("message", "Spot occupied"));
    }

    @PutMapping("/{id}/reserve")
    public ResponseEntity<?> reserve(@PathVariable Integer id) {
        try {
            service.reserveSpot(id);
            return ResponseEntity.ok(Map.of("message", "Spot reserved"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/release")
    public ResponseEntity<?> release(@PathVariable Integer id) {
        service.releaseSpot(id);
        return ResponseEntity.ok(Map.of("message", "Spot released"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateSpot(@PathVariable Integer id, @RequestBody ParkingSpot spot) {
        try {
            return ResponseEntity.ok(service.updateSpot(id, spot));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSpot(@PathVariable Integer id) {
        service.deleteSpot(id);
        return ResponseEntity.ok(Map.of("message", "Spot deleted"));
    }
}
