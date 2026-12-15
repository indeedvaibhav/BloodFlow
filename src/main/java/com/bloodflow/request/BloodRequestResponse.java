package com.bloodflow.request;

import java.time.Instant;
import java.time.LocalDate;

import com.bloodflow.donor.BloodType;

public record BloodRequestResponse(
        Long id,
        Long requesterId,
        BloodType bloodType,
        int unitsNeeded,
        String hospitalName,
        String city,
        String state,
        RequestUrgency urgency,
        LocalDate neededBy,
        BloodRequestStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static BloodRequestResponse from(BloodRequest request) {
        return new BloodRequestResponse(
                request.getId(),
                request.getRequester().getId(),
                request.getBloodType(),
                request.getUnitsNeeded(),
                request.getHospitalName(),
                request.getCity(),
                request.getState(),
                request.getUrgency(),
                request.getNeededBy(),
                request.getStatus(),
                request.getCreatedAt(),
                request.getUpdatedAt()
        );
    }
}