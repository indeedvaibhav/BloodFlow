package com.bloodflow.request;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.bloodflow.donor.BloodTypeCompatibility;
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

        BloodRequest request = findRequestForUpdate(requestId);
        if (request.getStatus() != BloodRequestStatus.OPEN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only open requests can receive offers");
        }
        if (request.getRequester().getId().equals(donor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You cannot offer to your own request");
        }
        if (!BloodTypeCompatibility.canDonate(
                profile.getBloodType(), request.getBloodType())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your blood type is not compatible with this request");
        }
        var previousOffer = offerRepository.findByBloodRequestIdAndDonorId(
                requestId, donor.getId());
        if (previousOffer.isPresent()) {
            DonationOffer existing = previousOffer.get();
            if (existing.getStatus() != DonationOfferStatus.CANCELLED) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "You have already offered to this request");
            }
            existing.reopen();
            return toResponse(offerRepository.save(existing), profile);
        }

        DonationOffer offer = offerRepository.save(new DonationOffer(request, donor));
        return toResponse(offer, profile);
    }

    @Transactional
    public DonationOfferResponse accept(
            String email,
            Long requestId,
            Long offerId) {
        User requester = findUser(email);
        BloodRequest request = findRequestForUpdate(requestId);
        if (!request.getRequester().getId().equals(requester.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Only the requester can accept an offer");
        }
        if (request.getStatus() != BloodRequestStatus.OPEN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only open requests can accept an offer");
        }

        List<DonationOffer> offers =
                offerRepository.findByBloodRequestIdOrderByCreatedAtAsc(requestId);
        DonationOffer selected = offers.stream()
                .filter(offer -> offer.getId().equals(offerId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Offer not found for this request"));
        if (selected.getStatus() != DonationOfferStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "This offer is no longer pending");
        }

        for (DonationOffer offer : offers) {
            if (offer.getStatus() == DonationOfferStatus.PENDING) {
                if (offer.getId().equals(selected.getId())) {
                    offer.accept();
                } else {
                    offer.decline();
                }
            }
        }

        request.markMatched();
        requestRepository.save(request);
        offerRepository.saveAll(offers);

        DonorProfile profile = donorProfileRepository.findByUserId(
                        selected.getDonor().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Donor profile no longer exists"));
        return toResponse(selected, profile);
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
                .map(this::toMyResponse)
                .toList();
    }

    @Transactional
    public MyDonationOfferResponse cancelMine(String email, Long offerId) {
        User donor = findUser(email);
        DonationOffer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Donation offer not found"));
        if (!offer.getDonor().getId().equals(donor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You can only withdraw your own offers");
        }

        BloodRequest request = findRequestForUpdate(
                offer.getBloodRequest().getId());
        if (request.getStatus() != BloodRequestStatus.OPEN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Offers can only be withdrawn while the request is open");
        }
        if (offer.getStatus() != DonationOfferStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only pending offers can be withdrawn");
        }

        offer.cancel();
        offerRepository.save(offer);
        return toMyResponse(offer);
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

    private BloodRequest findRequestForUpdate(Long requestId) {
        return requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Blood request not found"));
    }

    private DonationOfferResponse toResponse(
            DonationOffer offer,
            DonorProfile profile) {
        User donor = offer.getDonor();
        boolean accepted = offer.getStatus() == DonationOfferStatus.ACCEPTED;

        return new DonationOfferResponse(
                offer.getId(),
                accepted ? donor.getId() : null,
                accepted ? donor.getName() : null,
                accepted ? donor.getPhone() : null,
                profile.getBloodType(),
                profile.getCity(),
                profile.getState(),
                offer.getStatus(),
                offer.getCreatedAt());
    }

    private MyDonationOfferResponse toMyResponse(DonationOffer offer) {
        BloodRequest request = offer.getBloodRequest();
        User requester = request.getRequester();
        boolean accepted = offer.getStatus() == DonationOfferStatus.ACCEPTED;
        return new MyDonationOfferResponse(
                offer.getId(),
                request.getId(),
                accepted ? requester.getName() : null,
                accepted ? requester.getPhone() : null,
                accepted ? requester.getEmail() : null,
                request.getBloodType(),
                request.getUnitsNeeded(),
                request.getHospitalName(),
                request.getCity(),
                request.getState(),
                request.getUrgency(),
                request.getNeededBy(),
                offer.getStatus(),
                request.getStatus(),
                offer.getCreatedAt());
    }

}
