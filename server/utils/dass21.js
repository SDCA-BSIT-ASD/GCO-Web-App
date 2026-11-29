function getSeverity(subscale, score) {
  if (subscale === 'depression') {
    if (score <= 9) return 'Normal'
    if (score <= 13) return 'Mild'
    if (score <= 20) return 'Moderate'
    if (score <= 27) return 'Severe'
    return 'Extremely Severe'
  }

  if (subscale === 'anxiety') {
    if (score <= 7) return 'Normal'
    if (score <= 9) return 'Mild'
    if (score <= 14) return 'Moderate'
    if (score <= 19) return 'Severe'
    return 'Extremely Severe'
  }

  if (score <= 14) return 'Normal'
  if (score <= 18) return 'Mild'
  if (score <= 25) return 'Moderate'
  if (score <= 33) return 'Severe'
  return 'Extremely Severe'
}

function getNumericAnswer(answer) {
  if (typeof answer === 'number') {
    return Number.isInteger(answer) && answer >= 0 && answer <= 3 ? answer : 0
  }

  if (typeof answer === 'string' && answer.trim() !== '') {
    const numericAnswer = Number(answer)
    return Number.isInteger(numericAnswer) && numericAnswer >= 0 && numericAnswer <= 3
      ? numericAnswer
      : 0
  }

  return 0
}

export function calculateDass21SubscaleScores(itemResponses) {
  const rawScores = {
    depression: 0,
    anxiety: 0,
    stress: 0
  }

  for (const item of itemResponses) {
    rawScores[item.subscale] += getNumericAnswer(item.answer)
  }

  const buildScore = (subscale) => {
    const rawScore = rawScores[subscale]
    const finalScore = rawScore * 2
    return {
      rawScore,
      finalScore,
      severity: getSeverity(subscale, finalScore)
    }
  }

  return {
    depression: buildScore('depression'),
    anxiety: buildScore('anxiety'),
    stress: buildScore('stress')
  }
}

export function getTriggeredDass21Subscales(subscaleScores) {
  const labels = {
    depression: 'Depression',
    anxiety: 'Anxiety',
    stress: 'Stress'
  }

  return ['depression', 'anxiety', 'stress']
    .filter((subscale) => {
      const severity = subscaleScores[subscale].severity
      return severity === 'Severe' || severity === 'Extremely Severe'
    })
    .map((subscale) => labels[subscale])
}
