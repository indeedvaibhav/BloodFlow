package com.bloodflow.donor;

import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface DonorProfileRepository
        extends JpaRepository<DonorProfile, Long> {

    Optional<DonorProfile> findByUserId(Long userId);
    Optional<DonorProfile> findByUserEmail(String email);

    Page<DonorProfile> findByBloodTypeAndCityIgnoreCaseAndStateIgnoreCaseAndAvailableTrue(
            BloodType bloodType,
            String city,
            String state,
            Pageable pageable
    );
}