package com.parkease.analytics.service;

import com.parkease.analytics.entity.OccupancyLog;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface AnalyticsService {
    OccupancyLog logOccupancy(OccupancyLog log);
    double getOccupancyRate(Integer lotId);
    Map<Integer, Double> getOccupancyByHour(Integer lotId);
    List<Integer> getPeakHours(Integer lotId);
    double getRevenueByLot(Integer lotId, LocalDate from, LocalDate to);
    Map<LocalDate, Double> getRevenueByDay(Integer lotId, LocalDate from, LocalDate to);
    Map<String, Long> getMostUsedSpotTypes(Integer lotId);
    double getAvgDuration(Integer lotId);
    Map<String, Object> getPlatformSummary();
    Map<String, Object> generateDailyReport(Integer lotId);
}
