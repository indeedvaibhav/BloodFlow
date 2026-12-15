package com.bloodflow.request;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.bloodflow.donor.BloodType;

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

    @GetMapping("/search")
    public Page<BloodRequestResponse> searchOpen(
            @RequestParam BloodType bloodType,
            @RequestParam String city,
            @RequestParam String state,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var pageable = PageRequest.of(
                Math.max(page, 0),
                safeSize,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return bloodRequestService.searchOpen(
                bloodType, city, state, pageable
        );
    }

    @PatchMapping("/{requestId}/cancel")
    public BloodRequestResponse cancel(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long requestId) {
        return bloodRequestService.cancel(jwt.getSubject(), requestId);
    }
    
    @PatchMapping("/{requestId}/fulfill")
    public BloodRequestResponse fulfill(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long requestId) {
        return bloodRequestService.fulfill(jwt.getSubject(), requestId);
    }
}