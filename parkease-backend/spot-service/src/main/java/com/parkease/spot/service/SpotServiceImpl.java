package com.parkease.spot.service;

import com.parkease.spot.entity.ParkingSpot;
import com.parkease.spot.repository.SpotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SpotServiceImpl implements SpotService {

    private final SpotRepository repository;

    @Override
    @Transactional
    public ParkingSpot addSpot(ParkingSpot spot) {
        spot.setStatus(ParkingSpot.SpotStatus.AVAILABLE);
        return repository.save(spot);
    }

    @Override
    @Transactional
    public List<ParkingSpot> addBulkSpots(List<ParkingSpot> spots) {
        spots.forEach(s -> s.setStatus(ParkingSpot.SpotStatus.AVAILABLE));
        return repository.saveAll(spots);
    }

    @Override
    public Optional<ParkingSpot> getSpotById(Integer spotId) {
        return repository.findBySpotId(spotId);
    }

    @Override
    public List<ParkingSpot> getSpotsByLot(Integer lotId) {
        return repository.findByLotId(lotId);
    }

    @Override
    public List<ParkingSpot> getAvailableSpots(Integer lotId) {
        return repository.findByLotIdAndStatus(lotId, ParkingSpot.SpotStatus.AVAILABLE);
    }

    @Override
    public List<ParkingSpot> getByTypeAndLot(Integer lotId, String spotType) {
        return repository.findByLotIdAndSpotType(lotId, ParkingSpot.SpotType.valueOf(spotType.toUpperCase()));
    }

    @Override
    @Transactional
    public void occupySpot(Integer spotId) {
        ParkingSpot spot = findSpotOrThrow(spotId);
        spot.setStatus(ParkingSpot.SpotStatus.OCCUPIED);
        repository.save(spot);
    }

    @Override
    @Transactional
    public void reserveSpot(Integer spotId) {
        ParkingSpot spot = findSpotOrThrow(spotId);
        if (spot.getStatus() != ParkingSpot.SpotStatus.AVAILABLE) {
            throw new RuntimeException("Spot is not available: " + spotId);
        }
        spot.setStatus(ParkingSpot.SpotStatus.RESERVED);
        repository.save(spot);
    }

    @Override
    @Transactional
    public void releaseSpot(Integer spotId) {
        ParkingSpot spot = findSpotOrThrow(spotId);
        spot.setStatus(ParkingSpot.SpotStatus.AVAILABLE);
        repository.save(spot);
    }

    @Override
    @Transactional
    public ParkingSpot updateSpot(Integer spotId, ParkingSpot updated) {
        ParkingSpot existing = findSpotOrThrow(spotId);
        if (updated.getPricePerHour() != null) existing.setPricePerHour(updated.getPricePerHour());
        if (updated.getSpotType() != null) existing.setSpotType(updated.getSpotType());
        if (updated.getVehicleType() != null) existing.setVehicleType(updated.getVehicleType());
        existing.setHandicapped(updated.isHandicapped());
        existing.setEVCharging(updated.isEVCharging());
        return repository.save(existing);
    }

    @Override
    @Transactional
    public void deleteSpot(Integer spotId) {
        repository.deleteBySpotId(spotId);
    }

    @Override
    public long countAvailable(Integer lotId) {
        return repository.countByLotIdAndStatus(lotId, ParkingSpot.SpotStatus.AVAILABLE);
    }

    private ParkingSpot findSpotOrThrow(Integer spotId) {
        return repository.findBySpotId(spotId)
                .orElseThrow(() -> new RuntimeException("Spot not found: " + spotId));
    }
}
