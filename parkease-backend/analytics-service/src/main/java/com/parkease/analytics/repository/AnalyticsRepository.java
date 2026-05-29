package com.parkease.analytics.repository;

import com.parkease.analytics.entity.OccupancyLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AnalyticsRepository extends JpaRepository<OccupancyLog, Integer> {
    List<OccupancyLog> findByLotId(Integer lotId);
    List<OccupancyLog> findByLotIdAndTimestampBetween(Integer lotId, LocalDateTime from, LocalDateTime to);

    @Query("SELECT AVG(o.occupancyRate) FROM OccupancyLog o WHERE o.lotId = :lotId")
    Double avgOccupancyByLotId(@Param("lotId") Integer lotId);

    List<OccupancyLog> findByVehicleType(String vehicleType);

    @Query("SELECT COUNT(o) FROM OccupancyLog o WHERE o.lotId = :lotId AND o.timestamp >= :startOfDay")
    long countByLotIdToday(@Param("lotId") Integer lotId, @Param("startOfDay") LocalDateTime startOfDay);
}
