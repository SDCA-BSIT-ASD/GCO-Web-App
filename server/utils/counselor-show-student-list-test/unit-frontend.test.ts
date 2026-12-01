// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import StudentListPage from '../../../app/pages/students/index.vue'

// ---------------------------------------------------------------------------
// Unit tests (frontend) for Counselor: Show Student List
//
// The page is mounted with Nuxt's auto-imports (useFetch, useRoute, navigateTo)
// stubbed, so no server or database is needed. Loading / error / preview-mode
// states are already covered in app/pages/students/index.test.ts; these tests
// cover the sub-issue's requirements with several students at once.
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

const NuxtLinkStub = {
  props: ['to'],
  template: '<a :href="to"><slot /></a>'
}

function mountPage(list: Student[]) {
  const navigateTo = vi.fn()

  vi.stubGlobal('useRoute', () => ({ query: {} }))
  vi.stubGlobal('navigateTo', navigateTo)
  vi.stubGlobal(
    'useFetch',
    vi.fn().mockReturnValue({
      data: ref({ success: true, data: list }),
      pending: ref(false),
      error: ref(null)
    })
  )

  const wrapper = mount(StudentListPage, {
    global: { stubs: { NuxtLink: NuxtLinkStub } }
  })

  return { wrapper, navigateTo }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Student List page (frontend unit)', () => {
  describe('table columns and rows', () => {
    it('renders the columns: Student Number, Full Name, Email Address, Program, Year Level, Status', () => {
      const { wrapper } = mountPage(students)

      expect(wrapper.findAll('thead th').map((header) => header.text())).toEqual([
        'Student Number',
        'Full Name',
        'Email Address',
        'Program',
        'Year Level',
        'Status'
      ])
    })

    it('renders one row per student, with no extra or empty-state row', () => {
      const { wrapper } = mountPage(students)

      expect(wrapper.findAll('tbody tr')).toHaveLength(students.length)
      expect(wrapper.text()).not.toContain('No student records found.')
    })

    it('renders correct data in every row, with full name = first name + last name', () => {
      const { wrapper } = mountPage(students)
      const rows = wrapper.findAll('tbody tr')

      students.forEach((student, index) => {
        expect(rows[index].findAll('td').map((cell) => cell.text())).toEqual([
          student.studentNumber,
          `${student.firstName} ${student.lastName}`,
          student.emailAddress,
          student.programName,
          String(student.yearLevel),
          student.status
        ])
      })
    })
  })

  describe('read-only page (no management controls)', () => {
    it('renders no buttons, forms or inputs', () => {
      const { wrapper } = mountPage(students)

      expect(wrapper.findAll('button')).toHaveLength(0)
      expect(wrapper.findAll('form')).toHaveLength(0)
      expect(wrapper.findAll('input, select, textarea')).toHaveLength(0)
    })

    it('has no Add / Edit / Delete / Remove wording anywhere on the page', () => {
      const { wrapper } = mountPage(students)

      expect(wrapper.text()).not.toMatch(/\b(add|edit|delete|remove)\b/i)
    })

    it('only links to student detail pages (one link per student, nothing else)', () => {
      const { wrapper } = mountPage(students)
      const hrefs = wrapper.findAll('a').map((link) => link.attributes('href'))

      expect(hrefs).toEqual(students.map((student) => `/students/${student.studentNumber}`))
    })
  })

  describe('empty state', () => {
    it('shows the empty-state message and no student rows when the list is empty', () => {
      const { wrapper } = mountPage([])
      const rows = wrapper.findAll('tbody tr')

      // the only row is the empty-state message, spanning all 6 columns
      expect(rows).toHaveLength(1)
      expect(rows[0].text()).toBe('No student records found.')
      expect(rows[0].get('td').attributes('colspan')).toBe('6')
      expect(wrapper.findAll('a')).toHaveLength(0)
    })

    it('still renders the table headers when the list is empty', () => {
      const { wrapper } = mountPage([])

      expect(wrapper.findAll('thead th')).toHaveLength(6)
    })
  })

  describe('navigation to the student detail page', () => {
    it('navigates to the clicked student, not to another row', async () => {
      const { wrapper, navigateTo } = mountPage(students)

      await wrapper.findAll('tbody tr')[1].trigger('click')

      expect(navigateTo).toHaveBeenCalledTimes(1)
      expect(navigateTo).toHaveBeenCalledWith('/students/202500417')
    })

    it('does not navigate twice when the student number link itself is clicked', async () => {
      const { wrapper, navigateTo } = mountPage(students)

      await wrapper.findAll('tbody a')[0].trigger('click')

      // the link handles the navigation; the row click handler must not also fire
      expect(navigateTo).not.toHaveBeenCalled()
    })
  })
})
