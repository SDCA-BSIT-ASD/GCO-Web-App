import { EmployeeModel } from '../../models/Employee'
import { getSessionUser } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const user = getSessionUser(event)

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized'
    })
  }

  const isCounselor = typeof user.emailAddress === 'string'
    && Boolean(await EmployeeModel.findOne({
      emailAddress: user.emailAddress,
      type: 'Counselor'
    }))

  return {
    user: {
      ...user,
      isCounselor
    }
  }
})
