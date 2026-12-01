# Frontend Test Plan: Counselor - Show Student List

**GitHub Issue:** #44 (testing sub-issue #73)  
**Feature:** Counselor: Show Student List  
**Scope:** Frontend  
**Status:** Implemented - component tests and E2E tests written  
**Last run:** _<date / commit>_  
**Test locations:** `server/utils/counselor-show-student-list-test/unit-frontend.test.ts` and `tests/e2e/counselor-show-student-list.spec.ts`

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
| FE-01 | A counselor views the navbar. | A "Students" navigation option is visible. | E2E `[SC01]`; Manual Scenario 01 |
| FE-02 | A counselor clicks Students in the navbar. | The application navigates to the Students List page (`/students`). | E2E `[SC01]`; Manual Scenario 01 |
| FE-03 | The page loads successfully with records. | A table displays one row per student. | `unit-frontend.test.ts`; E2E `[SC01]` |
| FE-04 | Student table columns are displayed. | Columns: Student Number, Full Name, Email Address, Program, Year Level, Status. | `unit-frontend.test.ts`; E2E `[SC01]` |
| FE-05 | The page is loading student data. | The message "Loading student records..." is displayed. | `app/pages/students/index.test.ts` (teammate) |
| FE-06 | The API returns no student records. | "No student records found." is displayed and no student rows appear. | `unit-frontend.test.ts`; E2E `[SC02]`; `app/pages/students/index.test.ts` |
| FE-07 | The API request fails. | A clear error message is displayed. | `app/pages/students/index.test.ts` (teammate) |
| FE-08 | A counselor clicks a student row. | The application navigates to `/students/<studentNumber>` for that student. | `unit-frontend.test.ts`; E2E `[SC03]`, `[SC03b]` |
| FE-09 | A counselor views the page. | No Add Student, edit, delete, or other management controls are displayed. | `unit-frontend.test.ts`; E2E `[SC04]` |
| FE-10 | A counselor views the page. | No search or filter controls are displayed for this feature. | `unit-frontend.test.ts` (no inputs, selects, or forms); E2E `[SC04]` |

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

## 5. E2E Testing (`tests/e2e/counselor-show-student-list.spec.ts`, 5 tests + 1 todo)

The E2E spec follows the team's `academic-programs.spec.ts` approach: the real Nuxt app runs in a real browser, and the browser's API calls (`/api/auth/session` and `/api/students`) are intercepted with `page.route()`. No database or Google login is needed.

**Limitation:** because the API is mocked, these tests verify the user interface flow only. Behavior against the real backend and database is verified by the integration tests and by the manual test plan (`manual-test-plan.md`).

| E2E test | Scenario | What it checks |
|---|---|---|
| `[SC01]` | FE-E2E-01 / Manual 01 | Clicking Students opens `/students`; six column headers, one row per student, correct cell values, no "Add Student". |
| `[SC02]` | FE-E2E-02 / Manual 02 | An empty list shows only the "No student records found." row, with no student links and no error text. |
| `[SC03]` | FE-E2E-03 / Manual 03 | Clicking a row opens `/students/<studentNumber>`; the detail page shows the student number; "Back to Students" returns to the list. |
| `[SC03b]` | FE-E2E-03 / Manual 03 | Clicking the student number link opens the detail page once (Back returns to the list). |
| `[SC03c]` (todo) | FE-E2E-03 / Manual 03 | The detail page shows the same student name. Pending: the detail page is a placeholder. |
| `[SC04]` | Manual 04 | No add, edit, or delete buttons or links; no forms or inputs; the only table links go to student detail pages. |

## 6. Known Gaps

- **Student name on the detail page:** not displayed by the current placeholder, so it cannot be verified yet (`[SC03c]` is a todo).
- **Very long names or program names:** no test checks how the table renders them.
- **Real backend:** the E2E tests mock the API, so end-to-end behavior with real data is checked only by the manual scenarios.
- **Loading flash:** whether an error message briefly appears before the data arrives is checked manually (Manual Scenario 01).
- **Duplicate Students links:** the navbar and the sidebar both have a "Students" link, and the E2E spec clicks the first one it finds.

## 7. How to Run

Both the component test and the E2E test import or render the Students page, so the frontend branch must be merged into the branch you test on.

```
npx vitest run server/utils/counselor-show-student-list-test/unit-frontend.test.ts
npx vitest run --project e2e tests/e2e/counselor-show-student-list.spec.ts
```

Expected: 10 component tests pass; 5 E2E tests pass and 1 is a todo. The first E2E run builds the app and takes a minute or two. If Playwright reports that a browser executable is missing, run `npx playwright install chromium` and try again.

## 8. Recommended Tools

- Vitest
- Vue Test Utils
- `@nuxt/test-utils` with Playwright (E2E)
- Visual Studio Code

## 9. Completion Criteria

Frontend testing is complete when:

- Students navigation works for counselors.
- The student table displays the required columns and data.
- The empty state works correctly, and the loading and error states are covered.
- Clicking a student row opens that student's detail page.
- The page remains read-only, with no search or filter controls.
- The component tests and E2E tests pass on the merged branch, and the manual scenarios have been run.