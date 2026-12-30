# SignSpeak AI — AI-Based Sign Language Recognition System

A full-stack academic mini project featuring real-time MediaPipe 21-point hand landmark detection, a modular geometric & KNN gesture classification engine, Web Speech API text-to-speech synthesis, sentence building, sign dictionary management, user authentication, and a complete **Java 17 + Spring Boot 3 + MySQL** backend.

## Architecture Overview

```text
Browser (Webcam + MediaPipe HandLandmarker + Web Speech API)
      │  POST /api/recognition/predict  (21 {x, y, z} landmarks)
      ▼
Java Spring Boot REST API (com.signspeak)
  ├── controller/   AuthController, RecognitionController, SignDictionaryController
  ├── service/      AuthService, RecognitionService, SignRecognitionEngine
  ├── repository/   Spring Data JPA Interfaces (MySQL / Hibernate ORM)
  ├── entity/       User, RecognitionHistory, SignDictionary, SavedSentence
  ├── dto/          Validated request/response records
  ├── security/     Spring Security, BCrypt, Stateless JWT Filter
  └── exception/    GlobalExceptionHandler (@RestControllerAdvice)
      │
      ▼
MySQL 8 Database (signspeak_db)
  users · recognition_history · sign_dictionary · saved_sentences
```

## AI Model Transparency & Modularity

- Uses **Google MediaPipe Tasks Vision (`HandLandmarker`)** to extract 21 real 3D hand coordinates directly from the user's webcam.
- Does **not** generate random or fake gesture predictions.
- Ships with a deterministic **LandmarkGeometryClassifier** supporting **16 documented static one-hand gestures** (`Hello`, `Yes`, `No`, `Good`, `Bad`, `I Love You`, `Peace`, `OK`, `B`, `I`, `L`, `U`, `Y`, `One`, `Three`, `Four`).
- Does **not** claim complete Indian Sign Language (ISL) or ASL continuous sentence coverage.
- **How to plug in a trained ML model (TensorFlow / PyTorch / ONNX / Python FastAPI):**
  1. Implement the `SignRecognitionEngine` Java interface (`predict(List<LandmarkDto> landmarks)`).
  2. Call your trained model (e.g., ONNX Runtime Java API or an internal Python inference service).
  3. Annotate your new bean with `@Primary` so Spring injects it automatically without changing any controller or frontend code.

## Setup Instructions (VS Code / IntelliJ IDEA)

### Prerequisites
- Java 17+ (`java -version`)
- Apache Maven 3.9+ (`mvn -version`)
- MySQL 8.0+

### 1. Create the MySQL Database
```bash
mysql -u root -p < database.sql
```

### 2. Configure Environment Variables
```bash
export DB_URL="jdbc:mysql://localhost:3306/signspeak_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"
export JWT_SECRET="$(openssl rand -base64 32)"
```

### 3. Run the Spring Boot Backend
- **IntelliJ IDEA**: Open the `java-backend/` folder as a Maven project, set the environment variables in the Run Configuration, and run `SignSpeakApplication.java`.
- **VS Code**: Install the *Extension Pack for Java* and *Spring Boot Extension Pack*, open `java-backend/`, and run:
```bash
mvn spring-boot:run
```

The API will start on `http://localhost:8080`.

### 4. Run Tests
```bash
mvn test
```

## Required Dataset for Full Continuous ISL / ASL Coverage
To expand beyond the 16 static hand poses to continuous regional sign language:
1. Collect consented, multi-signer video datasets (e.g., INCLUDE, WLASL, or custom campus recordings covering diverse lighting & skin tones).
2. Extract sequential MediaPipe hand + pose landmark frames (`T x 63` or `T x 162`).
3. Train a sequence classifier (BiLSTM, GRU, or Transformer Encoder) in PyTorch/TensorFlow.
4. Export to ONNX and plug into `SignRecognitionEngine`.
