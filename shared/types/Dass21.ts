export interface Dass21Question {
  number: number
  text: string
  subscale: 'depression' | 'anxiety' | 'stress'
}

export interface Dass21ItemResponse {
  questionNumber: number
  question: string
  subscale: 'depression' | 'anxiety' | 'stress'
  selectedResponse: string
  answer: unknown
}

export interface Dass21SubscaleScore {
  rawScore: number
  finalScore: number
  severity: string
}

export interface Dass21SubscaleScores {
  depression: Dass21SubscaleScore
  anxiety: Dass21SubscaleScore
  stress: Dass21SubscaleScore
}
