package com.signspeak.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

/**
 * Immutable Java 17 records for validated REST API payloads and responses.
 */
public final class ApiDtos {

    private ApiDtos() {}

    public record RegisterRequest(
        @NotBlank @Size(min = 2, max = 80) String name,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 128) String password
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record UserDto(Long id, String name, String email, String role, Instant createdAt) {}

    public record AuthResponse(boolean success, String message, String token, UserDto user) {}

    public record LandmarkDto(
        @NotNull Double x,
        @NotNull Double y,
        Double z
    ) {}

    public record PredictRequest(
        @NotNull @Size(min = 21, max = 21, message = "Exactly 21 MediaPipe landmarks are required.")
        List<LandmarkDto> landmarks
    ) {}

    public record PredictionResponse(
        boolean recognized,
        String label,
        String meaning,
        Integer confidence,
        String engine,
        String note
    ) {}

    public record HistoryRequest(
        @NotBlank @Size(max = 200) String recognizedText,
        String recognitionType,
        @Min(0) @Max(100) Integer confidence
    ) {}

    public record SignRequest(
        @NotBlank @Size(max = 50) String signName,
        @NotBlank @Size(max = 120) String meaning,
        @NotBlank @Size(min = 5, max = 400) String description,
        String imageUrl,
        @NotBlank String category,
        boolean supportedByModel
    ) {}
}
