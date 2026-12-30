package com.signspeak.service;

import com.signspeak.dto.ApiDtos.LandmarkDto;
import com.signspeak.dto.ApiDtos.PredictionResponse;
import java.util.List;

/**
 * Modular AI inference interface.
 * Implement this interface to connect a trained TensorFlow/ONNX/PyTorch model
 * or an external Python FastAPI inference microservice without modifying controllers.
 */
public interface SignRecognitionEngine {
    String getEngineName();
    PredictionResponse predict(List<LandmarkDto> landmarks);
}
