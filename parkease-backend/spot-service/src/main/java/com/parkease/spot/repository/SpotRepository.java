package com.parkease.spot.repository;

import com.parkease.spot.entity.ParkingSpot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface SpotRepository extends JpaRepository<ParkingSpot, Integer> {
    List<ParkingSpot> findByLotId(Integer lotId);
    List<ParkingSpot> findByLotIdAndStatus(Integer lotId, ParkingSpot.SpotStatus status);
    List<ParkingSpot> findByLotIdAndSpotType(Integer lotId, ParkingSpot.SpotType spotType);
    List<ParkingSpot> findByLotIdAndVehicleType(Integer lotId, ParkingSpot.VehicleType vehicleType);
    Optional<ParkingSpot> findBySpotId(Integer spotId);
    long countByLotIdAndStatus(Integer lotId, ParkingSpot.SpotStatus status);
    List<ParkingSpot> findByIsEVChargingTrue();
    List<ParkingSpot> findByIsHandicappedTrue();
    void deleteBySpotId(Integer spotId);
}
