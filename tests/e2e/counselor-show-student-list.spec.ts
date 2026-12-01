import { createPage, setup, url, type NuxtPage } from '@nuxt/test-utils/e2e'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// ---------------------------------------------------------------------------
// E2E tests for Counselor: Show Student List (manual Scenarios 01 to 04).
//
// Same approach as academic-programs.spec.ts: the real Nuxt app is started in a
// real browser, and the browser's API calls are intercepted with page.route(),
// so no database or Google login is needed. Real-backend behavior is covered by
// the integration tests and by running the manual test plan against a real app.
// ---------------------------------------------------------------------------

type Student = {
  studentNumber: string
  firstName: string
  lastName: string
  emailAddress: string
  programName: string
  yearLevel: number
  status: string
}

const students: Student[] = [
  {
    studentNumber: '202600901',
    firstName: 'Avery',
    lastName: 'Santos',
    emailAddress: 'avery.santos@sdca.edu.ph',
    programName: 'Bachelor of Science in Information Technology',
    yearLevel: 2,
    status: 'Regular'
  },
  {
    studentNumber: '202500417',
    firstName: 'Liza',
    lastName: 'Reyes',
    emailAddress: 'liza.reyes@sdca.edu.ph',
    programName: 'Bachelor of Science in Medical Technology',
    yearLevel: 4,
    status: 'Irregular'
  },
  {
    studentNumber: '202400256',
    firstName: 'Marco',
    lastName: 'De Leon',
    emailAddress: 'marco.deleon@sdca.edu.ph',
    programName: 'Bachelor of Science in Nursing',
    yearLevel: 1,
    status: 'Regular'
  }
]

// NOTE: match this to what GET /api/auth/session really returns for a counselor
// (open http://localhost:3000/api/auth/session while logged in as one).
const counselorSession = {
  user: {
    emailAddress: 'counselor@school.edu.ph',
    firstName: 'Casey',
    lastName: 'Counselor',
    role: 'counselor'
  }
}

const COLUMN_HEADERS = [
  'Student Number',
  'Full Name',
  'Email Address',
  'Program',
  'Year Level',
  'Status'
]

// What the mocked GET /api/students returns. Each test sets this before opening the page.
let studentsResponse: { status: number; body: unknown } = {
  status: 200,
  body: { success: true, data: students }
}

await setup({ browser: true })

// Browser tests are slower than Vitest's 5s default, and Playwright's own waits
// (below) should give up first so their error messages are what you see.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 })

let page: NuxtPage

function clean(text: string) {
  return text.replace(/\s+/g, ' ').trim()
}

async function expectVisible(locator: ReturnType<NuxtPage['locator']>) {
  await expect.poll(() => locator.isVisible()).toBe(true)
}

// Both the navbar and the sidebar have a "Students" link, so take the first match.
async function openStudentsFromNavbar() {
  const studentsLink = page.getByRole('link', { name: 'Students', exact: true }).first()

  try {
    await studentsLink.waitFor({ state: 'visible', timeout: 10_000 })
  } catch {
    // Explain what the page looked like, so a failure is easy to diagnose
    // (for example: redirected to /login, or the link has a different label).
    const links = await page.getByRole('link').allInnerTexts()
    throw new Error(
      `Could not find a visible "Students" link. Current URL: ${page.url()}. ` +
        `Links on the page: ${JSON.stringify(links.map(clean))}`
    )
  }

  await studentsLink.click()
  await expect.poll(() => page.url()).toMatch(/\/students$/)
}

async function rowTexts(rowIndex: number) {
  const cells = await page.locator('tbody tr').nth(rowIndex).locator('td').allTextContents()
  return cells.map(clean)
}

describe('Counselor: Show Student List', () => {
  beforeEach(async () => {
    studentsResponse = { status: 200, body: { success: true, data: students } }
    page = await createPage()
    page.setDefaultTimeout(10_000)
    await page.context().addCookies([
      {
        name: 'gco_session',
        value: 'e2e-counselor-session',
        url: url('/')
      }
    ])

    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(counselorSession)
      })
    })

    await page.route('**/api/students', async (route) => {
      await route.fulfill({
        status: studentsResponse.status,
        contentType: 'application/json',
        body: JSON.stringify(studentsResponse.body)
      })
    })

    await page.goto(url('/'))
  })

  afterEach(async () => {
    await page.close()
  })

  test('[SC01] shows a table with one row per student and the correct columns', async () => {
    await openStudentsFromNavbar()

    await expect.poll(() => page.locator('tbody tr').count()).toBe(students.length)
    expect((await page.locator('thead th').allTextContents()).map(clean)).toEqual(COLUMN_HEADERS)

    for (const [index, student] of students.entries()) {
      expect(await rowTexts(index)).toEqual([
        student.studentNumber,
        `${student.firstName} ${student.lastName}`,
        student.emailAddress,
        student.programName,
        String(student.yearLevel),
        student.status
      ])
    }

    expect(await page.getByText('Add Student').count()).toBe(0)
  })

  test('[SC02] shows the empty state message when there are no student records', async () => {
    studentsResponse = { status: 200, body: { success: true, data: [] } }

    await openStudentsFromNavbar()

    await expectVisible(page.getByText('No student records found.'))
    // the only row is the empty-state message, and there are no student links
    await expect.poll(() => page.locator('tbody tr').count()).toBe(1)
    expect(await page.locator('tbody a').count()).toBe(0)
    expect(await page.getByText('Unable to load student records').count()).toBe(0)
  })

  test('[SC03] clicking a student row opens that student\'s detail page', async () => {
    await openStudentsFromNavbar()
    await expect.poll(() => page.locator('tbody tr').count()).toBe(students.length)

    const [studentNumber] = await rowTexts(1)

    // click the email cell, not the student number link
    await page.locator('tbody tr').nth(1).locator('td').nth(2).click()

    await expect.poll(() => page.url()).toMatch(new RegExp(`/students/${studentNumber}$`))
    await expectVisible(page.getByText(`Student Number: ${studentNumber}`))
    await expectVisible(page.getByText('Student details are not available yet.'))

    await page.getByRole('link', { name: 'Back to Students' }).click()
    await expect.poll(() => page.url()).toMatch(/\/students$/)
  })

  test('[SC03b] clicking the student number link opens the detail page only once', async () => {
    await openStudentsFromNavbar()
    await expect.poll(() => page.locator('tbody tr').count()).toBe(students.length)

    await page.locator('tbody a').first().click()
    await expect.poll(() => page.url()).toMatch(/\/students\/202600901$/)

    // if the row handler also fired, a second history entry would be pushed
    await page.goBack()
    await expect.poll(() => page.url()).toMatch(/\/students$/)
  })

  test.todo('[SC03c] the detail page shows the same student name (detail page is still a placeholder)')

  test('[SC04] the page is read-only: no add, edit, or delete controls', async () => {
    await openStudentsFromNavbar()
    await expect.poll(() => page.locator('tbody tr').count()).toBe(students.length)

    const managementWording = /\b(add|edit|delete|remove)\b/i
    expect(await page.getByRole('button', { name: managementWording }).count()).toBe(0)
    expect(await page.getByRole('link', { name: managementWording }).count()).toBe(0)
    expect(
      await page.locator('main button, main form, main input, main select, main textarea').count()
    ).toBe(0)

    // the only links in the table go to student detail pages
    const hrefs = await page
      .locator('tbody a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(hrefs).toEqual(students.map((student) => `/students/${student.studentNumber}`))
  })
})
