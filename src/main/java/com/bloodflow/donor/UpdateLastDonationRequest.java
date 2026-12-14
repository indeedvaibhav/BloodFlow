package com.bloodflow.donor;

import java.time.LocalDate;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;

public record UpdateLastDonationRequest(

	@NotNull
	@PastOrPresent
	LocalDate lastDonationDate
	)  {}
