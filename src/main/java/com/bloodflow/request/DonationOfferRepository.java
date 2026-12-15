package com.bloodflow.request;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationOfferRepository extends JpaRepository<DonationOffer, Long> {

    boolean existsByBloodRequestIdAndDonorId(Long bloodRequestId, Long donorId);

    List<DonationOffer> findByBloodRequestIdOrderByCreatedAtAsc(Long bloodRequestId);

    List<DonationOffer> findByDonorIdOrderByCreatedAtDesc(Long donorId);
}
