package com.bloodflow.request;

import java.time.Instant;

import com.bloodflow.donor.BloodType;

public record DonationOfferResponse(
        Long id,
        Long donorUserId,
        String donorName,
        String donorPhone,
        BloodType donorBloodType,
        String donorCity,
        String donorState,
        DonationOfferStatus status,
        Instant offeredAt) {
}
