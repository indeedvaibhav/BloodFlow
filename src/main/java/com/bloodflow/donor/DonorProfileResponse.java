package com.bloodflow.donor;

import java.time.Instant;
import java.time.LocalDate;

public record DonorProfileResponse(
        Long id,
        BloodType bloodType,
        String city,
        String state,
        LocalDate lastDonationDate,
        boolean available,
        Instant createdAt,
        Instant updatedAt
) {}