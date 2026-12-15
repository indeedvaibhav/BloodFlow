package com.bloodflow.donor;


import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.bloodflow.identity.InvalidCredentialsException;
import com.bloodflow.identity.User;
import com.bloodflow.identity.UserService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Service
public class DonorProfileService {

    private final DonorProfileRepository donorProfileRepository;
    private final UserService userService;

    public DonorProfileService(
            DonorProfileRepository donorProfileRepository,
            UserService userService) {
        this.donorProfileRepository = donorProfileRepository;
        this.userService = userService;

    }

    public DonorProfile create(
            String email,
            CreateDonorProfileRequest request) {

        User user = userService.findByEmail(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException("User no longer exists"));

        if (donorProfileRepository.findByUserId(user.getId()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Donor profile already exists");
        }

        DonorProfile profile = new DonorProfile(
                user,
                request.bloodType(),
                request.city(),
                request.state()
        );

        return donorProfileRepository.save(profile);
    }
    public DonorProfile findByUserEmail(String email) {

        return donorProfileRepository.findByUserEmail(email)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Donor profile not found"));
    }

    public DonorProfile update(
        String email,
        UpdateDonorProfileRequest request) {
        DonorProfile profile = findByUserEmail(email);

        profile.updateDetails(request.bloodType(), request.city(), request.state(), request.available());

        return donorProfileRepository.save(profile);
    }

    public DonorProfile updateLastDonationDate(
            String email,
            java.time.LocalDate lastDonationDate) {

        DonorProfile profile = findByUserEmail(email);
        profile.updateLastDonationDate(lastDonationDate);
        return donorProfileRepository.save(profile);
    }

    public Page<DonorProfile> search(DonorSearchRequest request,Pageable pageable) {
        return donorProfileRepository
                .findByBloodTypeInAndCityIgnoreCaseAndStateIgnoreCaseAndAvailableTrue(
                        BloodTypeCompatibility.compatibleDonorTypes(request.bloodType()),
                        request.city(),
                        request.state(),
                        pageable
                );
    }
}
