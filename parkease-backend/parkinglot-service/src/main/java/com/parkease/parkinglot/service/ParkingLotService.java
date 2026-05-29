package com.parkease.parkinglot.service;

import com.parkease.parkinglot.entity.ParkingLot;
import java.util.List;
import java.util.Optional;

public interface ParkingLotService {
    ParkingLot createLot(ParkingLot lot);
    Optional<ParkingLot> getLotById(Integer lotId);
    List<ParkingLot> getLotsByCity(String city);
    List<ParkingLot> getNearbyLots(double lat, double lng, double radiusKm);
    List<ParkingLot> getLotsByManager(Integer managerId);
    ParkingLot updateLot(Integer lotId, ParkingLot updated);
    void toggleOpen(Integer lotId);
    void deleteLot(Integer lotId);
    void decrementAvailable(Integer lotId);
    void incrementAvailable(Integer lotId);
    List<ParkingLot> searchLots(String query);
    ParkingLot approveLot(Integer lotId);
    List<ParkingLot> getPendingLots();
    List<ParkingLot> getAllLots();
}
