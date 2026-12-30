# SignSpeak AI — REST API Documentation

Base URL (Java Spring Boot): `http://localhost:8080`
Base URL (Integrated Live Preview): `/api`

All protected endpoints expect the header:
```http
Authorization: Bearer <jwt_token>
```

## Authentication Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new user account (`name`, `email`, `password`). Passwords are hashed with BCrypt/scrypt. |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive a signed Bearer token + user DTO. |
| `POST` | `/api/auth/logout` | Public | Invalidate client session (stateless token cleared in memory). |
| `GET`  | `/api/user/profile` | User | Fetch current authenticated user's profile and usage counters. |

## Recognition & History Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/recognition/predict` | Public / Optional User | Classify 21 MediaPipe `{ x, y, z }` hand landmarks using the active `SignRecognitionEngine`. |
| `GET`  | `/api/recognition/history` | User | List recognition history entries belonging to the authenticated user. |
| `POST` | `/api/recognition/history` | User | Save a recognized gesture entry to MySQL (`recognizedText`, `recognitionType`, `confidence`). |
| `DELETE` | `/api/recognition/history/{id}` | Owner / Admin | Delete a recognition history record by ID. |

### Sample Request — `POST /api/recognition/predict`
```json
{
  "landmarks": [
    { "x": 0.50, "y": 0.85, "z": 0.00 },
    { "x": 0.43, "y": 0.78, "z": -0.02 }
  ]
}
```
*(Exactly 21 landmark objects are required.)*

### Sample Response
```json
{
  "success": true,
  "prediction": {
    "recognized": true,
    "label": "Hello",
    "meaning": "Open palm greeting (five fingers extended and slightly spread)",
    "confidence": 94,
    "engine": "Geometric Landmark Classifier"
  }
}
```

## Sign Dictionary & Saved Sentences Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/signs` | Public | Retrieve all supported dictionary entries. |
| `GET` | `/api/signs/{id}` | Public | Fetch details for a single sign entry. |
| `POST` | `/api/signs` | Admin | Add a new supported sign to the dictionary. |
| `DELETE` | `/api/signs/{id}` | Admin | Remove a dictionary entry. |
| `GET` | `/api/sentences` | User | Retrieve saved sentences for the signed-in user. |
| `POST` | `/api/sentences` | User | Save a sentence built in the Sentence Builder. |
| `PATCH` | `/api/sentences/{id}/favorite` | Owner | Toggle favorite flag on a saved sentence. |
| `DELETE` | `/api/sentences/{id}` | Owner | Delete a saved sentence. |
