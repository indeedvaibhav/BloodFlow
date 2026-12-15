package com.bloodflow.identity;

import java.util.Locale;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service


public class UserService {
	private final PasswordEncoder passwordEncoder;
	private final UserRepository userRepository;
	public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
	    this.userRepository = userRepository;
	    this.passwordEncoder = passwordEncoder;
	}

	public Optional<User> findByEmail(String email) {
	    return userRepository.findByEmailIgnoreCase(normalizeEmail(email));
	}
	public User register(String name, String email, String rawPassword, String phone) {
		String normalizedEmail = normalizeEmail(email);
		if(findByEmail(normalizedEmail).isPresent()) {
			throw new DuplicateEmailException("Email is already registered");
		}
		String passwordHash = passwordEncoder.encode(rawPassword);
		User user = new User(name, normalizedEmail, passwordHash, phone);
		return userRepository.save(user);
	}

	public User authenticate(String email, String rawPassword) {
	    User user = findByEmail(email)
	            .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

	    if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
	        throw new InvalidCredentialsException("Invalid email or password");
	    }

	    return user;
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}
}
