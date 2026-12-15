package com.bloodflow.request;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import com.bloodflow.donor.BloodType;
public interface BloodRequestRepository
        extends JpaRepository<BloodRequest, Long> {

    List<BloodRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);
    Page<BloodRequest> findByStatusAndBloodTypeAndCityIgnoreCaseAndStateIgnoreCase(
            BloodRequestStatus status,
            BloodType bloodType,
            String city,
            String state,
            Pageable pageable
    );
}