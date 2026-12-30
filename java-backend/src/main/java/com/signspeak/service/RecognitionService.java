package com.signspeak.service;

import com.signspeak.dto.ApiDtos.*;
import com.signspeak.entity.RecognitionHistory;
import com.signspeak.entity.User;
import com.signspeak.repository.Repositories.RecognitionHistoryRepository;
import com.signspeak.repository.Repositories.UserRepository;
import org.springframework.stereotype.Service;
import java.util.List;

/**
 * Orchestrates AI sign recognition and MySQL history persistence.
 */
@Service
public class RecognitionService {

    private final SignRecognitionEngine engine;
    private final RecognitionHistoryRepository historyRepository;
    private final UserRepository userRepository;

    public RecognitionService(
            SignRecognitionEngine engine,
            RecognitionHistoryRepository historyRepository,
            UserRepository userRepository
    ) {
        this.engine = engine;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
    }

    public PredictionResponse predict(PredictRequest request) {
        return engine.predict(request.landmarks());
    }

    public RecognitionHistory saveHistory(Long userId, HistoryRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        RecognitionHistory.RecognitionType type = RecognitionHistory.RecognitionType.LIVE_CAMERA;
        if (req.recognitionType() != null) {
            try {
                type = RecognitionHistory.RecognitionType.valueOf(req.recognitionType());
            } catch (IllegalArgumentException ignored) {
                type = RecognitionHistory.RecognitionType.LIVE_CAMERA;
            }
        }
        return historyRepository.save(new RecognitionHistory(user, req.recognizedText().trim(), type, req.confidence()));
    }

    public List<RecognitionHistory> getHistoryForUser(Long userId) {
        return historyRepository.findByUserIdOrderByRecognitionDateDesc(userId);
    }

    public void deleteHistory(Long id, Long userId, boolean isAdmin) {
        RecognitionHistory entry = historyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("History record not found."));
        if (!isAdmin && !entry.getUser().getId().equals(userId)) {
            throw new SecurityException("Not authorized to delete this record.");
        }
        historyRepository.delete(entry);
    }
}
