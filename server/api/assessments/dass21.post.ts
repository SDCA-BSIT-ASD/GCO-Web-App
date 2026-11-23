import { createError, defineEventHandler, readBody, setResponseStatus } from 'h3'

import { StudentModel } from '../../models/Student'
import { StudentResponseModel } from '../../models/StudentResponse'
import { FlaggedResponseModel } from '../../models/FlaggedResponse'
import { getSessionUser } from '../../utils/auth'

interface Dass21Responses extends Record<string, unknown> {
  item1: number
  item2: number
  item3: number
  item4: number
  item5: number
  item6: number
  item7: number
  item8: number
  item9: number
  item10: number
  item11: number
  item12: number
  item13: number
  item14: number
  item15: number
  item16: number
  item17: number
  item18: number
  item19: number
  item20: number
  item21: number
}

type Severity = 'Normal' | 'Mild' | 'Moderate' | 'Severe' | 'Extremely Severe'

// These upper-bound values define the severity ranges used after each
// DASS-21 raw subscale score is multiplied by two:
// Normal: Depression 0-9, Anxiety 0-7, Stress 0-14
// Mild: Depression 10-13, Anxiety 8-9, Stress 15-18
// Moderate: Depression 14-20, Anxiety 10-14, Stress 19-25
// Severe: Depression 21-27, Anxiety 15-19, Stress 26-33
// Extremely Severe: Depression 28+, Anxiety 20+, Stress 34+
interface SeverityThresholds {
  normal: number
  mild: number
  moderate: number
  severe: number
}

const DEPRESSION_THRESHOLDS: SeverityThresholds = {
  normal: 9,
  mild: 13,
  moderate: 20,
  severe: 27
}

// Anxiety uses lower threshold boundaries than Depression and Stress.
const ANXIETY_THRESHOLDS: SeverityThresholds = {
  normal: 7,
  mild: 9,
  moderate: 14,
  severe: 19
}

// Stress has its own severity boundaries.
const STRESS_THRESHOLDS: SeverityThresholds = {
  normal: 14,
  mild: 18,
  moderate: 25,
  severe: 33
}

/**
 * Creates a consistent API error for authentication, validation, and persistence
 * failures, including both an HTTP status and a client-readable message.
 */
function throwApiError(statusCode: number, message: string): never {
  throw createError({
    statusCode,
    statusMessage: message,
    data: {
      success: false,
      message
    }
  })
}

/**
 * Confirms that an unknown value is a non-null, non-array object before
 * request properties are accessed.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Validates every expected item response and narrows the object to the typed
 * DASS-21 response shape only when all values are integer scores from 0 to 3.
 */
function hasValidResponseValues(
  responses: Record<string, unknown>,
  expectedItems: string[]
): responses is Dass21Responses {
  for (const item of expectedItems) {
    const responseValue = responses[item]

    if (
      typeof responseValue !== 'number' ||
      !Number.isInteger(responseValue) ||
      responseValue < 0 ||
      responseValue > 3
    ) {
      return false
    }
  }

  return true
}

/**
 * Maps a scaled subscale score to the corresponding severity.
 * The ordered upper-bound checks keep the ranges contiguous and non-overlapping.
 */
function classifySeverity(
  finalScore: number,
  thresholds: SeverityThresholds
): Severity {
  if (finalScore <= thresholds.normal) return 'Normal'
  if (finalScore <= thresholds.mild) return 'Mild'
  if (finalScore <= thresholds.moderate) return 'Moderate'
  if (finalScore <= thresholds.severe) return 'Severe'
  return 'Extremely Severe'
}

/**
 * Validates the request envelope and requires exactly one response for each of
 * the 21 DASS-21 items before scoring or saving the submission.
 */
function validateRequestBody(body: unknown): Dass21Responses {
  if (!isObject(body)) {
    throwApiError(400, 'Request body must contain a responses object.')
  }

  // The request must contain exactly one top-level property named responses.
  const topLevelKeys = Object.keys(body)
  if (topLevelKeys.length !== 1 || topLevelKeys[0] !== 'responses') {
    throwApiError(400, 'Request body must contain only the responses property.')
  }

  const responses = body.responses
  if (!isObject(responses)) {
    throwApiError(400, 'The responses property must be an object.')
  }

  // These are the only accepted field names for the 21 DASS-21 responses.
  const expectedItems = [
    'item1', 'item2', 'item3', 'item4', 'item5',
    'item6', 'item7', 'item8', 'item9', 'item10',
    'item11', 'item12', 'item13', 'item14', 'item15',
    'item16', 'item17', 'item18', 'item19', 'item20',
    'item21'
  ]
  const responseKeys = Object.keys(responses)
  const hasAllItems = expectedItems.every((item) => responseKeys.includes(item))
  const hasOnlyExpectedItems = responseKeys.every((item) => expectedItems.includes(item))

  if (
    responseKeys.length !== expectedItems.length ||
    !hasAllItems ||
    !hasOnlyExpectedItems
  ) {
    throwApiError(400, 'All 21 assessment items are required.')
  }

  // Each response must be a whole-number choice from the DASS-21 scale.
  if (!hasValidResponseValues(responses, expectedItems)) {
    throwApiError(400, 'Each response must be an integer between 0 and 3.')
  }

  return responses
}

/**
 * Receives POST submissions for the DASS-21 assessment endpoint. It restricts
 * access to authenticated students, validates the 21 responses, calculates
 * subscale results, stores the assessment, and returns the computed outcome.
 */
export default defineEventHandler(async (event) => {
  // This endpoint acts as its own authentication guard: the signed session
  // identifies the submitting account, while the request body cannot provide a
  // student ID or choose another student.
  const sessionUser = getSessionUser(event)

  if (!sessionUser?.emailAddress) {
    return throwApiError(401, 'Unauthorized. Please log in to submit your assessment.')
  }

  // A matching Student document confirms that the authenticated account is a
  // student rather than merely an authenticated user.
  const student = await StudentModel.findOne({
    emailAddress: sessionUser.emailAddress
  })

  if (!student) {
    return throwApiError(403, 'Access denied. Only authenticated students can submit this assessment.')
  }

  // Reject malformed, incomplete, or invalid submissions before any score or
  // database operation is performed.
  const body = await readBody(event)
  const responses = validateRequestBody(body)

  // DASS-21 Depression items: 3, 5, 10, 13, 16, 17, and 21.
  const depressionRawScore =
    responses.item3 +
    responses.item5 +
    responses.item10 +
    responses.item13 +
    responses.item16 +
    responses.item17 +
    responses.item21

  // DASS-21 Anxiety items: 2, 4, 7, 9, 15, 19, and 20.
  const anxietyRawScore =
    responses.item2 +
    responses.item4 +
    responses.item7 +
    responses.item9 +
    responses.item15 +
    responses.item19 +
    responses.item20

  // DASS-21 Stress items: 1, 6, 8, 11, 12, 14, and 18.
  const stressRawScore =
    responses.item1 +
    responses.item6 +
    responses.item8 +
    responses.item11 +
    responses.item12 +
    responses.item14 +
    responses.item18

  // Multiply each raw subscale score by two before applying the severity
  // thresholds used by the assessment.
  const depressionFinalScore = depressionRawScore * 2
  const anxietyFinalScore = anxietyRawScore * 2
  const stressFinalScore = stressRawScore * 2
  const depressionSeverity = classifySeverity(depressionFinalScore, DEPRESSION_THRESHOLDS)
  const anxietySeverity = classifySeverity(anxietyFinalScore, ANXIETY_THRESHOLDS)
  const stressSeverity = classifySeverity(stressFinalScore, STRESS_THRESHOLDS)

  // Any Severe or Extremely Severe subscale requires prioritized counselor
  // review. Normal, Mild, and Moderate results do not set this condition.
  // The resulting boolean identifies submissions that need counselor attention.
  const requiresCounselorReview =
    depressionSeverity === 'Severe' ||
    depressionSeverity === 'Extremely Severe' ||
    anxietySeverity === 'Severe' ||
    anxietySeverity === 'Extremely Severe' ||
    stressSeverity === 'Severe' ||
    stressSeverity === 'Extremely Severe'

  let submission

  try {
    // Store the authenticated student's ID, all 21 answers, the calculated
    // subscale results, and the time this assessment was submitted.
    submission = await StudentResponseModel.create({
      studentId: student._id,
      assessmentType: 'DASS-21',
      answers: [
        responses.item1,
        responses.item2,
        responses.item3,
        responses.item4,
        responses.item5,
        responses.item6,
        responses.item7,
        responses.item8,
        responses.item9,
        responses.item10,
        responses.item11,
        responses.item12,
        responses.item13,
        responses.item14,
        responses.item15,
        responses.item16,
        responses.item17,
        responses.item18,
        responses.item19,
        responses.item20,
        responses.item21
      ],
      // Preserve the three computed categories in the required compact format.
      overallSeverity: `(D) ${depressionSeverity}, (A) ${anxietySeverity}, (S) ${stressSeverity}`,
      scores: {
        depression: {
          rawScore: depressionRawScore,
          finalScore: depressionFinalScore,
          severity: depressionSeverity
        },
        anxiety: {
          rawScore: anxietyRawScore,
          finalScore: anxietyFinalScore,
          severity: anxietySeverity
        },
        stress: {
          rawScore: stressRawScore,
          finalScore: stressFinalScore,
          severity: stressSeverity
        }
      },
      submittedAt: new Date()
    })

    if (requiresCounselorReview) {
      // Persist a separate pending flag so qualifying submissions can be
      // identified for prioritized counselor review.
      await FlaggedResponseModel.create({
        responseId: submission._id,
        status: 'pending_priority_review'
      })
    }
  } catch {
    throwApiError(500, 'Unable to save the assessment. Please try again.')
  }

  setResponseStatus(event, 201)

  // HTTP 201 indicates that a new assessment resource was created. Return the
  // computed scores, severity categories, timestamp, and alert status so the
  // client can acknowledge the result without recalculating it.
  return {
    message: 'DASS-21 assessment submitted successfully.',
    data: {
      success: true,
      counselorAlertTriggered: requiresCounselorReview,
      submissionId: submission._id,
      submittedAt: submission.submittedAt,
      scores: {
        depression: {
          rawScore: depressionRawScore,
          finalScore: depressionFinalScore
        },
        anxiety: {
          rawScore: anxietyRawScore,
          finalScore: anxietyFinalScore
        },
        stress: {
          rawScore: stressRawScore,
          finalScore: stressFinalScore
        },
        depressionSeverity,
        anxietySeverity,
        stressSeverity
      }
    }
  }
})