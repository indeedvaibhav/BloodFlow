package com.bloodflow.donor;

import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonorProfileRepository
        extends JpaRepository<DonorProfile, Long> {

    Optional<DonorProfile> findByUserId(Long userId);
    Optional<DonorProfile> findByUserEmail(String email);

    List<DonorProfile> findByBloodTypeAndCityIgnoreCaseAndStateIgnoreCaseAndAvailableTrue(
            BloodType bloodType,
            String city,
            String state
    );
}