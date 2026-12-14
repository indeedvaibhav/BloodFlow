package com.bloodflow.donor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateDonorProfileRequest(
        @NotNull BloodType bloodType,

        @NotBlank
        @Size(max = 60)
        String city,

        @NotBlank
        @Size(max = 60)
        String state
) {}