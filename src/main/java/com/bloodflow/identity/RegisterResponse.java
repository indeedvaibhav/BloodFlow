package com.bloodflow.identity;

import java.time.Instant;

public record RegisterResponse (
	Long id,
	String name,
	String email,
	String phone,
	Instant createdAt

	) {}
