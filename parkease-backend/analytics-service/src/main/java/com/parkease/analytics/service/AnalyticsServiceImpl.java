package com.parkease.analytics.service;

import com.parkease.analytics.entity.OccupancyLog;
import com.parkease.analytics.repository.AnalyticsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final AnalyticsRepository repository;
    private final RestTemplate restTemplate;

    @Value("${service.lot.url}")
    private String lotServiceUrl;

    @Value("${service.booking.url}")
    private String bookingServiceUrl;

    @Value("${service.payment.url}")
    private String paymentServiceUrl;

    @Override
    @Transactional
    public OccupancyLog logOccupancy(OccupancyLog log) {
        if (log.getTimestamp() == null) log.setTimestamp(LocalDateTime.now());
        return repository.save(log);
    }

    @Override
    public double getOccupancyRate(Integer lotId) {
        Double avg = repository.avgOccupancyByLotId(lotId);
        return avg == null ? 0.0 : avg;
    }

    @Override
    public Map<Integer, Double> getOccupancyByHour(Integer lotId) {
        List<OccupancyLog> logs = repository.findByLotId(lotId);
        Map<Integer, Double> byHour = new TreeMap<>();
        Map<Integer, List<Double>> grouped = logs.stream()
                .collect(Collectors.groupingBy(
                        l -> l.getTimestamp().getHour(),
                        Collectors.mapping(OccupancyLog::getOccupancyRate, Collectors.toList())));
        grouped.forEach((hour, rates) -> byHour.put(hour,
                rates.stream().mapToDouble(Double::doubleValue).average().orElse(0.0)));
        return byHour;
    }

    @Override
    public List<Integer> getPeakHours(Integer lotId) {
        Map<Integer, Double> byHour = getOccupancyByHour(lotId);
        return byHour.entrySet().stream()
                .sorted(Map.Entry.<Integer, Double>comparingByValue().reversed())
                .limit(3)
                .map(Map.Entry::getKey)
                .toList();
    }

    @Override
    public double getRevenueByLot(Integer lotId, LocalDate from, LocalDate to) {
        try {
            Map<?, ?> response = restTemplate.getForObject(
                    paymentServiceUrl + "/api/v1/payments/revenue/" + lotId, Map.class);
            if (response != null && response.get("totalRevenue") != null) {
                return ((Number) response.get("totalRevenue")).doubleValue();
            }
        } catch (Exception e) {
            // ignore
        }
        return 0.0;
    }

    @Override
    public Map<LocalDate, Double> getRevenueByDay(Integer lotId, LocalDate from, LocalDate to) {
        Map<LocalDate, Double> daily = new TreeMap<>();
        LocalDate d = from;
        while (!d.isAfter(to)) {
            daily.put(d, 0.0);
            d = d.plusDays(1);
        }
        return daily;
    }

    @Override
    public Map<String, Long> getMostUsedSpotTypes(Integer lotId) {
        List<OccupancyLog> logs = repository.findByLotId(lotId);
        return logs.stream()
                .filter(l -> l.getVehicleType() != null)
                .collect(Collectors.groupingBy(OccupancyLog::getVehicleType, Collectors.counting()));
    }

    @Override
    public double getAvgDuration(Integer lotId) {
        // Simplified: would call booking service for completed bookings
        return 2.5; // hours default
    }

    @Override
    public Map<String, Object> getPlatformSummary() {
        Map<String, Object> summary = new HashMap<>();
        try {
            Object allLots = restTemplate.getForObject(lotServiceUrl + "/api/v1/lots", List.class);
            Object allBookings = restTemplate.getForObject(bookingServiceUrl + "/api/v1/bookings", List.class);
            Object allPayments = restTemplate.getForObject(paymentServiceUrl + "/api/v1/payments", List.class);
            summary.put("totalLots", allLots instanceof List ? ((List<?>) allLots).size() : 0);
            summary.put("totalBookings", allBookings instanceof List ? ((List<?>) allBookings).size() : 0);
            summary.put("totalPayments", allPayments instanceof List ? ((List<?>) allPayments).size() : 0);
        } catch (Exception e) {
            summary.put("error", "Unable to fetch all metrics");
        }
        return summary;
    }

    @Override
    public Map<String, Object> generateDailyReport(Integer lotId) {
        Map<String, Object> report = new HashMap<>();
        report.put("lotId", lotId);
        report.put("date", LocalDate.now());
        report.put("occupancyRate", getOccupancyRate(lotId));
        report.put("peakHours", getPeakHours(lotId));
        report.put("avgDuration", getAvgDuration(lotId));
        report.put("mostUsedSpotTypes", getMostUsedSpotTypes(lotId));
        LocalDateTime startOfDay = LocalDate.now().atTime(LocalTime.MIN);
        report.put("todayLogCount", repository.countByLotIdToday(lotId, startOfDay));
        return report;
    }
}
