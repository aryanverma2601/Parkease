package com.parkease.spot.service;

import com.parkease.spot.entity.ParkingSpot;
import java.util.List;
import java.util.Optional;

public interface SpotService {
    ParkingSpot addSpot(ParkingSpot spot);
    List<ParkingSpot> addBulkSpots(List<ParkingSpot> spots);
    Optional<ParkingSpot> getSpotById(Integer spotId);
    List<ParkingSpot> getSpotsByLot(Integer lotId);
    List<ParkingSpot> getAvailableSpots(Integer lotId);
    List<ParkingSpot> getByTypeAndLot(Integer lotId, String spotType);
    void occupySpot(Integer spotId);
    void reserveSpot(Integer spotId);
    void releaseSpot(Integer spotId);
    ParkingSpot updateSpot(Integer spotId, ParkingSpot updated);
    void deleteSpot(Integer spotId);
    long countAvailable(Integer lotId);
}
