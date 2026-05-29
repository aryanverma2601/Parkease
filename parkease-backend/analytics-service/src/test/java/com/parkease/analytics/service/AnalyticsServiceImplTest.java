package com.parkease.analytics.service;

import com.parkease.analytics.entity.OccupancyLog;
import com.parkease.analytics.repository.AnalyticsRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link AnalyticsServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AnalyticsService Unit Tests")
class AnalyticsServiceImplTest {

    @Mock private AnalyticsRepository repository;
    @Mock private RestTemplate restTemplate;
    @InjectMocks private AnalyticsServiceImpl service;

    @Test
    @DisplayName("logOccupancy() should default timestamp when null")
    void logOccupancy_defaultsTimestamp() {
        OccupancyLog log = OccupancyLog.builder().lotId(1).occupancyRate(50.0).build();
        when(repository.save(any(OccupancyLog.class))).thenAnswer(inv -> inv.getArgument(0));

        OccupancyLog saved = service.logOccupancy(log);

        assertNotNull(saved.getTimestamp());
    }

    @Test
    @DisplayName("getOccupancyRate() should return repo value, or 0 if null")
    void getOccupancyRate_handlesNull() {
        when(repository.avgOccupancyByLotId(1)).thenReturn(null);
        assertEquals(0.0, service.getOccupancyRate(1));

        when(repository.avgOccupancyByLotId(2)).thenReturn(75.5);
        assertEquals(75.5, service.getOccupancyRate(2));
    }

    @Test
    @DisplayName("getPeakHours() should return top 3 hours by occupancy")
    void peakHours_returnsTop3() {
        // 3 logs at 14:00 (high), 1 at 09:00, 1 at 18:00
        List<OccupancyLog> logs = List.of(
                logAtHour(14, 90.0),
                logAtHour(14, 95.0),
                logAtHour(14, 92.0),
                logAtHour(9, 30.0),
                logAtHour(18, 60.0)
        );
        when(repository.findByLotId(1)).thenReturn(logs);

        List<Integer> peaks = service.getPeakHours(1);

        assertEquals(3, peaks.size());
        assertEquals(14, peaks.get(0), "Hour 14 should be peak");
    }

    @Test
    @DisplayName("generateDailyReport() should include all required keys")
    void dailyReport_hasRequiredKeys() {
        when(repository.findByLotId(any())).thenReturn(List.of());
        when(repository.avgOccupancyByLotId(any())).thenReturn(50.0);
        when(repository.countByLotIdToday(any(), any())).thenReturn(10L);

        Map<String, Object> report = service.generateDailyReport(1);

        assertTrue(report.containsKey("lotId"));
        assertTrue(report.containsKey("date"));
        assertTrue(report.containsKey("occupancyRate"));
        assertTrue(report.containsKey("peakHours"));
    }

    private OccupancyLog logAtHour(int hour, double rate) {
        return OccupancyLog.builder()
                .lotId(1)
                .timestamp(LocalDateTime.now().withHour(hour).withMinute(0))
                .occupancyRate(rate)
                .build();
    }
}
