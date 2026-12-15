package com.bloodflow.request;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.bloodflow.donor.BloodType;
import com.bloodflow.identity.User;
import com.bloodflow.identity.UserService;

@Service
public class BloodRequestService {

    private final BloodRequestRepository bloodRequestRepository;
    private final DonationOfferRepository donationOfferRepository;
    private final UserService userService;

    public BloodRequestService(
            BloodRequestRepository bloodRequestRepository,
            DonationOfferRepository donationOfferRepository,
            UserService userService) {
        this.bloodRequestRepository = bloodRequestRepository;
        this.donationOfferRepository = donationOfferRepository;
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

    @Transactional
    public BloodRequestResponse cancel(String email, Long requestId) {
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User no longer exists"));

        BloodRequest request = bloodRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Request not found"));

        if (!request.getRequester().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only cancel your own requests");
        }

        if (request.getStatus() != BloodRequestStatus.OPEN
                && request.getStatus() != BloodRequestStatus.MATCHED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only open or matched requests can be cancelled");
        }

        request.cancel();
        List<DonationOffer> offers =
                donationOfferRepository.findByBloodRequestIdOrderByCreatedAtAsc(requestId);
        offers.stream()
                .filter(offer -> offer.getStatus() == DonationOfferStatus.PENDING
                        || offer.getStatus() == DonationOfferStatus.ACCEPTED)
                .forEach(DonationOffer::cancel);
        donationOfferRepository.saveAll(offers);
        return BloodRequestResponse.from(
                bloodRequestRepository.save(request));
    }
    @Transactional
    public BloodRequestResponse fulfill(String email, Long requestId) {
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User no longer exists"));

        BloodRequest request = bloodRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Request not found"));

        if (!request.getRequester().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You can only update your own requests");
        }

        if (request.getStatus() != BloodRequestStatus.OPEN
                && request.getStatus() != BloodRequestStatus.MATCHED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only open or matched requests can be fulfilled");
        }

        request.markFulfilled();
        List<DonationOffer> offers =
                donationOfferRepository.findByBloodRequestIdOrderByCreatedAtAsc(requestId);
        offers.stream()
                .filter(offer -> offer.getStatus() == DonationOfferStatus.PENDING)
                .forEach(DonationOffer::decline);
        donationOfferRepository.saveAll(offers);
        return BloodRequestResponse.from(bloodRequestRepository.save(request));
    }
}
