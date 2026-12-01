// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, createRouter, toWebHandler } from 'h3'

import handler from './[id].patch'

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  employeeFindOne: vi.fn(),
  studentFindById: vi.fn(),
  studentExists: vi.fn(),
  studentFindByIdAndUpdate: vi.fn(),
  userExists: vi.fn(),
  programFindOne: vi.fn()
}))

vi.mock('../../utils/auth', () => ({ getSessionUser: mocks.getSessionUser }))
vi.mock('../../models/Employee', () => ({
  EmployeeModel: { findOne: mocks.employeeFindOne }
}))
vi.mock('../../models/Student', () => ({
  StudentModel: {
    findById: mocks.studentFindById,
    exists: mocks.studentExists,
    findByIdAndUpdate: mocks.studentFindByIdAndUpdate
  }
}))
vi.mock('../../models/User', () => ({ UserModel: { exists: mocks.userExists } }))
vi.mock('../../models/AcademicProgram', () => ({
  AcademicProgramModel: { findOne: mocks.programFindOne }
}))

const router = createRouter().patch('/api/students/:id', handler)
const app = createApp().use(router)
const fetchApp = toWebHandler(app)

const STUDENT_ID = '665f1c2e9b1e8a3f4c2d1a0b'

const existingStudent = {
  _id: STUDENT_ID,
  firstName: 'Juan',
  lastName: 'Dela Cruz',
  emailAddress: 'juan.delacruz@sdca.edu.ph',
  studentNumber: 202600123,
  programName: 'Bachelor of Science in Information Technology',
  yearLevel: 3,
  status: 'Regular'
}

async function patch(body: unknown, id = STUDENT_ID) {
  const response = await fetchApp(new Request(`http://localhost/api/students/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  }))
  return { status: response.status, json: await response.json() }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getSessionUser.mockReturnValue({ emailAddress: 'admin@sdca.edu.ph' })
  mocks.employeeFindOne.mockResolvedValue({ emailAddress: 'admin@sdca.edu.ph', isAdmin: true })
  mocks.studentFindById.mockResolvedValue(existingStudent)
  mocks.studentExists.mockResolvedValue(null)
  mocks.userExists.mockResolvedValue(null)
  mocks.programFindOne.mockResolvedValue({
    programName: 'Bachelor of Science in Computer Science',
    isActive: true
  })
  mocks.studentFindByIdAndUpdate.mockImplementation(async (_id, update) => ({
    ...existingStudent,
    ...update.$set
  }))
})

describe('PATCH /api/students/:id', () => {
  describe('authorization', () => {
    it('returns 401 when there is no session', async () => {
      mocks.getSessionUser.mockReturnValue(null)

      const { status, json } = await patch({ yearLevel: 4 })

      expect(status).toBe(401)
      expect(json).toEqual({ success: false, message: 'Authentication required. Please log in.', errors: {} })
      expect(mocks.studentFindByIdAndUpdate).not.toHaveBeenCalled()
    })

    it('returns 403 when the user is not an admin', async () => {
      mocks.employeeFindOne.mockResolvedValue(null)

      const { status, json } = await patch({ yearLevel: 4 })

      expect(status).toBe(403)
      expect(json).toEqual({ success: false, message: 'You do not have permission.', errors: {} })
      expect(mocks.employeeFindOne).toHaveBeenCalledWith({ emailAddress: 'admin@sdca.edu.ph', isAdmin: true })
    })
  })

  describe('not found', () => {
    it('returns 404 for a malformed id', async () => {
      const { status, json } = await patch({ yearLevel: 4 }, 'not-an-object-id')

      expect(status).toBe(404)
      expect(json).toEqual({ success: false, message: 'Student not found.', errors: {} })
      expect(mocks.studentFindById).not.toHaveBeenCalled()
    })

    it('returns 404 when no student has the id', async () => {
      mocks.studentFindById.mockResolvedValue(null)

      const { status, json } = await patch({ yearLevel: 4 })

      expect(status).toBe(404)
      expect(json.message).toBe('Student not found.')
    })
  })

  describe('request format', () => {
    it.each([
      ['an empty object', {}],
      ['an array', [{ yearLevel: 4 }]],
      ['an unknown field', { yearLevel: 4, isAdmin: true }],
      ['a model path instead of the contract field', { emailAddress: 'a@sdca.edu.ph' }],
      ['malformed JSON', '{"yearLevel": '],
    ])('returns 400 for %s', async (_label, body) => {
      const { status, json } = await patch(body)

      expect(status).toBe(400)
      expect(json).toEqual({ success: false, message: 'Invalid request format', errors: {} })
      expect(mocks.studentFindByIdAndUpdate).not.toHaveBeenCalled()
    })
  })

  describe('validation', () => {
    it('returns 422 with every invalid field, using the contract messages', async () => {
      const { status, json } = await patch({
        email: 'juan@gmail.com',
        yearLevel: 6,
        status: 'Probation'
      })

      expect(status).toBe(422)
      expect(json).toEqual({
        success: false,
        message: 'Validation failed.',
        errors: {
          email: 'Email address must belong to the @sdca.edu.ph domain.',
          yearLevel: 'Year level must be an integer between 1 and 5.',
          status: 'Status must be either \'Regular\' or \'Irregular\'.'
        }
      })
      expect(mocks.studentFindByIdAndUpdate).not.toHaveBeenCalled()
    })

    it.each([
      ['firstName', '   '],
      ['lastName', 42],
      ['studentNumber', -5],
      ['studentNumber', 12.5],
      ['studentNumber', '202600123'],
      ['yearLevel', 0],
      ['yearLevel', 2.5],
      ['yearLevel', '3'],
      ['email', 'juan@sdca.edu.ph.evil.com'],
    ])('rejects %s = %j', async (field, value) => {
      const { status, json } = await patch({ [field]: value })

      expect(status).toBe(422)
      expect(Object.keys(json.errors)).toEqual([field])
    })

    it('rejects a program that does not exist', async () => {
      mocks.programFindOne.mockResolvedValue(null)

      const { status, json } = await patch({ program: 'Bachelor of Underwater Basketry' })

      expect(status).toBe(422)
      expect(json.errors).toEqual({ program: 'Program must match an existing active academic program.' })
    })

    it('rejects switching to an inactive program', async () => {
      mocks.programFindOne.mockResolvedValue({ programName: 'Bachelor of Arts', isActive: false })

      const { status, json } = await patch({ program: 'Bachelor of Arts' })

      expect(status).toBe(422)
      expect(json.errors.program).toBeDefined()
    })

    it('accepts the student\'s current program even if it was deactivated', async () => {
      mocks.programFindOne.mockResolvedValue({ programName: existingStudent.programName, isActive: false })

      const { status } = await patch({ program: existingStudent.programName })

      expect(status).toBe(200)
    })
  })

  describe('conflicts', () => {
    it('returns 409 listing both duplicated fields', async () => {
      mocks.userExists.mockResolvedValue({ _id: 'other-user' })
      mocks.studentExists.mockResolvedValue({ _id: 'other-student' })

      const { status, json } = await patch({ email: 'taken@sdca.edu.ph', studentNumber: 202600999 })

      expect(status).toBe(409)
      expect(json).toEqual({
        success: false,
        message: 'Conflict detected.',
        errors: {
          studentNumber: 'Student number is already assigned to an active student.',
          email: 'Student email is already used by an active student.'
        }
      })
      expect(mocks.studentFindByIdAndUpdate).not.toHaveBeenCalled()
    })

    it('excludes the student being edited from duplicate checks', async () => {
      await patch({ email: existingStudent.emailAddress, studentNumber: existingStudent.studentNumber })

      expect(mocks.userExists).toHaveBeenCalledWith(expect.objectContaining({ _id: { $ne: STUDENT_ID } }))
      expect(mocks.studentExists).toHaveBeenCalledWith({
        studentNumber: existingStudent.studentNumber,
        _id: { $ne: STUDENT_ID }
      })
    })

    it('maps a duplicate-key race from MongoDB to 409', async () => {
      const duplicateKey = Object.assign(new Error('E11000 duplicate key'), {
        code: 11000,
        keyPattern: { studentNumber: 1 }
      })
      mocks.studentFindByIdAndUpdate.mockRejectedValue(duplicateKey)

      const { status, json } = await patch({ studentNumber: 202600999 })

      expect(status).toBe(409)
      expect(json.errors).toEqual({ studentNumber: 'Student number is already assigned to an active student.' })
    })
  })

  describe('success', () => {
    it('updates only the provided fields and returns the updated student', async () => {
      const { status, json } = await patch({ yearLevel: 4, status: 'Irregular' })

      expect(status).toBe(200)
      expect(mocks.studentFindByIdAndUpdate).toHaveBeenCalledWith(
        STUDENT_ID,
        { $set: { yearLevel: 4, status: 'Irregular' } },
        { new: true, runValidators: true }
      )
      expect(json).toEqual({
        success: true,
        message: 'Student updated successfully.',
        data: { ...existingStudent, yearLevel: 4, status: 'Irregular' }
      })
    })

    it('maps contract fields to model paths and normalizes values', async () => {
      const { status } = await patch({
        firstName: '  Maria ',
        lastName: 'Santos',
        email: '  Maria.Santos@SDCA.edu.ph ',
        studentNumber: 202600456,
        program: 'bachelor of science in computer science',
        yearLevel: 1,
        status: 'Regular'
      })

      expect(status).toBe(200)
      expect(mocks.studentFindByIdAndUpdate).toHaveBeenCalledWith(
        STUDENT_ID,
        {
          $set: {
            firstName: 'Maria',
            lastName: 'Santos',
            emailAddress: 'maria.santos@sdca.edu.ph',
            studentNumber: 202600456,
            programName: 'Bachelor of Science in Computer Science',
            yearLevel: 1,
            status: 'Regular'
          }
        },
        expect.anything()
      )
    })
  })

  it('returns 500 in the contract envelope for unexpected errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.studentFindById.mockRejectedValue(new Error('connection lost'))

    const { status, json } = await patch({ yearLevel: 4 })

    expect(status).toBe(500)
    expect(json).toEqual({ success: false, message: 'An unexpected error occurred.', errors: {} })
  })
})
