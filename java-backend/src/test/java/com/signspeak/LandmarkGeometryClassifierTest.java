package com.signspeak;

import com.signspeak.dto.ApiDtos.LandmarkDto;
import com.signspeak.dto.ApiDtos.PredictionResponse;
import com.signspeak.service.LandmarkGeometryClassifier;
import org.junit.jupiter.api.Test;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Sample JUnit 5 unit tests for the deterministic LandmarkGeometryClassifier.
 */
class LandmarkGeometryClassifierTest {

    private final LandmarkGeometryClassifier classifier = new LandmarkGeometryClassifier();

    @Test
    void rejectsInvalidLandmarkCount() {
        List<LandmarkDto> shortList = List.of(new LandmarkDto(0.5, 0.5, 0.0));
        assertThrows(IllegalArgumentException.class, () -> classifier.predict(shortList));
    }

    @Test
    void classifiesOpenPalmAsHello() {
        List<LandmarkDto> openPalm = List.of(
                new LandmarkDto(0.50, 0.90, 0.0), // 0 wrist
                new LandmarkDto(0.42, 0.80, 0.0), // 1 thumb CMC
                new LandmarkDto(0.36, 0.70, 0.0), // 2 thumb MCP
                new LandmarkDto(0.31, 0.62, 0.0), // 3 thumb IP
                new LandmarkDto(0.24, 0.54, 0.0), // 4 thumb TIP
                new LandmarkDto(0.43, 0.62, 0.0), // 5 index MCP
                new LandmarkDto(0.40, 0.48, 0.0), // 6 index PIP
                new LandmarkDto(0.38, 0.36, 0.0), // 7 index DIP
                new LandmarkDto(0.36, 0.25, 0.0), // 8 index TIP
                new LandmarkDto(0.50, 0.60, 0.0), // 9 middle MCP
                new LandmarkDto(0.50, 0.44, 0.0), // 10 middle PIP
                new LandmarkDto(0.50, 0.31, 0.0), // 11 middle DIP
                new LandmarkDto(0.50, 0.20, 0.0), // 12 middle TIP
                new LandmarkDto(0.57, 0.62, 0.0), // 13 ring MCP
                new LandmarkDto(0.60, 0.48, 0.0), // 14 ring PIP
                new LandmarkDto(0.62, 0.36, 0.0), // 15 ring DIP
                new LandmarkDto(0.64, 0.25, 0.0), // 16 ring TIP
                new LandmarkDto(0.64, 0.67, 0.0), // 17 pinky MCP
                new LandmarkDto(0.69, 0.56, 0.0), // 18 pinky PIP
                new LandmarkDto(0.73, 0.47, 0.0), // 19 pinky DIP
                new LandmarkDto(0.77, 0.39, 0.0)  // 20 pinky TIP
        );
        PredictionResponse res = classifier.predict(openPalm);
        assertTrue(res.recognized());
        assertEquals("Hello", res.label());
        assertNotNull(res.confidence());
        assertTrue(res.confidence() >= 90);
    }
}
