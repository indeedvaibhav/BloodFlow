package com.bloodflow.request;

import java.util.List;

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
@RequestMapping("/api/v1/requests")
public class BloodRequestController {

    private final BloodRequestService bloodRequestService;

    public BloodRequestController(BloodRequestService bloodRequestService) {
        this.bloodRequestService = bloodRequestService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BloodRequestResponse create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateBloodRequestRequest request) {
        return BloodRequestResponse.from(
                bloodRequestService.create(jwt.getSubject(), request)
        );
    }

    @GetMapping("/mine")
    public List<BloodRequestResponse> findMine(
            @AuthenticationPrincipal Jwt jwt) {
        return bloodRequestService.findMine(jwt.getSubject())
                .stream()
                .map(BloodRequestResponse::from)
                .toList();
    }
}