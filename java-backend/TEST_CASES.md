# SignSpeak AI — Sample Test Cases

| Test ID | Module | Scenario | Expected Result |
|---------|--------|----------|-----------------|
| TC-01 | Auth | Register with valid name, email, and strong password (`>= 8` chars with letter + digit) | HTTP `201 Created`, password hashed in DB, Bearer token returned. |
| TC-02 | Auth | Register with duplicate email | HTTP `409 Conflict` with clear error message. |
| TC-03 | Auth | Login with wrong password | HTTP `401 Unauthorized`, generic `"Invalid email or password."` |
| TC-04 | Recognition | Send 21 landmarks representing open palm (`Hello`) | `recognized: true`, `label: "Hello"`, confidence `>= 90`. |
| TC-05 | Recognition | Send 21 landmarks representing closed fist + thumb up (`Good`) | `recognized: true`, `label: "Good"`. |
| TC-06 | Recognition | Send invalid landmark array (e.g., 5 points instead of 21) | HTTP `400 Bad Request` (`INVALID_LANDMARKS`). |
| TC-07 | Recognition | Show webcam without hand in frame | Displays `"No hand detected"` — never emits random words. |
| TC-08 | TTS | Click **Speak Word** or **Speak Sentence** with rate `1.2x` | Web Speech API speaks text using selected voice and speed. |
| TC-09 | Sentence Builder | Add `Hello`, `Good`, `Peace`, remove `Good`, save sentence | Remaining sentence `"Hello Peace"` saved to DB and shown in History. |
| TC-10 | Dictionary | Search `"thumb"` and filter category `Common Words` | Shows matching entries (`Good`, `Bad`, `OK`, `I Love You`). |
| TC-11 | History | Delete a history record belonging to signed-in user | Record removed from DB and disappears immediately from list. |
| TC-12 | Admin | Add a new sign entry (`Please`) via Admin Dashboard | Sign appears in `/api/signs` and on Dictionary page. |
| TC-13 | Security | Non-admin attempts `POST /api/signs` | HTTP `403 Forbidden`. |
