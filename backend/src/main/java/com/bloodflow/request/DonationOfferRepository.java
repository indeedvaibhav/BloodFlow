package com.bloodflow.request;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationOfferRepository extends JpaRepository<DonationOffer, Long> {

    Optional<DonationOffer> findByBloodRequestIdAndDonorId(
            Long bloodRequestId,
            Long donorId);

    List<DonationOffer> findByBloodRequestIdOrderByCreatedAtAsc(Long bloodRequestId);

    List<DonationOffer> findByDonorIdOrderByCreatedAtDesc(Long donorId);
}
