package com.bloodflow.request;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.bloodflow.donor.BloodType;
import com.bloodflow.donor.DonorProfile;
import com.bloodflow.donor.DonorProfileRepository;
import com.bloodflow.identity.User;
import com.bloodflow.identity.UserService;

@Service
public class DonationOfferService {

    private final DonationOfferRepository offerRepository;
    private final BloodRequestRepository requestRepository;
    private final DonorProfileRepository donorProfileRepository;
    private final UserService userService;

    public DonationOfferService(
            DonationOfferRepository offerRepository,
            BloodRequestRepository requestRepository,
            DonorProfileRepository donorProfileRepository,
            UserService userService) {
        this.offerRepository = offerRepository;
        this.requestRepository = requestRepository;
        this.donorProfileRepository = donorProfileRepository;
        this.userService = userService;
    }

    @Transactional
    public DonationOfferResponse offer(String email, Long requestId) {
        User donor = findUser(email);
        DonorProfile profile = donorProfileRepository.findByUserId(donor.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Create a donor profile before offering to donate"));

        if (!profile.isAvailable()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your donor profile is currently unavailable");
        }

        BloodRequest request = findRequest(requestId);
        if (request.getStatus() != BloodRequestStatus.OPEN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only open requests can receive offers");
        }
        if (request.getRequester().getId().equals(donor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You cannot offer to your own request");
        }
        if (!isCompatible(profile.getBloodType(), request.getBloodType())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your blood type is not compatible with this request");
        }
        if (offerRepository.existsByBloodRequestIdAndDonorId(requestId, donor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You have already offered to this request");
        }

        DonationOffer offer = offerRepository.save(new DonationOffer(request, donor));
        return toResponse(offer, profile);
    }

    @Transactional(readOnly = true)
    public List<DonationOfferResponse> findForRequester(String email, Long requestId) {
        User requester = findUser(email);
        BloodRequest request = findRequest(requestId);
        if (!request.getRequester().getId().equals(requester.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only the requester can view donation offers");
        }

        return offerRepository.findByBloodRequestIdOrderByCreatedAtAsc(requestId)
                .stream()
                .map(offer -> donorProfileRepository.findByUserId(offer.getDonor().getId())
                        .map(profile -> toResponse(offer, profile))
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Donor profile no longer exists")))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MyDonationOfferResponse> findMine(String email) {
        User donor = findUser(email);
        return offerRepository.findByDonorIdOrderByCreatedAtDesc(donor.getId())
                .stream()
                .map(offer -> {
                    BloodRequest request = offer.getBloodRequest();
                    return new MyDonationOfferResponse(
                            offer.getId(),
                            request.getId(),
                            request.getBloodType(),
                            request.getUnitsNeeded(),
                            request.getHospitalName(),
                            request.getCity(),
                            request.getState(),
                            request.getUrgency(),
                            request.getNeededBy(),
                            request.getStatus(),
                            offer.getCreatedAt());
                })
                .toList();
    }

    private User findUser(String email) {
        return userService.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User no longer exists"));
    }

    private BloodRequest findRequest(Long requestId) {
        return requestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Blood request not found"));
    }

    private DonationOfferResponse toResponse(
            DonationOffer offer,
            DonorProfile profile) {
        User donor = offer.getDonor();
        return new DonationOfferResponse(
                offer.getId(),
                donor.getId(),
                donor.getName(),
                donor.getPhone(),
                profile.getBloodType(),
                profile.getCity(),
                profile.getState(),
                offer.getCreatedAt());
    }

    private boolean isCompatible(BloodType donor, BloodType recipient) {
        String donorAbo = donor.name().split("_")[0];
        String recipientAbo = recipient.name().split("_")[0];
        boolean aboCompatible = donorAbo.equals("O")
                || donorAbo.equals(recipientAbo)
                || (donorAbo.equals("A") && recipientAbo.equals("AB"))
                || (donorAbo.equals("B") && recipientAbo.equals("AB"));
        boolean rhCompatible = donor.name().endsWith("NEGATIVE")
                || recipient.name().endsWith("POSITIVE");
        return aboCompatible && rhCompatible;
    }
}
