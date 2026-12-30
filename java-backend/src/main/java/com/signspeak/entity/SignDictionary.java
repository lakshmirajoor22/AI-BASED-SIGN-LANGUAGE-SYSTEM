package com.signspeak.entity;

import jakarta.persistence.*;

/**
 * Represents a supported gesture in the SignSpeak AI dictionary.
 */
@Entity
@Table(name = "sign_dictionary")
public class SignDictionary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sign_name", nullable = false, unique = true, length = 50)
    private String signName;

    @Column(nullable = false, length = 120)
    private String meaning;

    @Column(nullable = false, length = 400)
    private String description;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(nullable = false, length = 32)
    private String category;

    @Column(name = "supported_by_model", nullable = false)
    private boolean supportedByModel = true;

    public SignDictionary() {}

    public SignDictionary(String signName, String meaning, String description, String imageUrl, String category, boolean supportedByModel) {
        this.signName = signName;
        this.meaning = meaning;
        this.description = description;
        this.imageUrl = imageUrl;
        this.category = category;
        this.supportedByModel = supportedByModel;
    }

    public Long getId() { return id; }
    public String getSignName() { return signName; }
    public String getMeaning() { return meaning; }
    public String getDescription() { return description; }
    public String getImageUrl() { return imageUrl; }
    public String getCategory() { return category; }
    public boolean isSupportedByModel() { return supportedByModel; }
}
