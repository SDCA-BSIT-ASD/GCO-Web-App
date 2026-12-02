export interface StudentRecord {
  studentNumber: string
  firstName: string
  lastName: string
  emailAddress: string
  programName: string
  yearLevel: number
  status: string
}

export interface StudentsListResponse {
  success: true
  data: StudentRecord[]
}

export interface StudentsErrorResponse {
  success: false
  message: string
}

export type StudentsApiResponse = StudentsListResponse | StudentsErrorResponse

