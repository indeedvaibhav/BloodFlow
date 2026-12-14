package com.bloodflow.donor;

import org.springframework.web.bind.annotation.PutMapping;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/donors")
public class DonorProfileController {

    private final DonorProfileService donorProfileService;

    public DonorProfileController(DonorProfileService donorProfileService) {
        this.donorProfileService = donorProfileService;
    }

    @PostMapping("/profile")
    @ResponseStatus(HttpStatus.CREATED)
    public DonorProfileResponse createProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateDonorProfileRequest request) {

        DonorProfile profile = donorProfileService.create(jwt.getSubject(), request);

        return new DonorProfileResponse(
                profile.getId(),
                profile.getBloodType(),
                profile.getCity(),
                profile.getState(),
                profile.getLastDonationDate(),
                profile.isAvailable(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }

    @GetMapping("/profile")
    public DonorProfileResponse getMyProfile(
        @AuthenticationPrincipal Jwt jwt) {
        DonorProfile profile =
        donorProfileService.findByUserEmail(jwt.getSubject());

        return new DonorProfileResponse(
        profile.getId(),
        profile.getBloodType(),
        profile.getCity(),
        profile.getState(),
        profile.getLastDonationDate(),
        profile.isAvailable(),
        profile.getCreatedAt(),
        profile.getUpdatedAt()
        );
    }
    @PutMapping("/profile")
    public DonorProfileResponse updateMyProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateDonorProfileRequest request) {

        DonorProfile profile =
                donorProfileService.update(jwt.getSubject(), request);

        return new DonorProfileResponse(
                profile.getId(),
                profile.getBloodType(),
                profile.getCity(),
                profile.getState(),
                profile.getLastDonationDate(),
                profile.isAvailable(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }
    @PutMapping("/profile/last-donation")
    public DonorProfileResponse updateLastDonationDate(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateLastDonationRequest request) {

        DonorProfile profile = donorProfileService.updateLastDonationDate(
                jwt.getSubject(),
                request.lastDonationDate()
        );

        return new DonorProfileResponse(
                profile.getId(),
                profile.getBloodType(),
                profile.getCity(),
                profile.getState(),
                profile.getLastDonationDate(),
                profile.isAvailable(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }

    @PostMapping("/search")
    public java.util.List<DonorProfileResponse> search(
            @Valid @RequestBody DonorSearchRequest request) {

        return donorProfileService.search(request)
                .stream()
                .map(profile -> new DonorProfileResponse(
                        profile.getId(),
                        profile.getBloodType(),
                        profile.getCity(),
                        profile.getState(),
                        profile.getLastDonationDate(),
                        profile.isAvailable(),
                        profile.getCreatedAt(),
                        profile.getUpdatedAt()
                ))
                .toList();
    }
}