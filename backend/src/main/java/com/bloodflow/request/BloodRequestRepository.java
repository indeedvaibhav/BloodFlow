package com.bloodflow.request;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select request from BloodRequest request where request.id = :requestId")
    Optional<BloodRequest> findByIdForUpdate(@Param("requestId") Long requestId);
}
