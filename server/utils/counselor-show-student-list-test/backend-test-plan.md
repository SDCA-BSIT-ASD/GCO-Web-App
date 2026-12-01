# Backend Test Plan: Counselor - Show Student List

**GitHub Issue:** #44 (testing sub-issue #73)  
**Feature:** Counselor: Show Student List  
**Scope:** Backend  
**Status:** Implemented - automated tests written  
**Last run:** _<date / commit>_  
**Test location:** `server/utils/counselor-show-student-list-test/` (`unit-backend.test.ts`, `integration.test.ts`)

## 1. Testing Objective

Verify that `GET /api/students` returns the correct student data to authenticated counselors and correctly rejects unauthenticated users and users without counselor authorization.

## 2. API Contract

**Endpoint:** `GET /api/students`

**Request body:** None

**Success response:** HTTP `200`

```json
{
  "success": true,
  "data": [
    {
      "studentNumber": "202600901",
      "firstName": "Avery",
      "lastName": "Santos",
      "emailAddress": "avery.santos@sdca.edu.ph",
      "programName": "Bachelor of Science in Information Technology",
      "yearLevel": 2,
      "status": "Regular"
    }
  ]
}
```

**Failure responses:**

| Case | Status | Body |
|---|---|---|
| No valid session | `401` | `{ "success": false, "message": "Authentication required." }` |
| Signed in, but not a counselor | `403` | `{ "success": false, "message": "Counselor access required." }` |

A user counts as a counselor when an `Employee` record with `type: "Counselor"` matches the session's `emailAddress`. The session is read from the signed `gco_session` cookie.

### Student Record Shape

Each returned student record contains exactly these fields and no others:

- `studentNumber` (string)
- `firstName` (string)
- `lastName` (string)
- `emailAddress` (string)
- `programName` (string)
- `yearLevel` (number)
- `status` (string)

## 3. Test Scenarios and Traceability

| Test ID | Scenario | Expected Result | Automated in |
|---|---|---|---|
| BE-01 | An authenticated counselor sends `GET /api/students`. | HTTP `200` with `success: true` and a data array. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-02 | Student records exist in the database. | All student records are returned. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-03 | No student records exist. | HTTP `200` with `success: true` and `data: []`. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-04 | A request is made without an authenticated session. | HTTP `401` with `Authentication required.` and no `data`. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-05 | A signed-in student or other non-counselor sends the request. | HTTP `403` with `Counselor access required.` and no `data`. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-06 | The response object is inspected. | Each record contains exactly the agreed field names. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-07 | The response field types are inspected. | `yearLevel` is a number; the other fields are strings. | `unit-backend.test.ts` |
| BE-08 | The endpoint is called with no request body. | The request succeeds for an authorized counselor. | `integration.test.ts` |
| BE-09 | Stored documents contain extra fields. | `_id`, `__v`, `googleId`, `createdAt`, and `updatedAt` are not returned. | `unit-backend.test.ts` |
| BE-10 | The session cookie has a tampered signature. | HTTP `401`; no student data is returned. | `integration.test.ts` |
| BE-11 | An employee whose type is not `Counselor` sends the request. | HTTP `403`; no student data is returned. | `integration.test.ts`, `unit-backend.test.ts` |
| BE-12 | Access is denied. | The student database is never queried. | `unit-backend.test.ts` |

## 4. Unit Testing (`unit-backend.test.ts`, 14 tests)

The database, session lookup, and status helper are mocked, so only the logic under test runs.

### Endpoint Response (`server/api/students.get.ts`)

- Returns a list of student records with the correct object shape (exact seven fields).
- Uses the correct field types.
- Does not leak internal fields (`_id`, `__v`, `googleId`, timestamps).
- Returns an empty array, not an error, when no records exist.
- Does not set an error status for an authorized counselor.
- Rejects unauthenticated requests (401) and non-counselors (403) without querying students.

### Role Check (`server/utils/counselor-auth.ts`)

- Returns 401 when there is no session user, no `emailAddress`, an empty `emailAddress`, or a non-string `emailAddress`.
- Returns 403 for a signed-in user with no matching counselor record (for example, a student).
- Looks up only `Employee` records of type `Counselor` matching the session email.
- Returns no error when a matching counselor exists.

## 5. Integration Testing (`integration.test.ts`, 6 tests)

These tests start a real HTTP server and send real requests. The route, cookie parsing, session signature check, role check, and handler are all real. **Only the database is replaced** by an in-memory fake, so the tests never touch real MongoDB data. Behavior against the real database is checked by the manual test plan and the E2E test.

### BE-INT-01: Counselor With Student Records

**Preconditions:** student records exist; a valid counselor session cookie is sent.

**Steps:** send `GET /api/students`; inspect the status code and body.

**Expected Result:** HTTP `200`, `success: true`, and a data array whose records have exactly the seven agreed fields with the expected values.

### BE-INT-02: Counselor With No Student Records

**Preconditions:** no student records exist; a valid counselor session cookie is sent.

**Steps:** send `GET /api/students`; inspect the body.

**Expected Result:** HTTP `200` and the body below.

```json
{
  "success": true,
  "data": []
}
```

### BE-INT-03: No Authentication

**Preconditions:** student records exist; no session cookie is sent.

**Steps:** send `GET /api/students` without a cookie.

**Expected Result:** HTTP `401` with `{ "success": false, "message": "Authentication required." }` and no `data` property.

### BE-INT-04: Tampered Session Cookie

**Preconditions:** a session cookie whose signature has been altered.

**Steps:** send `GET /api/students` with that cookie.

**Expected Result:** HTTP `401` and no `data` property.

### BE-INT-05: Signed-In Non-Employee (Student)

**Preconditions:** a valid session for a user who has no employee record.

**Steps:** send `GET /api/students`.

**Expected Result:** HTTP `403` with `Counselor access required.` and no `data` property.

### BE-INT-06: Employee That Is Not a Counselor

**Preconditions:** a valid session for an employee whose type is not `Counselor`.

**Steps:** send `GET /api/students`.

**Expected Result:** HTTP `403` and no `data` property.

## 6. How to Run

Run the backend files one at a time (the folder also holds the frontend test, which needs the frontend branch):

```
npx vitest run server/utils/counselor-show-student-list-test/unit-backend.test.ts
npx vitest run server/utils/counselor-show-student-list-test/integration.test.ts
```

Expected: 14 unit tests and 6 integration tests pass.

## 7. Completion Criteria

Backend testing is complete when:

- All backend unit tests and integration tests pass.
- Counselors receive the correct data shape, and empty results return `data: []`.
- Unauthenticated requests are rejected with 401 and non-counselors with 403, with no student data in either response.
- The manual test plan scenarios have been run against the real database.