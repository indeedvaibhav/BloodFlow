package com.bloodflow.identity;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
@RestController
@RequestMapping("/api/v1/identity")
public class IdentityController {

    private final UserService userService;
    private final TokenService tokenService;
    public IdentityController(UserService userService, TokenService tokenService) {
        this.userService = userService;
        this.tokenService = tokenService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
        var user = userService.register(
                request.name(),
                request.email(),
                request.password(),
                request.phone()
        );

        return new RegisterResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getCreatedAt()
        );
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        var user = userService.authenticate(
                request.email(),
                request.password()
        );
        String accessToken = tokenService.generateToken(user);
        return new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getCreatedAt(),
                accessToken,
                900
        );
    }

    @GetMapping("/me")
    public RegisterResponse me(@AuthenticationPrincipal Jwt jwt) {
        var user = userService.findByEmail(jwt.getSubject())
        .orElseThrow(() -> new InvalidCredentialsException("User no longer exists"));

        return new RegisterResponse(
        user.getId(),
        user.getName(),
        user.getEmail(),
        user.getPhone(),
        user.getCreatedAt()
        );
    }
}