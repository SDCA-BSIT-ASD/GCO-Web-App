import type { H3Event } from 'h3'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  findStudents: vi.fn(),
  findEmployee: vi.fn(),
  getSessionUser: vi.fn()
}))

vi.mock('../models/Student', () => ({
  StudentModel: {
    find: mocks.findStudents
  }
}))

vi.mock('../models/Employee', () => ({
  EmployeeModel: {
    findOne: mocks.findEmployee
  }
}))

vi.mock('../utils/auth', () => ({
  getSessionUser: mocks.getSessionUser
}))

import getStudents from './students.get'

function createEvent(): H3Event {
  return {
    node: {
      res: {
        statusCode: 200
      }
    }
  } as unknown as H3Event
}

function mockStudentQuery(students: unknown[]) {
  const query = {
    select: vi.fn(),
    lean: vi.fn().mockResolvedValue(students)
  }
  query.select.mockReturnValue(query)
  mocks.findStudents.mockReturnValue(query)
  return query
}

describe('GET /api/students', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSessionUser.mockReturnValue({ emailAddress: 'counselor@sdca.edu.ph' })
    mocks.findEmployee.mockResolvedValue({ type: 'Counselor' })
    mockStudentQuery([])
  })

  it('returns student records with the contract fields', async () => {
    mockStudentQuery([{
      _id: 'student-id',
      studentNumber: '202600901',
      firstName: 'Avery',
      lastName: 'Santos',
      emailAddress: 'avery.santos@sdca.edu.ph',
      programName: 'Bachelor of Science in Information Technology',
      yearLevel: 2,
      status: 'Regular'
    }])

    const result = await getStudents(createEvent())

    expect(result).toEqual({
      success: true,
      data: [{
        studentNumber: '202600901',
        firstName: 'Avery',
        lastName: 'Santos',
        emailAddress: 'avery.santos@sdca.edu.ph',
        programName: 'Bachelor of Science in Information Technology',
        yearLevel: 2,
        status: 'Regular'
      }]
    })
    expect(mocks.findStudents).toHaveBeenCalledOnce()
  })

  it('returns an empty data array when no students exist', async () => {
    const result = await getStudents(createEvent())

    expect(result).toEqual({ success: true, data: [] })
  })

  it('rejects unauthenticated requests with 401', async () => {
    mocks.getSessionUser.mockReturnValue(null)
    const event = createEvent()

    const result = await getStudents(event)

    expect(event.node.res.statusCode).toBe(401)
    expect(result).toEqual({
      success: false,
      message: 'Authentication required.'
    })
    expect(mocks.findEmployee).not.toHaveBeenCalled()
    expect(mocks.findStudents).not.toHaveBeenCalled()
  })

  it('rejects authenticated non-counselors with 403', async () => {
    mocks.getSessionUser.mockReturnValue({ emailAddress: 'student@sdca.edu.ph' })
    mocks.findEmployee.mockResolvedValue(null)
    const event = createEvent()

    const result = await getStudents(event)

    expect(event.node.res.statusCode).toBe(403)
    expect(result).toEqual({
      success: false,
      message: 'Counselor access required.'
    })
    expect(mocks.findEmployee).toHaveBeenCalledWith({
      emailAddress: 'student@sdca.edu.ph',
      type: 'Counselor'
    })
    expect(mocks.findStudents).not.toHaveBeenCalled()
  })
})
