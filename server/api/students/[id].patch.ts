import { defineEventHandler, getRouterParam, readBody, setResponseStatus, type H3Event } from 'h3'
import { isValidObjectId } from 'mongoose'

import { AcademicProgramModel } from '../../models/AcademicProgram'
import { EmployeeModel } from '../../models/Employee'
import { StudentModel } from '../../models/Student'
import { UserModel } from '../../models/User'
import { getSessionUser } from '../../utils/auth'

type FieldErrors = Record<string, string>

// Request body fields from the API contract, mapped to their model paths.
const FIELD_TO_MODEL_PATH = {
  firstName: 'firstName',
  lastName: 'lastName',
  email: 'emailAddress',
  studentNumber: 'studentNumber',
  program: 'programName',
  yearLevel: 'yearLevel',
  status: 'status'
} as const

type EditableField = keyof typeof FIELD_TO_MODEL_PATH

const MODEL_PATH_TO_FIELD = Object.fromEntries(
  Object.entries(FIELD_TO_MODEL_PATH).map(([field, path]) => [path, field])
) as Record<string, EditableField>

const CONFLICT_MESSAGES = {
  email: 'Student email is already used by an active student.',
  studentNumber: 'Student number is already assigned to an active student.'
}

class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors: FieldErrors = {}
  ) {
    super(message)
  }
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

function caseInsensitiveExact(value: string) {
  return { $regex: new RegExp(`^${escapeRegex(value)}$`, 'i') }
}

async function verifyAdminAuthorization(event: H3Event) {
  const sessionUser = getSessionUser(event)

  if (!sessionUser?.emailAddress) {
    throw new ApiError(401, 'Authentication required. Please log in.')
  }

  const admin = await EmployeeModel.findOne({
    emailAddress: sessionUser.emailAddress,
    isAdmin: true
  })

  if (!admin) {
    throw new ApiError(403, 'You do not have permission.')
  }
}

async function readUpdatePayload(event: H3Event) {
  let body: unknown
  try {
    body = await readBody(event)
  } catch {
    throw new ApiError(400, 'Invalid request format')
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Invalid request format')
  }

  const payload = body as Record<string, unknown>
  const fields = Object.keys(payload)

  if (fields.length === 0 || fields.some(field => !(field in FIELD_TO_MODEL_PATH))) {
    throw new ApiError(400, 'Invalid request format')
  }

  return payload as Partial<Record<EditableField, unknown>>
}

function validateName(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) {
    return { error: `${label} is required.` }
  }
  return { value: value.trim() }
}

function validateEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (!/^[^\s@]+@sdca\.edu\.ph$/.test(email)) {
    return { error: 'Email address must belong to the @sdca.edu.ph domain.' }
  }
  return { value: email }
}

function validateStudentNumber(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    return { error: 'Student number must be a positive integer.' }
  }
  return { value }
}

function validateYearLevel(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    return { error: 'Year level must be an integer between 1 and 5.' }
  }
  return { value }
}

function validateStatus(value: unknown) {
  if (value !== 'Regular' && value !== 'Irregular') {
    return { error: 'Status must be either \'Regular\' or \'Irregular\'.' }
  }
  return { value }
}

// A program must exist and be active. The student's current program is still
// accepted if it has since been deactivated, so resending unchanged data works.
async function validateProgram(value: unknown, currentProgramName: string | undefined) {
  const programName = typeof value === 'string' ? value.trim() : ''
  const error = { error: 'Program must match an existing active academic program.' }

  if (!programName) {
    return error
  }

  const program = await AcademicProgramModel.findOne({ programName: caseInsensitiveExact(programName) })
  if (!program) {
    return error
  }

  const isCurrentProgram = program.programName.toLowerCase() === currentProgramName?.toLowerCase()
  if (program.isActive === false && !isCurrentProgram) {
    return error
  }

  return { value: program.programName }
}

async function validateUpdates(
  payload: Partial<Record<EditableField, unknown>>,
  currentProgramName: string | undefined
) {
  const errors: FieldErrors = {}
  const updates: Record<string, unknown> = {}

  const results: Partial<Record<EditableField, { value?: unknown, error?: string }>> = {}
  if ('firstName' in payload) results.firstName = validateName(payload.firstName, 'First name')
  if ('lastName' in payload) results.lastName = validateName(payload.lastName, 'Last name')
  if ('email' in payload) results.email = validateEmail(payload.email)
  if ('studentNumber' in payload) results.studentNumber = validateStudentNumber(payload.studentNumber)
  if ('program' in payload) results.program = await validateProgram(payload.program, currentProgramName)
  if ('yearLevel' in payload) results.yearLevel = validateYearLevel(payload.yearLevel)
  if ('status' in payload) results.status = validateStatus(payload.status)

  for (const [field, result] of Object.entries(results) as [EditableField, { value?: unknown, error?: string }][]) {
    if (result.error) {
      errors[field] = result.error
    } else {
      updates[FIELD_TO_MODEL_PATH[field]] = result.value
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, 'Validation failed.', errors)
  }

  return updates
}

async function checkConflicts(updates: Record<string, unknown>, studentId: string) {
  const errors: FieldErrors = {}

  if (typeof updates.emailAddress === 'string') {
    const emailTaken = await UserModel.exists({
      emailAddress: caseInsensitiveExact(updates.emailAddress),
      _id: { $ne: studentId }
    })
    if (emailTaken) errors.email = CONFLICT_MESSAGES.email
  }

  if (updates.studentNumber !== undefined) {
    const numberTaken = await StudentModel.exists({
      studentNumber: updates.studentNumber,
      _id: { $ne: studentId }
    })
    if (numberTaken) errors.studentNumber = CONFLICT_MESSAGES.studentNumber
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(409, 'Conflict detected.', errors)
  }
}

// Maps database-level failures (races past the pre-checks, schema validators)
// onto the contract's error responses.
function toApiError(error: unknown) {
  if (error instanceof ApiError) {
    return error
  }

  if (error instanceof Error && 'code' in error && error.code === 11000) {
    const keyPattern = (error as { keyPattern?: Record<string, unknown> }).keyPattern ?? {}
    const errors: FieldErrors = {}
    if ('emailAddress' in keyPattern) errors.email = CONFLICT_MESSAGES.email
    if ('studentNumber' in keyPattern) errors.studentNumber = CONFLICT_MESSAGES.studentNumber
    return new ApiError(409, 'Conflict detected.', errors)
  }

  if (error instanceof Error && error.name === 'ValidationError') {
    const pathErrors = (error as { errors?: Record<string, { message: string }> }).errors ?? {}
    const errors: FieldErrors = {}
    for (const [path, detail] of Object.entries(pathErrors)) {
      errors[MODEL_PATH_TO_FIELD[path] ?? path] = detail.message
    }
    return new ApiError(422, 'Validation failed.', errors)
  }

  console.error('Failed to update student:', error)
  return new ApiError(500, 'An unexpected error occurred.')
}

async function updateStudent(event: H3Event) {
  await verifyAdminAuthorization(event)

  const studentId = getRouterParam(event, 'id')
  if (!studentId || !isValidObjectId(studentId)) {
    throw new ApiError(404, 'Student not found.')
  }

  const payload = await readUpdatePayload(event)

  const student = await StudentModel.findById(studentId)
  if (!student) {
    throw new ApiError(404, 'Student not found.')
  }

  const updates = await validateUpdates(payload, student.programName)
  await checkConflicts(updates, studentId)

  const updatedStudent = await StudentModel.findByIdAndUpdate(
    studentId,
    { $set: updates },
    { new: true, runValidators: true }
  )

  if (!updatedStudent) {
    throw new ApiError(404, 'Student not found.')
  }

  return {
    success: true,
    message: 'Student updated successfully.',
    data: updatedStudent
  }
}

export default defineEventHandler(async (event) => {
  try {
    return await updateStudent(event)
  } catch (error) {
    const apiError = toApiError(error)
    setResponseStatus(event, apiError.statusCode)
    return {
      success: false,
      message: apiError.message,
      errors: apiError.errors
    }
  }
})
