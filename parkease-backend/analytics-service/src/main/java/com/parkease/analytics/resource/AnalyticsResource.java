package com.parkease.analytics.resource;

import com.parkease.analytics.entity.OccupancyLog;
import com.parkease.analytics.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
public class AnalyticsResource {

    private final AnalyticsService service;

    @PostMapping("/log")
    public ResponseEntity<OccupancyLog> log(@RequestBody OccupancyLog log) {
        return ResponseEntity.ok(service.logOccupancy(log));
    }

    @GetMapping("/lot/{lotId}/occupancy-rate")
    public ResponseEntity<?> occupancyRate(@PathVariable Integer lotId) {
        return ResponseEntity.ok(Map.of("occupancyRate", service.getOccupancyRate(lotId)));
    }

    @GetMapping("/lot/{lotId}/by-hour")
    public ResponseEntity<Map<Integer, Double>> byHour(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getOccupancyByHour(lotId));
    }

    @GetMapping("/lot/{lotId}/peak-hours")
    public ResponseEntity<List<Integer>> peakHours(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getPeakHours(lotId));
    }

    @GetMapping("/lot/{lotId}/revenue")
    public ResponseEntity<?> revenue(@PathVariable Integer lotId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(Map.of("revenue", service.getRevenueByLot(lotId, from, to)));
    }

    @GetMapping("/lot/{lotId}/revenue-by-day")
    public ResponseEntity<Map<LocalDate, Double>> revenueByDay(@PathVariable Integer lotId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(service.getRevenueByDay(lotId, from, to));
    }

    @GetMapping("/lot/{lotId}/spot-types")
    public ResponseEntity<Map<String, Long>> spotTypes(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getMostUsedSpotTypes(lotId));
    }

    @GetMapping("/lot/{lotId}/avg-duration")
    public ResponseEntity<?> avgDuration(@PathVariable Integer lotId) {
        return ResponseEntity.ok(Map.of("avgDurationHours", service.getAvgDuration(lotId)));
    }

    @GetMapping("/platform-summary")
    public ResponseEntity<Map<String, Object>> platformSummary() {
        return ResponseEntity.ok(service.getPlatformSummary());
    }

    @GetMapping("/lot/{lotId}/daily-report")
    public ResponseEntity<Map<String, Object>> dailyReport(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.generateDailyReport(lotId));
    }
}
