package com.signspeak.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Stores every saved gesture recognition event linked to a User.
 */
@Entity
@Table(name = "recognition_history")
public class RecognitionHistory {

    public enum RecognitionType { LIVE_CAMERA, IMAGE_UPLOAD, SERVER_API, CUSTOM_KNN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "recognized_text", nullable = false, length = 200)
    private String recognizedText;

    @Column(name = "recognition_date", nullable = false)
    private Instant recognitionDate = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(name = "recognition_type", nullable = false, length = 24)
    private RecognitionType recognitionType = RecognitionType.LIVE_CAMERA;

    @Column
    private Integer confidence;

    public RecognitionHistory() {}

    public RecognitionHistory(User user, String recognizedText, RecognitionType recognitionType, Integer confidence) {
        this.user = user;
        this.recognizedText = recognizedText;
        this.recognitionType = recognitionType;
        this.confidence = confidence;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public String getRecognizedText() { return recognizedText; }
    public Instant getRecognitionDate() { return recognitionDate; }
    public RecognitionType getRecognitionType() { return recognitionType; }
    public Integer getConfidence() { return confidence; }
}
