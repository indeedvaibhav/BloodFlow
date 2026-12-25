package com.bloodflow.request;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/donors/offers")
public class MyDonationOffersController {

    private final DonationOfferService offerService;

    public MyDonationOffersController(DonationOfferService offerService) {
        this.offerService = offerService;
    }

    @GetMapping("/mine")
    public List<MyDonationOfferResponse> findMine(
            @AuthenticationPrincipal Jwt jwt) {
        return offerService.findMine(jwt.getSubject());
    }

    @PatchMapping("/{offerId}/cancel")
    public MyDonationOfferResponse cancelMine(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long offerId) {
        return offerService.cancelMine(jwt.getSubject(), offerId);
    }
}
