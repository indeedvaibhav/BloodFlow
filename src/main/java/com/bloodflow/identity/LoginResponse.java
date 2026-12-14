package com.bloodflow.identity;

import java.time.Instant;

public record LoginResponse(
        Long id,
        String name,
        String email,
        String phone,
        Instant createdAt,
        String accessToken,
        long expiresIn
) {}