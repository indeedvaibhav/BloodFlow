package com.bloodflow.identity;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class UserProfileUpdateTest {

    @Test
    void updateProfileTrimsFieldsAndPreservesEmail() {
        UserRepository userRepo = mock(UserRepository.class);
        UserService service = new UserService(userRepo, new BCryptPasswordEncoder());

        User user = new User("Old Name", "user@example.com", "hashed", "+1 555 0000");
        when(userRepo.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(user));
        when(userRepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User updated = service.updateProfile("USER@EXAMPLE.COM", "  New Name  ", "  +1 555 9999  ");

        assertEquals("New Name", updated.getName());
        assertEquals("+1 555 9999", updated.getPhone());
        assertEquals("user@example.com", updated.getEmail());
    }

    @Test
    void updateProfileClearsBlankPhone() {
        UserRepository userRepo = mock(UserRepository.class);
        UserService service = new UserService(userRepo, new BCryptPasswordEncoder());

        User user = new User("Alex", "alex@example.com", "hashed", "+1 555 0000");
        when(userRepo.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(user));
        when(userRepo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User updated = service.updateProfile("alex@example.com", "Alex", "   ");

        assertNull(updated.getPhone());
    }

    @Test
    void updateProfileThrowsWhenUserMissing() {
        UserRepository userRepo = mock(UserRepository.class);
        UserService service = new UserService(userRepo, new BCryptPasswordEncoder());
        when(userRepo.findByEmailIgnoreCase("gone@example.com")).thenReturn(Optional.empty());

        assertThrows(
                InvalidCredentialsException.class,
                () -> service.updateProfile("gone@example.com", "Alex", null));
    }
}
