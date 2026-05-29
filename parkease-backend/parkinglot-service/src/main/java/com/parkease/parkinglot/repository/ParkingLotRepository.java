package com.parkease.parkinglot.repository;

import com.parkease.parkinglot.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ParkingLotRepository extends JpaRepository<ParkingLot, Integer> {
    Optional<ParkingLot> findByLotId(Integer lotId);
    List<ParkingLot> findByCityIgnoreCaseAndIsApprovedTrue(String city);
    List<ParkingLot> findByManagerId(Integer managerId);
    List<ParkingLot> findByIsOpenTrueAndIsApprovedTrue();
    List<ParkingLot> findByAvailableSpotsGreaterThan(Integer count);
    long countByCity(String city);
    void deleteByLotId(Integer lotId);
    List<ParkingLot> findByIsApprovedFalse();

    @Query(value = """
        SELECT * FROM parking_lots
        WHERE is_approved = true AND is_open = true
        AND (6371 * acos(cos(radians(:lat)) * cos(radians(latitude))
            * cos(radians(longitude) - radians(:lng))
            + sin(radians(:lat)) * sin(radians(latitude)))) <= :radius
        ORDER BY (6371 * acos(cos(radians(:lat)) * cos(radians(latitude))
            * cos(radians(longitude) - radians(:lng))
            + sin(radians(:lat)) * sin(radians(latitude))))
        """, nativeQuery = true)
    List<ParkingLot> findNearby(@Param("lat") double lat, @Param("lng") double lng, @Param("radius") double radius);

    @Query("SELECT p FROM ParkingLot p WHERE p.isApproved = true AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.city) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.address) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<ParkingLot> searchLots(@Param("query") String query);
}
