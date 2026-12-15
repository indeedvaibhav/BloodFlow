package com.bloodflow.request;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.bloodflow.identity.User;
import com.bloodflow.identity.UserService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.bloodflow.donor.BloodType;
@Service
public class BloodRequestService {

    private final BloodRequestRepository bloodRequestRepository;
    private final UserService userService;

    public BloodRequestService(
            BloodRequestRepository bloodRequestRepository,
            UserService userService) {
        this.bloodRequestRepository = bloodRequestRepository;
        this.userService = userService;
    }

    public BloodRequest create(
            String email,
            CreateBloodRequestRequest request) {

        User requester = userService.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User no longer exists"));

        BloodRequest bloodRequest = new BloodRequest(
                requester,
                request.bloodType(),
                request.unitsNeeded(),
                request.hospitalName(),
                request.city(),
                request.state(),
                request.urgency(),
                request.neededBy()
        );

        return bloodRequestRepository.save(bloodRequest);
    }

    public List<BloodRequest> findMine(String email) {
        User requester = userService.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User no longer exists"));

        return bloodRequestRepository
                .findByRequesterIdOrderByCreatedAtDesc(requester.getId());
    }
    public Page<BloodRequestResponse> searchOpen(
            BloodType bloodType,
            String city,
            String state,
            Pageable pageable) {

        return bloodRequestRepository
                .findByStatusAndBloodTypeAndCityIgnoreCaseAndStateIgnoreCase(
                        BloodRequestStatus.OPEN,
                        bloodType,
                        city,
                        state,
                        pageable
                )
                .map(BloodRequestResponse::from);
    }
}