package com.bloodflow.identity;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordResetServiceTest {

    @Test
    void requestResetForUnknownEmailDoesNotCreateToken() {
        UserService userService = mock(UserService.class);
        PasswordResetTokenRepository tokenRepo = mock(PasswordResetTokenRepository.class);
        when(userService.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        PasswordResetService service = new PasswordResetService(userService, tokenRepo);
        service.requestReset("nobody@example.com");

        verify(tokenRepo, never()).save(any());
    }

    @Test
    void resetPasswordRejectsExpiredToken() {
        UserService userService = mock(UserService.class);
        PasswordResetTokenRepository tokenRepo = mock(PasswordResetTokenRepository.class);

        User user = new User("Alex", "alex@example.com", "old-hash", null);
        String raw = "valid-looking-token";
        PasswordResetToken expired = new PasswordResetToken(
                user,
                PasswordResetService.hashToken(raw),
                Instant.now().minusSeconds(60));
        when(tokenRepo.findByTokenHash(PasswordResetService.hashToken(raw)))
                .thenReturn(Optional.of(expired));

        PasswordResetService service = new PasswordResetService(userService, tokenRepo);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.resetPassword(raw, "new-secure-password-123"));
        assertEquals(400, ex.getStatusCode().value());
        verify(userService, never()).updatePassword(any(), any());
    }

    @Test
    void resetPasswordUpdatesHashAndMarksTokenUsedOnce() {
        UserRepository userRepo = mock(UserRepository.class);
        PasswordResetTokenRepository tokenRepo = mock(PasswordResetTokenRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        UserService userService = new UserService(userRepo, encoder);

        User user = new User("Alex", "alex@example.com", encoder.encode("old-password-1234"), null);
        String raw = PasswordResetService.generateToken();
        String hash = PasswordResetService.hashToken(raw);
        assertNotEquals(raw, hash);

        PasswordResetToken token = new PasswordResetToken(
                user, hash, Instant.now().plusSeconds(600));
        when(tokenRepo.findByTokenHash(hash)).thenReturn(Optional.of(token));

        PasswordResetService service = new PasswordResetService(userService, tokenRepo);
        service.resetPassword(raw, "new-password-5678");

        assertTrue(token.isUsed());
        assertTrue(encoder.matches("new-password-5678", user.getPasswordHash()));
        verify(userRepo).save(user);
        verify(tokenRepo).save(token);

        // Second use must fail
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.resetPassword(raw, "another-password-9999"));
        assertEquals(400, ex.getStatusCode().value());
    }
}
