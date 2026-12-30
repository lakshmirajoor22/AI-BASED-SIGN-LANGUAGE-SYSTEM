package com.signspeak.controller;

import com.signspeak.dto.ApiDtos.*;
import com.signspeak.entity.RecognitionHistory;
import com.signspeak.service.RecognitionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

/**
 * REST endpoints for AI sign prediction and history CRUD.
 */
@RestController
@RequestMapping("/api/recognition")
public class RecognitionController {

    private final RecognitionService recognitionService;

    public RecognitionController(RecognitionService recognitionService) {
        this.recognitionService = recognitionService;
    }

    @PostMapping("/predict")
    public ResponseEntity<Map<String, Object>> predict(@Valid @RequestBody PredictRequest request) {
        PredictionResponse result = recognitionService.predict(request);
        return ResponseEntity.ok(Map.of("success", true, "prediction", result));
    }

    @GetMapping("/history")
    public ResponseEntity<List<RecognitionHistory>> listHistory(Authentication auth) {
        Long userId = Long.valueOf(auth.getName());
        return ResponseEntity.ok(recognitionService.getHistoryForUser(userId));
    }

    @PostMapping("/history")
    public ResponseEntity<RecognitionHistory> saveHistory(
            Authentication auth,
            @Valid @RequestBody HistoryRequest request
    ) {
        Long userId = Long.valueOf(auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(recognitionService.saveHistory(userId, request));
    }

    @DeleteMapping("/history/{id}")
    public ResponseEntity<Map<String, Object>> deleteHistory(@PathVariable Long id, Authentication auth) {
        Long userId = Long.valueOf(auth.getName());
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        recognitionService.deleteHistory(id, userId, isAdmin);
        return ResponseEntity.ok(Map.of("success", true, "message", "Recognition history deleted."));
    }
}
