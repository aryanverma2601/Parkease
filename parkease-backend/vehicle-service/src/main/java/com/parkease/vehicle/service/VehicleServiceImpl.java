package com.parkease.vehicle.service;

import com.parkease.vehicle.entity.Vehicle;
import com.parkease.vehicle.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class VehicleServiceImpl implements VehicleService {

    private final VehicleRepository repository;

    @Override
    @Transactional
    public Vehicle registerVehicle(Vehicle vehicle) {
        if (repository.existsByLicensePlate(vehicle.getLicensePlate())) {
            throw new RuntimeException("Vehicle with plate already registered: " + vehicle.getLicensePlate());
        }
        return repository.save(vehicle);
    }

    @Override
    public Optional<Vehicle> getVehicleById(Integer vehicleId) {
        return repository.findByVehicleId(vehicleId);
    }

    @Override
    public List<Vehicle> getVehiclesByOwner(Integer ownerId) {
        return repository.findByOwnerId(ownerId);
    }

    @Override
    public Optional<Vehicle> getByLicensePlate(String plate) {
        return repository.findByLicensePlate(plate);
    }

    @Override
    @Transactional
    public Vehicle updateVehicle(Integer vehicleId, Vehicle updated) {
        Vehicle existing = repository.findByVehicleId(vehicleId)
                .orElseThrow(() -> new RuntimeException("Vehicle not found: " + vehicleId));
        if (updated.getMake() != null) existing.setMake(updated.getMake());
        if (updated.getModel() != null) existing.setModel(updated.getModel());
        if (updated.getColor() != null) existing.setColor(updated.getColor());
        if (updated.getVehicleType() != null) existing.setVehicleType(updated.getVehicleType());
        existing.setEV(updated.isEV());
        return repository.save(existing);
    }

    @Override
    @Transactional
    public void deleteVehicle(Integer vehicleId) {
        repository.deleteByVehicleId(vehicleId);
    }

    @Override
    public String getVehicleType(Integer vehicleId) {
        return repository.findByVehicleId(vehicleId)
                .map(v -> v.getVehicleType().name())
                .orElseThrow(() -> new RuntimeException("Vehicle not found: " + vehicleId));
    }

    @Override
    public boolean isEVVehicle(Integer vehicleId) {
        return repository.findByVehicleId(vehicleId)
                .map(Vehicle::isEV)
                .orElse(false);
    }

    @Override
    public List<Vehicle> getAllVehicles() {
        return repository.findAll();
    }
}
