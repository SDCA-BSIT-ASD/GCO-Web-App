# Manual Test Plan: Counselor: Show Student List

**Parent issue:** #44 Counselor: Show Student List
**Testing sub-issue:** #73 Show Student List [Testing]
**Tester:** _<your name>_
**Page under test:** Students List page (route: `/students`)
**Detail page:** `/students/<studentNumber>`
**API under test:** `GET /api/students`

## Test Environment

| Item | Value |
|---|---|
| Branch / commit tested | _<fill in; final run should be the merged `main`>_ |
| Browser + version | _<fill in>_ |
| Date tested | _<fill in>_ |
| Backend | Real app (`npm run dev`) with a local test database (not shared data) |
| Counselor test account | _<email of an Employee with type "Counselor">_ |
| Screen recording | _<link or attached file name>_ |

> **Do not use** the development preview URL (`/students?preview=students`). It shows fake sample data and never calls the API, so it cannot be used to verify the real data.

## Setup

1. Run the app against a separate test database (a different database name in the local `.env`), then restart `npm run dev`.
2. Log in once with the counselor's Google account, then mark that user as an Employee with type `Counselor` in the test database.
3. Add the test students below to the test database.
4. Open `/api/students` while logged in. It should return `"success": true` with the test students.

**Run order:** Scenario 01, then 03, then 04, then 02. Scenario 02 needs an empty student list, so it comes last. Re-add the students afterwards if you need to retest.

## Test Data

| Student number | Name | Program | Year level | Status |
|---|---|---|---|---|
| 202600901 | Avery Santos | Bachelor of Science in Information Technology | 2 | Regular |
| 202500417 | Liza Reyes | Bachelor of Science in Medical Technology | 4 | Irregular |
| 202400256 | Marco De Leon | Bachelor of Science in Nursing | 1 | Regular |

Use at least two students that differ in program, year level, and status.

## Automated Counterparts

Each scenario is also checked automatically with a mocked API (`tests/e2e/counselor-show-student-list.spec.ts`). The manual run is the check against the real backend and real data.

| Manual scenario | E2E test |
|---|---|
| 01 View Student List | `[SC01]` |
| 02 Empty State | `[SC02]` |
| 03 Navigate to Student Detail | `[SC03]`, `[SC03b]` |
| 04 Role Restriction | `[SC04]` |

---

## Scenario 01: View Student List

**Acceptance criterion:** AC1 (navigate to Students List page and display table)

**Preconditions**
- At least two student records exist in the database with varying programs, year levels, and statuses.
- The test account is authenticated as a counselor.

**Steps**
1. Log in as a counselor.
2. Click the **Students** option in the navbar.
3. Observe the page that loads and inspect the table.

**Expected Result**
The web app navigates to the Students List page. A table is displayed showing one row per student. Each row contains the student number, full name, email address, program, year level, and status populated with correct data. No "Add Student" button or any other management controls are visible anywhere on the page.

| Check | Expected | Actual | Pass / Fail |
|---|---|---|---|
| Navbar label | "Students" | | |
| Sidebar label | "Students" | | |
| Navigates to Students List page | URL is `/students` | | |
| Loading message | "Loading student records..." may appear briefly, then the table | | |
| No error flash | No "Unable to load student records" message appears while loading | | |
| Column headers | Student Number, Full Name, Email Address, Program, Year Level, Status | | |
| Row count | One row per student record | | |
| Row data | Matches the database values (full name = first name + last name) | | |
| Add / management controls | None visible | | |

**Notes / evidence (screenshot):** 

---

## Scenario 02: Empty State

**Acceptance criterion:** AC2 (empty state message)

**Preconditions**
- No student records exist in the database.
- The test account is authenticated as a counselor.

**Steps**
1. Log in as a counselor.
2. Click the **Students** option in the navbar.
3. Observe the page that loads.

**Expected Result**
The Students List page renders with no student rows. An empty state message ("No student records found.") is displayed indicating no students are currently on record.

| Check | Expected | Actual | Pass / Fail |
|---|---|---|---|
| Page renders | Students List page loads without errors | | |
| Student rows | None | | |
| Empty state message | "No student records found." is shown (as a single row under the table headers) | | |
| Error message | None | | |

**Notes / evidence (screenshot):** 

---

## Scenario 03: Navigate to Student Detail

**Acceptance criterion:** AC3 (select a student, navigate to detail page)

**Preconditions**
- At least one student record exists in the database.
- The test account is authenticated as a counselor and is on the Students List page.

**Steps**
1. Note the name and student number of a specific student in the list.
2. Click on that student's row.
3. Observe the page that loads.

**Expected Result**
The web app navigates to the student's detail page (`/students/<studentNumber>`). The detail page displays the same student number that was noted in step 1.

| Check | Expected | Actual | Pass / Fail |
|---|---|---|---|
| Name noted in step 1 | _<record here>_ | | |
| Student number noted in step 1 | _<record here>_ | | |
| Click on the row (not on the link) | Navigates to `/students/<studentNumber>` | | |
| Click on the student number link | Navigates to the same page, once (no double navigation; one Back press returns to the list) | | |
| Detail page student number | Same as noted in step 1 | | |
| Detail page back link | "Back to Students" returns to `/students` | | |

**Known limitation (current build):** the detail page is a placeholder. It shows "Student details are not available yet." and the student number only, **not the student's name**. Record the student's name as _Not yet implemented_ and do not fail AC3 for it.

**Notes / evidence (screenshot):** 

---

## Scenario 04: Role Restriction (No Admin Controls)

**Acceptance criterion:** Notes section (counselor list is read-only)

**Preconditions**
- The test account is authenticated as a counselor.

**Steps**
1. Navigate to the Students List page.
2. Inspect the page thoroughly for any buttons or links that would allow adding, editing, or deleting a student record.

**Expected Result**
No such controls exist. The page is entirely read-only from the counselor's perspective. (The student number in each row is a link to that student's detail page. That is expected and is not a management control.)

| Check | Expected | Actual | Pass / Fail |
|---|---|---|---|
| "Add Student" button | Not present | | |
| Edit controls | Not present | | |
| Delete controls | Not present | | |
| Search / filter controls | Not present (out of scope for this feature) | | |
| Links on the page | Only the per-row student number links to `/students/<studentNumber>` | | |

**Notes / evidence (screenshot):** 

**Optional extra check (non-counselor access):** change the test account's employee type to something other than `Counselor`, then reload `/students`. The page should show "Counselor access required." and no student data. Set the type back to `Counselor` afterwards.

---

## Summary

| Scenario | Result | Defects raised |
|---|---|---|
| 01 View Student List | | |
| 02 Empty State | | |
| 03 Navigate to Student Detail | | |
| 04 Role Restriction | | |
