package com.bloodflow.request;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/requests/{requestId}/offers")
public class DonationOfferController {

    private final DonationOfferService offerService;

    public DonationOfferController(DonationOfferService offerService) {
        this.offerService = offerService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DonationOfferResponse offer(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long requestId) {
        return offerService.offer(jwt.getSubject(), requestId);
    }

    @GetMapping
    public List<DonationOfferResponse> findOffers(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long requestId) {
        return offerService.findForRequester(jwt.getSubject(), requestId);
    }

    @PatchMapping("/{offerId}/accept")
    public DonationOfferResponse accept(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long requestId,
            @PathVariable Long offerId) {
        return offerService.accept(jwt.getSubject(), requestId, offerId);
    }
}
