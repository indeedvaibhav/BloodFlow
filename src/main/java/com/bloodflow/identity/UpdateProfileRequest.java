package com.bloodflow.identity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank
        @Size(max = 100)
        String name,

        @Size(max = 30)
        String phone
) {}
