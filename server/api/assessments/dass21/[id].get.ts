import { createError, defineEventHandler, getRouterParam } from 'h3'
import { isObjectIdOrHexString } from 'mongoose'
import { EmployeeModel } from '../../../models/Employee'
import { StudentModel } from '../../../models/Student'
import type { Student } from '#shared/types/User'
import { StudentResponseModel } from '../../../models/StudentResponse'
import { FlaggedResponseModel } from '../../../models/FlaggedResponse'
import { getSessionUser } from '../../../utils/auth'
import { DASS21_QUESTIONS } from '../../../../shared/data/dass21Questions'

type Dass21Severity = 'Normal' | 'Mild' | 'Moderate' | 'Severe' | 'Extremely Severe'

interface StoredSubscaleScore {
  rawScore: number
  finalScore: number
  severity: Dass21Severity
}

interface StoredDass21Scores {
  depression: StoredSubscaleScore
  anxiety: StoredSubscaleScore
  stress: StoredSubscaleScore
}

function isDass21Severity(value: unknown): value is Dass21Severity {
  return (
    value === 'Normal' ||
    value === 'Mild' ||
    value === 'Moderate' ||
    value === 'Severe' ||
    value === 'Extremely Severe'
  )
}

function isStoredSubscaleScore(value: unknown): value is StoredSubscaleScore {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const score = value as Record<string, unknown>

  return (
    typeof score.rawScore === 'number' &&
    Number.isFinite(score.rawScore) &&
    typeof score.finalScore === 'number' &&
    Number.isFinite(score.finalScore) &&
    isDass21Severity(score.severity)
  )
}

function isStoredDass21Scores(value: unknown): value is StoredDass21Scores {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const scores = value as Record<string, unknown>
  return (
    isStoredSubscaleScore(scores.depression) &&
    isStoredSubscaleScore(scores.anxiety) &&
    isStoredSubscaleScore(scores.stress)
  )
}

function getDass21ResponseLabel(value: number): string | undefined {
  switch (value) {
    case 0:
      return 'Did not apply to me at all'
    case 1:
      return 'Applied to me to some degree, or some of the time'
    case 2:
      return 'Applied to me to a considerable degree or a good part of time'
    case 3:
      return 'Applied to me very much or most of the time'
    default:
      return undefined
  }
}

function getNumericAnswerValue(answer: unknown): number | undefined {
  if (typeof answer === 'number') {
    return Number.isInteger(answer) && answer >= 0 && answer <= 3 ? answer : undefined
  }

  if (typeof answer === 'string' && answer.trim() !== '') {
    const parsed = Number(answer)
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 3 ? parsed : undefined
  }

  if (!answer || typeof answer !== 'object') {
    return undefined
  }

  const response = answer as Record<string, unknown>
  const raw = response.value ?? response.rating ?? response.score ?? response.answer
  const parsed = typeof raw === 'number' ? raw : Number(raw)

  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 3 ? parsed : undefined
}

function getQuestionNumber(answer: unknown, fallbackIndex: number): number {
  if (!answer || typeof answer !== 'object') {
    return fallbackIndex
  }

  const response = answer as Record<string, unknown>
  const value = response.questionNumber ?? response.number ?? response.itemNumber
  const numericValue = typeof value === 'number' ? value : Number(value)

  return Number.isInteger(numericValue) && numericValue >= 1 && numericValue <= 21
    ? numericValue
    : fallbackIndex
}

function getSelectedResponseLabel(answer: unknown, numericValue?: number): string {
  if (numericValue !== undefined) {
    return getDass21ResponseLabel(numericValue) ?? 'No answer recorded'
  }

  if (answer && typeof answer === 'object') {
    const response = answer as Record<string, unknown>
    const textLabel = response.selectedResponse ?? response.responseLabel ?? response.label
    if (typeof textLabel === 'string' && textLabel.trim() !== '') {
      return textLabel
    }
  }

  return 'No answer recorded'
}

export default defineEventHandler(async (event) => {
  const sessionUser = getSessionUser(event)

  if (!sessionUser?.emailAddress) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized'
    })
  }

  const counselor = await EmployeeModel.findOne({
    emailAddress: sessionUser.emailAddress,
    type: 'Counselor'
  }).select('_id').lean()

  if (!counselor) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden: Counselor access required.'
    })
  }

  const id = getRouterParam(event, 'id')

  if (!id || !isObjectIdOrHexString(id)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'DASS-21 submission not found.'
    })
  }

  const [submission, flaggedResponse] = await Promise.all([
    StudentResponseModel.findOne({
      _id: id,
      assessmentType: 'DASS-21'
    })
      .populate<{ studentId: Student }>({
        path: 'studentId',
        select: 'firstName lastName studentNumber programName yearLevel',
        model: StudentModel
      })
      .exec(),
    FlaggedResponseModel.findOne({ responseId: id }).lean()
  ])

  if (!submission) {
    throw createError({
      statusCode: 404,
      statusMessage: 'DASS-21 submission not found.'
    })
  }

  const student = submission.studentId

  if (!student || typeof student !== 'object' || !('firstName' in student)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Student profile is missing for this DASS-21 submission.'
    })
  }

  if (!isStoredDass21Scores(submission.scores)) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Stored DASS-21 scores are missing or invalid.'
    })
  }

  const subscaleScores = submission.scores

  const rawAnswers = Array.isArray(submission.answers)
    ? submission.answers
    : submission.answers && typeof submission.answers === 'object'
      ? Object.entries(submission.answers as Record<string, unknown>)
        .sort(([left], [right]) => Number(left) - Number(right))
        .map(([questionNumber, answer]) => {
          const normalizedQuestionNumber = Number(questionNumber)
          return answer && typeof answer === 'object'
            ? {
                ...(answer as Record<string, unknown>),
                questionNumber: normalizedQuestionNumber
              }
            : {
                questionNumber: normalizedQuestionNumber,
                answer
              }
        })
      : []

  const answersByQuestionNumber = new Map<number, unknown>()

  rawAnswers.forEach((answer, index) => {
    const questionNumber = getQuestionNumber(answer, index + 1)
    answersByQuestionNumber.set(questionNumber, answer)
  })


  const responses = DASS21_QUESTIONS.map((question) => {
    const answer = answersByQuestionNumber.get(question.number)
    const numericValue = getNumericAnswerValue(answer)
    const label = getSelectedResponseLabel(answer, numericValue)

    return {
      item_number: question.number,
      statement: question.text,
      value: numericValue ?? null,
      label
    }
  })

  const subscaleLabels: Array<{ key: keyof StoredDass21Scores, label: string }> = [
    { key: 'depression', label: 'Depression' },
    { key: 'anxiety', label: 'Anxiety' },
    { key: 'stress', label: 'Stress' }
  ]
  const triggeredSubscales = subscaleLabels
    .filter(({ key }) =>
      subscaleScores[key].severity === 'Severe' ||
      subscaleScores[key].severity === 'Extremely Severe'
    )
    .map(({ label }) => label)

  const formatSubscale = (key: 'depression' | 'anxiety' | 'stress', label: string) => {
    const scoreData = subscaleScores[key]
    return {
      raw_score: scoreData.rawScore,
      final_score: scoreData.finalScore,
      severity: scoreData.severity,
      is_flagged: triggeredSubscales.includes(label)
    }
  }

  return {
    success: true,
    message: 'DASS-21 submission entry details retrieved successfully.',
    data: {
      id: submission._id.toString(),
      submission_date: submission.submittedAt,
      student: {
        student_number: student.studentNumber,
        name: `${student.firstName} ${student.lastName}`,
        program: student.programName,
        year_level: student.yearLevel
      },
      subscales: {
        depression: formatSubscale('depression', 'Depression'),
        anxiety: formatSubscale('anxiety', 'Anxiety'),
        stress: formatSubscale('stress', 'Stress')
      },
      is_flagged: Boolean(flaggedResponse),
      flagged_subscales: triggeredSubscales,
      responses
    }
  }
})