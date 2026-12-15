package com.bloodflow.request;

import java.time.LocalDate;

import com.bloodflow.donor.BloodType;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateBloodRequestRequest(
        @NotNull BloodType bloodType,

        @Min(1)
        @Max(20)
        int unitsNeeded,

        @NotBlank
        @Size(max = 120)
        String hospitalName,

        @NotBlank
        @Size(max = 60)
        String city,

        @NotBlank
        @Size(max = 60)
        String state,

        @NotNull RequestUrgency urgency,

        @FutureOrPresent
        LocalDate neededBy
) {}