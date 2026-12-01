import type { Model, SchemaDefinition } from 'mongoose'
import { defineMongooseDiscriminatorModel } from '#nuxt/mongoose'

import type { Student } from '#shared/types/User'
import { UserModel } from './User'

const studentSchema: SchemaDefinition<Student> = {
  // Sparse: students share the `users` collection with employees, who have no
  // student number. A non-sparse unique index would treat every employee as a
  // duplicate `null` and fail to build.
  studentNumber: {
    type: Number,
    required: true,
    unique: true,
    sparse: true
  },
  programName: {
    type: String,
    required: true
  },
  yearLevel: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    required: true
  }
}

// nuxt-mongoose uses one type parameter for both the base model and the
// discriminator, so it infers `User` from UserModel. Cast to expose the
// student-specific fields.
export const StudentModel = defineMongooseDiscriminatorModel({
  name: 'Student',
  baseModel: UserModel,
  schema: studentSchema
}) as unknown as Model<Student>