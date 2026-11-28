import { describe, it, expect, vi, beforeEach } from 'vitest'
import { StudentModel } from '../models/Student'
import { validateStudentInput, ensureStudentDoesNotExist } from './student'

vi.mock('../models/Student', () => ({
  StudentModel: { findOne: vi.fn() }
}))

const findOne = vi.mocked(StudentModel.findOne)

const valid = {
  firstName: 'Juan',
  lastName: 'Dela Cruz',
  emailAddress: 'juan.delacruz@sdca.edu.ph',
  studentNumber: 202400123,
  programName: 'Bachelor of Science in Information Technology',
  yearLevel: 2,
  status: 'Regular'
}

describe('validateStudentInput', () => {
  // test 1: a valid payload is accepted and extra spaces are trimmed
  it('accepts a valid payload and trims edges', () => {
    expect(validateStudentInput({ ...valid, firstName: '  Juan  ' })).toEqual(valid)
  })

  // test 2: an empty field is rejected and shows required message
  it.each([
    'firstName', 'lastName', 'emailAddress', 'studentNumber',
    'programName', 'yearLevel', 'status'
  ])('rejects a payload missing %s', (field) => {
    const payload = { ...valid }
    delete payload[field]

    expect(() => validateStudentInput(payload)).toThrow(
      'First name, last name, email, student number, program, year level, and status are required.'
    )
  })

  // test 3: non-sdca emails are rejected
  it.each([
    'juan@gmail.com',
    'juan@sdca.edu.ph.fake.com',
    'juan@sdca.edu',
    'not-an-email'
  ])('rejects the non-SDCA email %s', (emailAddress) => {
    expect(() => validateStudentInput({ ...valid, emailAddress })).toThrow(
      'Email must be an @sdca.edu.ph address.'
    )
  })

  // test 4: student numbers that are text, decimal, negative, or NaN are rejected
  it.each(['abc', 2024.5, -1, NaN])('rejects the invalid student number %s', (studentNumber) => {
    expect(() => validateStudentInput({ ...valid, studentNumber })).toThrow()
  })

  // test 5: a status that is not Regular or Irregular is rejected
  it('rejects a status other than Regular or Irregular', () => {
    expect(() => validateStudentInput({ ...valid, status: 'Pending' })).toThrow(
      'Status must be either Regular or Irregular.'
    )
  })

  // test 6: Regular and Irregular status are accepted
  it.each(['Regular', 'Irregular'])('accepts the status %s', (status) => {
    expect(validateStudentInput({ ...valid, status }).status).toBe(status)
  })

  // test 7: an abbreviated program name is rejected (programs must be in full form)
  it('rejects an abbreviated or unknown program', () => {
    expect(() => validateStudentInput({ ...valid, programName: 'BSIT' })).toThrow('Invalid program.')
  })

  // test 8: a year level that is not a valid number is rejected
  it('rejects a non-numeric year level', () => {
    expect(() => validateStudentInput({ ...valid, yearLevel: 'two' })).toThrow(
      'Year level must be a valid number.'
    )
  })

  // test 9: year levels outside 1-5 or decimals are rejected
  it.each([0, 6, -1, 2.5])('rejects the out-of-range year level %s', (yearLevel) => {
    expect(() => validateStudentInput({ ...valid, yearLevel })).toThrow(
      'Year level must be a valid number.'
    )
  })

  // test 10: the lowest and highest valid year levels (1 and 5) are accepted
  it.each([1, 5])('accepts the boundary year level %s', (yearLevel) => {
    expect(validateStudentInput({ ...valid, yearLevel }).yearLevel).toBe(yearLevel)
  })

  // test 11: numeric strings from form inputs are converted to numbers
  it('converts numeric strings to numbers', () => {
    const result = validateStudentInput({ ...valid, studentNumber: '202400123', yearLevel: '2' })

    expect(result.studentNumber).toBe(202400123)
    expect(result.yearLevel).toBe(2)
  })

  // test 12: the email is saved in lowercase
  it('lowercases the email address', () => {
    const result = validateStudentInput({ ...valid, emailAddress: 'Juan.DelaCruz@SDCA.EDU.PH' })

    expect(result.emailAddress).toBe('juan.delacruz@sdca.edu.ph')
  })
})

describe('ensureStudentDoesNotExist', () => {
  const student = { emailAddress: 'juan.delacruz@sdca.edu.ph', studentNumber: 202400123 }

  beforeEach(() => {
    findOne.mockReset()
  })

  // test 13: no matching student in the database means no error
  it('passes when no existing student matches', async () => {
    findOne.mockResolvedValue(null)

    await expect(ensureStudentDoesNotExist(student)).resolves.not.toThrow()
  })

  // test 14: the duplicate check searches by email or student number in a single query
  it('looks up by email or student number in one query', async () => {
    findOne.mockResolvedValue(null)

    await ensureStudentDoesNotExist(student)

    expect(findOne).toHaveBeenCalledWith({
      $or: [
        { emailAddress: 'juan.delacruz@sdca.edu.ph' },
        { studentNumber: 202400123 }
      ]
    })
  })

  // test 15: a matching student triggers a 409 conflict error
  it('rejects with 409 when a matching student exists', async () => {
    findOne.mockResolvedValueOnce({ _id: '1' })

    await expect(ensureStudentDoesNotExist(student)).rejects.toMatchObject({
      statusCode: 409,
      statusMessage: 'A student with that email address or student number already exists.'
    })
  })
})