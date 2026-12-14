package com.bloodflow.identity;

import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;

@Service


public class UserService {
	private final PasswordEncoder passwordEncoder;
	private final UserRepository userRepository;
	public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
	    this.userRepository = userRepository;
	    this.passwordEncoder = passwordEncoder;
	}

	public Optional<User> findByEmail(String email) {
	    return userRepository.findByEmail(email);
	}
	public User register(String name, String email, String rawPassword, String phone) {
		if(userRepository.findByEmail(email).isPresent()) {
			throw new DuplicateEmailException("Email is already registered");
		}
		String passwordHash = passwordEncoder.encode(rawPassword);
		User user = new User(name, email, passwordHash, phone);
		return userRepository.save(user);
	}

	public User authenticate(String email, String rawPassword) {
	    User user = userRepository.findByEmail(email)
	            .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

	    if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
	        throw new InvalidCredentialsException("Invalid email or password");
	    }

	    return user;
	}
}
