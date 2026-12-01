import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getRouterParam: vi.fn(),
  findEmployee: vi.fn(),
  findSubmission: vi.fn(),
  findFlaggedResponse: vi.fn(),
  isObjectIdOrHexString: vi.fn()
}))

const normalScores = {
  depression: { rawScore: 4, finalScore: 8, severity: 'Normal' },
  anxiety: { rawScore: 2, finalScore: 4, severity: 'Normal' },
  stress: { rawScore: 5, finalScore: 10, severity: 'Normal' }
}

const triggeredScores = {
  depression: { rawScore: 14, finalScore: 28, severity: 'Extremely Severe' },
  anxiety: { rawScore: 10, finalScore: 20, severity: 'Extremely Severe' },
  stress: { rawScore: 17, finalScore: 34, severity: 'Extremely Severe' }
}

vi.mock('h3', () => ({
  createError: (options: { statusCode: number, statusMessage: string }) =>
    Object.assign(new Error(options.statusMessage), options),
  defineEventHandler: (handler: unknown) => handler,
  getRouterParam: mocks.getRouterParam
}))

vi.mock('mongoose', () => ({
  isObjectIdOrHexString: mocks.isObjectIdOrHexString
}))

vi.mock('../../../utils/auth', () => ({
  getSessionUser: mocks.getSessionUser
}))

vi.mock('../../../models/Employee', () => ({
  EmployeeModel: { findOne: mocks.findEmployee }
}))

vi.mock('../../../models/StudentResponse', () => ({
  StudentResponseModel: { findOne: mocks.findSubmission }
}))

vi.mock('../../../models/FlaggedResponse', () => ({
  FlaggedResponseModel: { findOne: mocks.findFlaggedResponse }
}))

vi.mock('../../../models/Student', () => ({
  StudentModel: {}
}))

import handler from './[id].get'

function counselorQuery(counselor: unknown) {
  mocks.findEmployee.mockReturnValue({
    select: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(counselor)
    })
  })

}

function submissionQuery(submission: unknown) {
  mocks.findSubmission.mockReturnValue({
    populate: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(submission)
    })
  })
}

async function getError(
  action: () => Promise<unknown>
): Promise<{ statusCode: number, statusMessage: string }> {
  try {
    await action()
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'statusCode' in error &&
      typeof error.statusCode === 'number' &&
      'statusMessage' in error &&
      typeof error.statusMessage === 'string'
    ) {
      return {
        statusCode: error.statusCode,
        statusMessage: error.statusMessage
      }
    }

    throw error
  }

  throw new Error('Expected request to reject')
}

describe('GET DASS-21 submission details', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSessionUser.mockReturnValue({
      emailAddress: 'counselor@school.edu.ph'
    })
    mocks.getRouterParam.mockReturnValue('507f1f77bcf86cd799439011')
    mocks.isObjectIdOrHexString.mockReturnValue(true)
    counselorQuery({ _id: 'employee-1' })
    mocks.findFlaggedResponse.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null)
    })
  })

  it('rejects requests without an authenticated email', async () => {
    mocks.getSessionUser.mockReturnValue(null)

    const error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(401)
    expect(error.statusMessage).toBe('Unauthorized')
  })

  it('rejects authenticated users who are not counselors', async () => {
    counselorQuery(null)

    const error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(403)
    expect(error.statusMessage).toBe('Forbidden: Counselor access required.')
  })

  it('rejects missing or malformed submission IDs', async () => {
    mocks.getRouterParam.mockReturnValue(undefined)
    let error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(404)
    expect(error.statusMessage).toBe('DASS-21 submission not found.')

    mocks.getRouterParam.mockReturnValue('not-an-object-id')
    mocks.isObjectIdOrHexString.mockReturnValue(false)
    error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(404)
  })

  it('returns 404 when the submission does not exist', async () => {
    submissionQuery(null)

    const error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(404)
    expect(mocks.findSubmission).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      assessmentType: 'DASS-21'
    })
  })

  it('returns 500 when the submission has no student profile', async () => {
    submissionQuery({
      _id: '507f1f77bcf86cd799439011',
      studentId: null,
      answers: [],
      submittedAt: new Date('2026-01-15T00:00:00.000Z')
    })

    const error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(500)
    expect(error.statusMessage).toBe('Student profile is missing for this DASS-21 submission.')
  })

  it('returns 500 when stored DASS-21 scores are missing', async () => {
    submissionQuery({
      _id: '507f1f77bcf86cd799439011',
      studentId: {
        firstName: 'Juan',
        lastName: 'Dela Cruz',
        studentNumber: '2026-0001',
        programName: 'BSIT',
        yearLevel: 3
      },
      answers: [],
      scores: null,
      submittedAt: new Date('2026-01-15T00:00:00.000Z')
    })

    const error = await getError(() => handler({} as never))

    expect(error.statusCode).toBe(500)
    expect(error.statusMessage).toBe('Stored DASS-21 scores are missing or invalid.')
  })

  it('returns normalized answers and subscale scores for an array response', async () => {
    const answers = Array.from({ length: 21 }, (_, index) => ({
      questionNumber: index + 1,
      answer: index % 2 === 0 ? 3 : 2
    }))
    const flaggedResponse = {
      responseId: '507f1f77bcf86cd799439011',
      status: 'pending_priority_review'
    }

    mocks.findFlaggedResponse.mockReturnValue({
      lean: vi.fn().mockResolvedValue(flaggedResponse)
    })

    submissionQuery({
      _id: '507f1f77bcf86cd799439011',
      studentId: {
        firstName: 'Juan',
        lastName: 'Dela Cruz',
        studentNumber: '2026-0001',
        programName: 'BSIT',
        yearLevel: 3
      },
      answers,
      scores: triggeredScores,
      submittedAt: new Date('2026-01-15T00:00:00.000Z')
    })

    const result = await handler({} as never)
    const responseFor = (questionNumber: number) =>
      result.data.responses.find((response) => response.item_number === questionNumber)

    expect(mocks.findEmployee).toHaveBeenCalledWith({
      emailAddress: 'counselor@school.edu.ph',
      type: 'Counselor'
    })
    expect(mocks.findSubmission).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439011',
      assessmentType: 'DASS-21'
    })
    expect(mocks.findFlaggedResponse).toHaveBeenCalledWith({
      responseId: '507f1f77bcf86cd799439011'
    })
    expect(result.success).toBe(true)
    expect(result.data.student).toEqual({
      student_number: '2026-0001',
      name: 'Juan Dela Cruz',
      program: 'BSIT',
      year_level: 3
    })
    expect(result.data.submission_date).toEqual(new Date('2026-01-15T00:00:00.000Z'))
    expect(result.data.responses).toHaveLength(21)
    expect(result.data.responses.map((response) => response.item_number))
      .toEqual(Array.from({ length: 21 }, (_, index) => index + 1))
    expect(responseFor(1)).toEqual({
      item_number: 1,
      statement: 'I found it hard to wind down',
      value: 3,
      label: 'Applied to me very much or most of the time'
    })
    expect(result.data.subscales).toEqual({
      depression: {
        raw_score: 14,
        final_score: 28,
        severity: 'Extremely Severe',
        is_flagged: true
      },
      anxiety: {
        raw_score: 10,
        final_score: 20,
        severity: 'Extremely Severe',
        is_flagged: true
      },
      stress: {
        raw_score: 17,
        final_score: 34,
        severity: 'Extremely Severe',
        is_flagged: true
      }
    })
    expect(result.data.flagged_subscales).toEqual(['Depression', 'Anxiety', 'Stress'])
    expect(result.data.is_flagged).toBe(true)
  })

  it('accepts object-keyed answers and treats missing values as no answer', async () => {
    submissionQuery({
      _id: '507f1f77bcf86cd799439011',
      studentId: {
        firstName: 'Maria',
        lastName: 'Santos',
        studentNumber: '2026-0002',
        programName: 'BSCS',
        yearLevel: 2
      },
      answers: {
        1: { answer: '1' },
        2: { score: 2 },
        3: { selectedResponse: 'A response label' }
      },
      scores: normalScores,
      submittedAt: new Date('2026-01-16T00:00:00.000Z')
    })

    const result = await handler({} as never)
    const responseFor = (questionNumber: number) =>
      result.data.responses.find((response) => response.item_number === questionNumber)

    expect(result.data.responses.map((response) => response.item_number))
      .toEqual(Array.from({ length: 21 }, (_, index) => index + 1))
    expect(responseFor(1)).toEqual({
      item_number: 1,
      statement: 'I found it hard to wind down',
      value: 1,
      label: 'Applied to me to some degree, or some of the time'
    })
    expect(responseFor(2)?.value).toBe(2)
    expect(responseFor(3)).toEqual({
      item_number: 3,
      statement: 'I could not seem to experience any positive feeling at all',
      value: null,
      label: 'A response label'
    })
    expect(responseFor(21)?.value).toBeNull()
    expect(responseFor(21)?.label).toBe('No answer recorded')
  })

  it('marks an existing flagged submission even when scores are normal', async () => {
    mocks.findFlaggedResponse.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ responseId: '507f1f77bcf86cd799439011' })
    })
    submissionQuery({
      _id: '507f1f77bcf86cd799439011',
      studentId: {
        firstName: 'Ana',
        lastName: 'Reyes',
        studentNumber: '2026-0003',
        programName: 'BSBA',
        yearLevel: 1
      },
      answers: Array.from({ length: 21 }, () => 0),
      scores: normalScores,
      submittedAt: new Date('2026-01-17T00:00:00.000Z')
    })

    const result = await handler({} as never)

    expect(result.data.subscales.depression.severity).toBe('Normal')
    expect(result.data.subscales.anxiety.severity).toBe('Normal')
    expect(result.data.subscales.stress.severity).toBe('Normal')
    expect(result.data.flagged_subscales).toEqual([])
    expect(result.data.is_flagged).toBe(true)
  })
})
