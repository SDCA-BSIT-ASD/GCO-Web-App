import type {
  StudentRecord,
  StudentsApiResponse,
  StudentsErrorResponse
} from '~/types/student'

const DEFAULT_ERROR_MESSAGE = 'Unable to load student records. Please try again.'

interface FetchErrorPayload {
  message?: unknown
  statusMessage?: unknown
  data?: {
    message?: unknown
    statusMessage?: unknown
  }
}

function getNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function extractErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const fetchError = err as {
      data?: FetchErrorPayload
      statusMessage?: unknown
    }

    const serverMessage =
      getNonEmptyString(fetchError.data?.message) ??
      getNonEmptyString(fetchError.data?.data?.message) ??
      getNonEmptyString(fetchError.data?.statusMessage) ??
      getNonEmptyString(fetchError.statusMessage)

    if (serverMessage) {
      return serverMessage
    }
  }

  return DEFAULT_ERROR_MESSAGE
}

function isErrorResponse(response: StudentsApiResponse | null | undefined): response is StudentsErrorResponse {
  return Boolean(response && response.success === false)
}

export function useStudents() {
  const { data, pending, error, refresh } = useFetch<StudentsApiResponse>('/api/students', {
    server: false
  })

  const students = computed<StudentRecord[]>(() => {
    if (!data.value || !data.value.success || !Array.isArray(data.value.data)) {
      return []
    }

    return data.value.data
  })

  const errorMessage = computed<string | null>(() => {
    if (error.value) {
      return extractErrorMessage(error.value)
    }

    if (isErrorResponse(data.value)) {
      return getNonEmptyString(data.value.message) ?? DEFAULT_ERROR_MESSAGE
    }

    return null
  })

  return {
    students,
    pending,
    error,
    errorMessage,
    refresh
  }
}

