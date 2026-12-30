package com.signspeak.service;

import com.signspeak.dto.ApiDtos.*;
import com.signspeak.entity.User;
import com.signspeak.repository.Repositories.UserRepository;
import com.signspeak.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Handles user registration, BCrypt password verification, and JWT issuance.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new IllegalStateException("An account with this email already exists.");
        }
        String hashed = passwordEncoder.encode(req.password());
        User user = userRepository.save(new User(req.name().trim(), req.email().trim().toLowerCase(), hashed, User.Role.USER));
        String token = jwtService.generateToken(user);
        return new AuthResponse(true, "Account created successfully.", token, toDto(user));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email())
                .orElseThrow(() -> new SecurityException("Invalid email or password."));
        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw new SecurityException("Invalid email or password.");
        }
        String token = jwtService.generateToken(user);
        return new AuthResponse(true, "Signed in successfully.", token, toDto(user));
    }

    public UserDto toDto(User user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole().name(), user.getCreatedAt());
    }
}
