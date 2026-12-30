package com.signspeak.repository;

import com.signspeak.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repositories for MySQL CRUD access.
 * Each interface can also be placed in its own file for standard Maven projects.
 */
public final class Repositories {

    private Repositories() {}

    public interface UserRepository extends JpaRepository<User, Long> {
        Optional<User> findByEmailIgnoreCase(String email);
        boolean existsByEmailIgnoreCase(String email);
    }

    public interface RecognitionHistoryRepository extends JpaRepository<RecognitionHistory, Long> {
        List<RecognitionHistory> findByUserIdOrderByRecognitionDateDesc(Long userId);
    }

    public interface SignDictionaryRepository extends JpaRepository<SignDictionary, Long> {
        List<SignDictionary> findByCategoryIgnoreCase(String category);
        boolean existsBySignNameIgnoreCase(String signName);
    }

    public interface SavedSentenceRepository extends JpaRepository<SavedSentence, Long> {
        List<SavedSentence> findByUserIdOrderByCreatedAtDesc(Long userId);
    }
}
