export interface Phq9Answer {
  questionNumber: number
  value: number
}

export type Phq9SeverityLabel =
  | 'Minimal or No Depression'
  | 'Mild Depression'
  | 'Moderate Depression'
  | 'Moderately Severe Depression'
  | 'Severe Depression'

export interface Phq9Score {
  totalScore: number
  severityLabel: Phq9SeverityLabel
  flagged: boolean
  showCrisisModal: boolean
}

export class Phq9ValidationError extends Error {
  readonly missingQuestions: number[]
  readonly invalidResponseIndexes: number[]
  readonly duplicateQuestions: number[]

  constructor(
    message: string,
    missingQuestions: number[] = [],
    invalidResponseIndexes: number[] = [],
    duplicateQuestions: number[] = []
  ) {
    super(message)
    this.name = 'Phq9ValidationError'
    this.missingQuestions = missingQuestions
    this.invalidResponseIndexes = invalidResponseIndexes
    this.duplicateQuestions = duplicateQuestions
  }
}

const QUESTION_NUMBERS = Array.from({ length: 9 }, (_, index) => index + 1)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validatePhq9Responses(payload: unknown): Phq9Answer[] {
  if (!isRecord(payload) || !Array.isArray(payload.responses)) {
    throw new Phq9ValidationError(
      'All questions are mandatory.',
      [...QUESTION_NUMBERS]
    )
  }

  const answersByQuestion = new Map<number, Phq9Answer>()
  const seenQuestions = new Set<number>()
  const invalidResponseIndexes: number[] = []
  const duplicateQuestions = new Set<number>()

  payload.responses.forEach((response, index) => {
    if (!isRecord(response)) {
      invalidResponseIndexes.push(index)
      return
    }

    const { questionNumber, value } = response
    const validQuestionNumber = typeof questionNumber === 'number'
      && Number.isInteger(questionNumber)
      && questionNumber >= 1
      && questionNumber <= 9

    if (!validQuestionNumber) {
      invalidResponseIndexes.push(index)
      return
    }

    if (seenQuestions.has(questionNumber)) {
      duplicateQuestions.add(questionNumber)
    }
    seenQuestions.add(questionNumber)

    if (
      typeof value !== 'number'
      || !Number.isInteger(value)
      || value < 0
      || value > 3
    ) {
      invalidResponseIndexes.push(index)
      return
    }

    if (!answersByQuestion.has(questionNumber)) {
      answersByQuestion.set(questionNumber, { questionNumber, value })
    }
  })

  const missingQuestions = QUESTION_NUMBERS.filter(
    questionNumber => !answersByQuestion.has(questionNumber)
  )

  if (missingQuestions.length > 0) {
    throw new Phq9ValidationError(
      'All questions are mandatory.',
      missingQuestions,
      invalidResponseIndexes,
      [...duplicateQuestions]
    )
  }

  if (invalidResponseIndexes.length > 0 || duplicateQuestions.size > 0) {
    throw new Phq9ValidationError(
      'Each question must have one integer response from 0 to 3.',
      [],
      invalidResponseIndexes,
      [...duplicateQuestions]
    )
  }

  return [...answersByQuestion.values()]
    .sort((first, second) => first.questionNumber - second.questionNumber)
}

export function calculatePhq9Score(responses: readonly Phq9Answer[]): Phq9Score {
  const totalScore = responses.reduce((total, response) => total + response.value, 0)
  const question9Value = responses.find(response => response.questionNumber === 9)?.value ?? 0
  const flagged = question9Value > 0

  let severityLabel: Phq9SeverityLabel
  if (totalScore <= 4) {
    severityLabel = 'Minimal or No Depression'
  } else if (totalScore <= 9) {
    severityLabel = 'Mild Depression'
  } else if (totalScore <= 14) {
    severityLabel = 'Moderate Depression'
  } else if (totalScore <= 19) {
    severityLabel = 'Moderately Severe Depression'
  } else {
    severityLabel = 'Severe Depression'
  }

  return {
    totalScore,
    severityLabel,
    flagged,
    showCrisisModal: flagged
  }
}

export function assessPhq9Submission(payload: unknown): {
  responses: Phq9Answer[]
  score: Phq9Score
} {
  const responses = validatePhq9Responses(payload)

  return {
    responses,
    score: calculatePhq9Score(responses)
  }
}