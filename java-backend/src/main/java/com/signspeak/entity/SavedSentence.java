package com.signspeak.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * Stores complete sentences assembled by users in the Sentence Builder.
 */
@Entity
@Table(name = "saved_sentences")
public class SavedSentence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 500)
    private String sentence;

    @Column(name = "is_favorite", nullable = false)
    private boolean favorite = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public SavedSentence() {}

    public SavedSentence(User user, String sentence) {
        this.user = user;
        this.sentence = sentence;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public String getSentence() { return sentence; }
    public boolean isFavorite() { return favorite; }
    public void setFavorite(boolean favorite) { this.favorite = favorite; }
    public Instant getCreatedAt() { return createdAt; }
}
