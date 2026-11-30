import type { Dass21DetailViewModel } from '#shared/types/Dass21Detail'

export interface Dass21ApiResponse {
  success: boolean
  message: string
  data: {
    id: number
    submission_date: string
    student: {
      student_number: string
      name: string
      program: string
      year_level: string
    }
    subscales: {
      depression: { raw_score: number; final_score: number; severity: string; is_flagged: boolean }
      anxiety: { raw_score: number; final_score: number; severity: string; is_flagged: boolean }
      stress: { raw_score: number; final_score: number; severity: string; is_flagged: boolean }
    }
    is_flagged: boolean
    flagged_subscales: string[]
    responses: Array<{
      item_number: number
      statement: string
      value: number
      label: string
    }>
  }
}

export function normalizeDass21Response(apiPayload: Dass21ApiResponse): Dass21DetailViewModel {
  const d = apiPayload.data

  return {
    id: String(d.id),
    submittedAt: d.submission_date,
    student: {
      studentNumber: d.student.student_number,
      name: d.student.name,
      program: d.student.program,
      yearLevel: d.student.year_level as any
    },
    subscales: [
      {
        name: 'Depression',
        rawScore: d.subscales.depression.raw_score,
        finalScore: d.subscales.depression.final_score,
        severity: d.subscales.depression.severity as any
      },
      {
        name: 'Anxiety',
        rawScore: d.subscales.anxiety.raw_score,
        finalScore: d.subscales.anxiety.final_score,
        severity: d.subscales.anxiety.severity as any
      },
      {
        name: 'Stress',
        rawScore: d.subscales.stress.raw_score,
        finalScore: d.subscales.stress.final_score,
        severity: d.subscales.stress.severity as any
      }
    ],
    flaggedSubscales: d.flagged_subscales ?? [],
    answers: d.responses.map((r) => ({
      itemNumber: r.item_number,
      statement: r.statement,
      value: r.value,
      selectedLabel: r.label
    })) as any
  }
}

const mockApiPayload: Dass21ApiResponse = {
  success: true,
  message: 'DASS-21 submission entry details retrieved successfully.',
  data: {
    id: 101,
    submission_date: '2026-11-09T08:30:00Z',
    student: {
      student_number: '202400123',
      name: 'Jane Doe',
      program: 'BSIT',
      year_level: '3rd Year'
    },
    subscales: {
      depression: { raw_score: 11, final_score: 22, severity: 'Severe', is_flagged: true },
      anxiety: { raw_score: 10, final_score: 20, severity: 'Extremely Severe', is_flagged: true },
      stress: { raw_score: 7, final_score: 14, severity: 'Normal', is_flagged: false }
    },
    is_flagged: true,
    flagged_subscales: ['Depression', 'Anxiety'],
    responses: [
      { item_number: 1, statement: 'I found it hard to wind down', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 2, statement: 'I was aware of dryness of my mouth', value: 3, label: 'Applied to me very much or most of the time' },
      { item_number: 3, statement: "I couldn't seem to experience any positive feeling at all", value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 4, statement: 'I experienced breathing difficulty (e.g. excessively rapid breathing, breathlessness in the absence of physical exertion)', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 5, statement: 'I found it difficult to work up the initiative to do things', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 6, statement: 'I tended to over-react to situations', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 7, statement: 'I experienced trembling (e.g. in the hands)', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 8, statement: 'I felt that I was using a lot of nervous energy', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 9, statement: 'I was worried about situations in which I might panic and make a fool of myself', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 10, statement: 'I felt that I had nothing to look forward to', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 11, statement: 'I found myself getting agitated', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 12, statement: 'I found it difficult to relax', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 13, statement: 'I felt down-hearted and blue', value: 3, label: 'Applied to me very much or most of the time' },
      { item_number: 14, statement: 'I was intolerant of anything that kept me from getting on with what I was doing', value: 0, label: 'Did not apply to me at all' },
      { item_number: 15, statement: 'I felt I was close to panic', value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 16, statement: 'I was unable to become enthusiastic about anything', value: 1, label: 'Applied to me to some degree, or some of the time' },
      { item_number: 17, statement: "I felt I wasn't worth much as a person", value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
      { item_number: 18, statement: 'I felt that I was rather touchy', value: 0, label: 'Did not apply to me at all' },
      { item_number: 19, statement: 'I was aware of the action of my heart in the absence of physical exertion', value: 0, label: 'Did not apply to me at all' },
      { item_number: 20, statement: 'I felt scared without any good reason', value: 0, label: 'Did not apply to me at all' },
      { item_number: 21, statement: 'I felt that life was meaningless', value: 0, label: 'Did not apply to me at all' }
    ]
  }
}

export function useDass21Detail(submissionId: MaybeRefOrGetter<string>) {
  const id = computed(() => toValue(submissionId))

  return useAsyncData<Dass21DetailViewModel>(
    () => `dass21-detail-${id.value || 'mock'}`,
    async () => {
      if (!id.value || id.value === 'mock-dass-21-submission') {
        return normalizeDass21Response(mockApiPayload)
      }

      const response = await $fetch<Dass21ApiResponse>(`/api/assessments/dass21/${encodeURIComponent(id.value)}`)
      return normalizeDass21Response(response)
    },
    {
      watch: [id]
    }
  )
}