-- ============================================================================
-- SignSpeak AI — MySQL Database Schema (signspeak_db)
-- Compatible with MySQL 8.0+ / Hibernate ORM (Spring Data JPA)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS signspeak_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE signspeak_db;

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL COMMENT 'BCrypt hashed password',
    role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. Recognition History table
CREATE TABLE IF NOT EXISTS recognition_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    recognized_text VARCHAR(200) NOT NULL,
    recognition_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    recognition_type ENUM('LIVE_CAMERA', 'IMAGE_UPLOAD', 'SERVER_API', 'CUSTOM_KNN') NOT NULL DEFAULT 'LIVE_CAMERA',
    confidence TINYINT UNSIGNED NULL COMMENT '0-100 model confidence when available',
    CONSTRAINT fk_history_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_history_user_date (user_id, recognition_date DESC)
) ENGINE=InnoDB;

-- 3. Sign Dictionary table
CREATE TABLE IF NOT EXISTS sign_dictionary (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sign_name VARCHAR(50) NOT NULL UNIQUE,
    meaning VARCHAR(120) NOT NULL,
    description VARCHAR(400) NOT NULL,
    image_url VARCHAR(500) NULL,
    category ENUM('Alphabet', 'Numbers', 'Common Words', 'Custom') NOT NULL DEFAULT 'Common Words',
    supported_by_model BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sign_category (category)
) ENGINE=InnoDB;

-- 4. Saved Sentences table
CREATE TABLE IF NOT EXISTS saved_sentences (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    sentence VARCHAR(500) NOT NULL,
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sentences_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_sentences_user_date (user_id, created_at DESC)
) ENGINE=InnoDB;

-- Initial documented static sign dictionary (16 gestures)
-- NOTE: Does NOT claim full Indian Sign Language (ISL) or ASL sentence grammar coverage.
INSERT INTO sign_dictionary (sign_name, meaning, description, image_url, category, supported_by_model) VALUES
('Hello', 'Open palm greeting', 'Raise one hand facing the camera with all five fingers extended and slightly separated.', '', 'Common Words', TRUE),
('Yes', 'Affirmation / Closed fist (ASL A/S)', 'Curl all four fingers into the palm with the thumb resting beside the index finger.', '', 'Common Words', TRUE),
('No', 'Pinch / Negative check', 'Bring thumb tip and index fingertip close together while curling remaining fingers.', '', 'Common Words', TRUE),
('Good', 'Thumbs up / Approval', 'Close four fingers into a fist and point the thumb clearly upward.', '', 'Common Words', TRUE),
('Bad', 'Thumbs down / Disapproval', 'Close four fingers into a fist and point the thumb clearly downward.', '', 'Common Words', TRUE),
('I Love You', 'ILY expression', 'Extend thumb, index, and pinky fingers while folding middle and ring fingers.', '', 'Common Words', TRUE),
('Peace', 'Victory / Number 2 / ASL V', 'Raise index and middle fingers in a V shape while folding remaining fingers.', '', 'Common Words', TRUE),
('OK', 'Acknowledgment / Okay', 'Touch thumb tip and index tip into a circle with middle, ring, and pinky extended.', '', 'Common Words', TRUE),
('B', 'Alphabet letter B', 'Hold four fingers straight upright together with thumb folded across palm.', '', 'Alphabet', TRUE),
('I', 'Alphabet letter I', 'Make a closed fist and extend only the pinky finger upward.', '', 'Alphabet', TRUE),
('L', 'Alphabet letter L', 'Point index finger straight up and extend thumb out at 90 degrees.', '', 'Alphabet', TRUE),
('U', 'Alphabet letter U', 'Extend index and middle fingers upright pressed together.', '', 'Alphabet', TRUE),
('Y', 'Alphabet letter Y / Call Me', 'Fold index, middle, and ring fingers while extending thumb and pinky.', '', 'Alphabet', TRUE),
('One', 'Number 1 / Index point', 'Extend only the index finger upward while curling other fingers.', '', 'Numbers', TRUE),
('Three', 'Number 3 / ASL W', 'Extend index, middle, and ring fingers upward with pinky and thumb folded.', '', 'Numbers', TRUE),
('Four', 'Number 4', 'Extend all four fingers slightly apart with thumb folded into the palm.', '', 'Numbers', TRUE);
