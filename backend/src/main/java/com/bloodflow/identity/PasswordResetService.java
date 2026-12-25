package com.bloodflow.identity;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final Duration TOKEN_TTL = Duration.ofMinutes(30);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserService userService;
    private final PasswordResetTokenRepository tokenRepository;

    public PasswordResetService(
            UserService userService,
            PasswordResetTokenRepository tokenRepository) {
        this.userService = userService;
        this.tokenRepository = tokenRepository;
    }

    @Transactional
    public void requestReset(String email) {
        userService.findByEmail(email).ifPresent(user -> {
            String rawToken = generateToken();
            String tokenHash = hashToken(rawToken);
            Instant expiresAt = Instant.now().plus(TOKEN_TTL);
            tokenRepository.save(new PasswordResetToken(user, tokenHash, expiresAt));

            // Email delivery (SMTP / provider) is not configured in this repository yet.
            // Never log the raw reset token or user password.
            log.warn("Password reset token generated, but email delivery is not configured.");
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Reset token is invalid or expired");
        }

        Instant now = Instant.now();
        String tokenHash = hashToken(rawToken.trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Reset token is invalid or expired"));

        if (resetToken.isUsed() || resetToken.isExpired(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Reset token is invalid or expired");
        }

        userService.updatePassword(resetToken.getUser(), newPassword);
        resetToken.markUsed(now);
        tokenRepository.save(resetToken);
    }

    static String generateToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }
}
