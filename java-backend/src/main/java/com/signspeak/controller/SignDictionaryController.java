package com.signspeak.controller;

import com.signspeak.dto.ApiDtos.SignRequest;
import com.signspeak.entity.SignDictionary;
import com.signspeak.repository.Repositories.SignDictionaryRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

/**
 * REST endpoints for the Sign Language Dictionary module.
 */
@RestController
@RequestMapping("/api/signs")
public class SignDictionaryController {

    private final SignDictionaryRepository signRepository;

    public SignDictionaryController(SignDictionaryRepository signRepository) {
        this.signRepository = signRepository;
    }

    @GetMapping
    public List<SignDictionary> getAllSigns() {
        return signRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<SignDictionary> getSignById(@PathVariable Long id) {
        return signRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<SignDictionary> createSign(@Valid @RequestBody SignRequest req) {
        SignDictionary saved = signRepository.save(new SignDictionary(
                req.signName().trim(),
                req.meaning().trim(),
                req.description().trim(),
                req.imageUrl() == null ? "" : req.imageUrl().trim(),
                req.category().trim(),
                req.supportedByModel()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
