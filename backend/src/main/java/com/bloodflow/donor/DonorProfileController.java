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
import org.springframework.web.bind.annotation.RequestParam;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

@RestController
@RequestMapping("/api/v1/donors")
public class DonorProfileController {

    private final DonorProfileService donorProfileService;

    public DonorProfileController(DonorProfileService donorProfileService) {
        this.donorProfileService = donorProfileService;
    }

    @GetMapping("/profile")
    public DonorProfileResponse getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        DonorProfile profile = donorProfileService.findByUserEmail(jwt.getSubject());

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

    @GetMapping("/search")
    public Page<DonorProfileResponse> search(
            @RequestParam BloodType bloodType,
            @RequestParam String city,
            @RequestParam String state,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        PageRequest pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by("city").ascending()
        );

        return donorProfileService.search(
                        new DonorSearchRequest(bloodType, city, state),
                        pageable
                )
                .map(profile -> new DonorProfileResponse(
                        profile.getId(),
                        profile.getBloodType(),
                        profile.getCity(),
                        profile.getState(),
                        profile.getLastDonationDate(),
                        profile.isAvailable(),
                        profile.getCreatedAt(),
                        profile.getUpdatedAt()
                ));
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


}
