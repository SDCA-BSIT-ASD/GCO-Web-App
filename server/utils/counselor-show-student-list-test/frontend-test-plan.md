# Frontend Test Plan: Counselor - Show Student List

**GitHub Issue:** #44 (testing sub-issue #73)  
**Feature:** Counselor: Show Student List  
**Scope:** Frontend  
**Status:** Component tests implemented; E2E test planned  
**Last run:** _<date / commit>_

## 1. Testing Objective

Verify that authenticated counselors can open the Students List page, view student records, see loading, empty, and error states, navigate to a student's detail page, and use the page in a read-only manner.

## 2. Pages Under Test

| Page | Route | File |
|---|---|---|
| Students List | `/students` | `app/pages/students/index.vue` |
| Student Details (placeholder) | `/students/<studentNumber>` | `app/pages/students/[studentNumber].vue` |

The navbar and sidebar both show a **Students** link to `/students`. The list page loads data from `GET /api/students`.

## 3. Functional Test Scenarios and Traceability

| Test ID | Scenario | Expected Result | Covered by |
|---|---|---|---|
| FE-01 | A counselor views the navbar. | A "Students" navigation option is visible. | Manual Scenario 01; E2E (planned) |
| FE-02 | A counselor clicks Students in the navbar. | The application navigates to the Students List page (`/students`). | Manual Scenario 01; E2E (planned) |
| FE-03 | The page loads successfully with records. | A table displays one row per student. | `unit-frontend.test.ts` |
| FE-04 | Student table columns are displayed. | Columns: Student Number, Full Name, Email Address, Program, Year Level, Status. | `unit-frontend.test.ts` |
| FE-05 | The page is loading student data. | The message "Loading student records..." is displayed. | `app/pages/students/index.test.ts` (teammate) |
| FE-06 | The API returns no student records. | The message "No student records found." is displayed and no student rows appear. | `unit-frontend.test.ts`, `app/pages/students/index.test.ts` |
| FE-07 | The API request fails. | A clear error message is displayed. | `app/pages/students/index.test.ts` (teammate) |
| FE-08 | A counselor clicks a student row. | The application navigates to `/students/<studentNumber>` for that student. | `unit-frontend.test.ts`, `app/pages/students/index.test.ts` |
| FE-09 | A counselor views the page. | No Add Student, edit, delete, or other management controls are displayed. | `unit-frontend.test.ts` |
| FE-10 | A counselor views the page. | No search or filter controls are displayed for this feature. | `unit-frontend.test.ts` (no inputs, selects, or forms) |

## 4. Component Testing (`unit-frontend.test.ts`, 10 tests)

The page is mounted with Nuxt's auto-imports (`useFetch`, `useRoute`, `navigateTo`) stubbed, so no server or database is needed.

### Student List Table

- All six column headings are rendered in the agreed order.
- One row is rendered per student, with no extra or empty-state row.
- Every row shows the correct values, and the full name is the first name followed by the last name.
- Multiple students (different programs, year levels, and statuses) render as separate rows.

### Empty State

- When the list is empty, a single row shows "No student records found." and spans all six columns.
- No student rows or student links are rendered.
- The table headers are still rendered.

### Read-Only Behavior

- No buttons, forms, inputs, selects, or text areas are rendered.
- No Add, Edit, Delete, or Remove wording appears on the page.
- The only links are the per-row student number links to `/students/<studentNumber>`.

### Navigation

- Clicking a row navigates to that student's detail path and not to another row's.
- Clicking the student number link does not also trigger the row's navigation.

### Covered by the Frontend Teammate's Tests

`app/pages/students/index.test.ts` already covers the loading message, the API error message, an unsuccessful API response, the development preview mode, and the detail page placeholder. The tests above do not repeat these.

## 5. Integration and E2E Scenarios

These flows are run by hand using the manual test plan (`manual-test-plan.md`, Scenarios 01 to 04). The E2E spec `tests/e2e/counselor-show-student-list.spec.ts` will automate them. **Status: planned.**

### FE-E2E-01: View Student List (Manual Scenario 01)

**Preconditions:** at least two student records exist; the user is authenticated as a counselor.

**Steps:**

1. Log in as a counselor.
2. Click Students in the navbar.
3. Inspect the Students List page.

**Expected Result:** the page opens at `/students` and displays one row per student with all required columns and correct values. No management controls are visible.

### FE-E2E-02: Empty Student List (Manual Scenario 02)

**Preconditions:** no student records exist; the user is authenticated as a counselor.

**Steps:**

1. Log in as a counselor.
2. Click Students in the navbar.
3. Inspect the page.

**Expected Result:** the page displays "No student records found." and no student rows.

### FE-E2E-03: Navigate to Student Detail (Manual Scenario 03)

**Preconditions:** at least one student record exists; the user is authenticated as a counselor.

**Steps:**

1. Open the Students List page.
2. Note a student's name and student number.
3. Click that student's row.

**Expected Result:** the application navigates to `/students/<studentNumber>`, and the detail page shows the same student number. The detail page is currently a placeholder ("Student details are not available yet.") and does not show the student's name; the name check is marked _not yet implemented_ until that feature is built.

## 6. Known Gaps

- **Student name on the detail page:** not displayed by the current placeholder, so it cannot be verified yet.
- **Very long names or program names:** no test checks how the table renders them.
- **Navbar and sidebar:** the "Students" labels are verified manually and by the planned E2E test, not by a component test.
- **Loading flash:** whether an error message briefly appears before the data arrives is checked manually (Manual Scenario 01).

## 7. How to Run

```
npx vitest run tests/counselor-show-student-list/unit-frontend.test.ts
```

The frontend tests import the Students page, so the frontend branch must be merged into the branch you test on.

## 8. Recommended Tools

- Vitest
- Vue Test Utils
- Playwright (E2E, planned)
- Visual Studio Code

## 9. Completion Criteria

Frontend testing is complete when:

- Students navigation works for counselors.
- The student table displays the required columns and data.
- The empty state works correctly, and the loading and error states are covered.
- Clicking a student row opens that student's detail page.
- The page remains read-only, with no search or filter controls.
- The manual scenarios have been run and the E2E test passes.