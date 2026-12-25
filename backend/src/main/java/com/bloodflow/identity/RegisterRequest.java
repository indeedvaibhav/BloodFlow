package com.bloodflow.identity;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest (

	@NotBlank
	@Size(max = 100)
	String name,

	@NotBlank
	@Email
	@Size(max = 254)
	String email,

	@Size(min = 12)

	@NotBlank
	String password,

	@Size(max = 30)
	String phone

) {}
