import { describe, expect, it } from 'vitest'

import {
  assessPhq9Submission,
  Phq9ValidationError,
  validatePhq9Responses
} from './phq9'

function makePayload(values: readonly unknown[]) {
  return {
    responses: values.map((value, index) => ({
      questionNumber: index + 1,
      value
    }))
  }
}

function makePayloadForScore(totalScore: number) {
  const values = Array.from(
    { length: 9 },
    (_, index) => Math.min(3, Math.max(0, totalScore - index * 3))
  )

  return makePayload(values)
}

function getValidationError(operation: () => unknown): Phq9ValidationError {
  try {
    operation()
  } catch (error) {
    if (error instanceof Phq9ValidationError) {
      return error
    }

    throw error
  }

  throw new Error('Expected PHQ-9 validation to fail.')
}

describe('validatePhq9Responses', () => {
  it('accepts all nine answers and returns them in question order', () => {
    const payload = makePayload([0, 1, 2, 3, 0, 1, 2, 3, 0])

    expect(validatePhq9Responses({
      responses: [...payload.responses].reverse()
    })).toEqual(payload.responses)
  })

  it('reports the question numbers that are missing', () => {
    const error = getValidationError(() => validatePhq9Responses(
      makePayload([0, 1, 2, 3, 0, 1, 2, 3])
    ))

    expect(error.message).toBe('All questions are mandatory.')
    expect(error.missingQuestions).toEqual([9])
  })

  it.each([-1, 1.5, 4, '2', null])('rejects invalid response value %s', (value) => {
    const payload = makePayload([0, 1, 2, 3, 0, 1, 2, 3, 0])
    const responses = payload.responses.map((response, index) => {
      return index === 4 ? { ...response, value } : response
    })

    const error = getValidationError(() => validatePhq9Responses({ responses }))

    expect(error.invalidResponseIndexes).toContain(4)
  })

  it('rejects question numbers outside the range 1 through 9', () => {
    const payload = makePayload([0, 1, 2, 3, 0, 1, 2, 3, 0])
    const responses = payload.responses.map((response, index) => {
      return index === 0 ? { ...response, questionNumber: 0 } : response
    })

    const error = getValidationError(() => validatePhq9Responses({ responses }))

    expect(error.missingQuestions).toContain(1)
    expect(error.invalidResponseIndexes).toContain(0)
  })

  it('rejects duplicate question numbers', () => {
    const payload = makePayload([0, 1, 2, 3, 0, 1, 2, 3, 0])
    const responses = payload.responses.map((response, index) => {
      return index === 8 ? { ...response, questionNumber: 1 } : response
    })

    const error = getValidationError(() => validatePhq9Responses({ responses }))

    expect(error.duplicateQuestions).toEqual([1])
    expect(error.missingQuestions).toEqual([9])
  })
})

describe('assessPhq9Submission', () => {
  it.each([
    [0, 'Minimal or No Depression'],
    [4, 'Minimal or No Depression'],
    [5, 'Mild Depression'],
    [9, 'Mild Depression'],
    [10, 'Moderate Depression'],
    [14, 'Moderate Depression'],
    [15, 'Moderately Severe Depression'],
    [19, 'Moderately Severe Depression'],
    [20, 'Severe Depression'],
    [27, 'Severe Depression']
  ])('scores %i as %s', (totalScore, severityLabel) => {
    const { score } = assessPhq9Submission(makePayloadForScore(totalScore))

    expect(score.totalScore).toBe(totalScore)
    expect(score.severityLabel).toBe(severityLabel)
  })

  it.each([
    [0, false],
    [1, true],
    [2, true],
    [3, true]
  ])('sets crisis flags for Question 9 value %i', (question9Value, flagged) => {
    const values = [0, 0, 0, 0, 0, 0, 0, 0, question9Value]
    const { score } = assessPhq9Submission(makePayload(values))

    expect(score.flagged).toBe(flagged)
    expect(score.showCrisisModal).toBe(flagged)
  })
})