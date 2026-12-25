package com.bloodflow.request;

import java.time.Instant;
import java.time.LocalDate;

import com.bloodflow.donor.BloodType;

public record MyDonationOfferResponse(
        Long offerId,
        Long requestId,
        String requesterName,
        String requesterPhone,
        String requesterEmail,
        BloodType bloodType,
        int unitsNeeded,
        String hospitalName,
        String city,
        String state,
        RequestUrgency urgency,
        LocalDate neededBy,
        DonationOfferStatus offerStatus,
        BloodRequestStatus requestStatus,
        Instant offeredAt) {
}
