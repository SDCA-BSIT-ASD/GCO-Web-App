<template>
  <div class="overflow-x-auto rounded-box border border-base-300 bg-base-100 shadow-sm">
    <table class="table w-full">
      <caption class="sr-only">
        Student records
      </caption>
      <thead>
        <tr>
          <th scope="col" class="whitespace-nowrap">Student Number</th>
          <th scope="col" class="whitespace-nowrap">Full Name</th>
          <th scope="col" class="whitespace-nowrap">Email Address</th>
          <th scope="col" class="whitespace-nowrap">Program</th>
          <th scope="col" class="whitespace-nowrap">Year Level</th>
          <th scope="col" class="whitespace-nowrap">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="student in students"
          :key="student.studentNumber"
          tabindex="0"
          :aria-label="`View details for ${getFullName(student) || student.studentNumber}`"
          class="cursor-pointer transition-colors hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          @click="handleRowSelect(student)"
          @keydown.enter.prevent="handleRowSelect(student)"
          @keydown.space.prevent="handleRowSelect(student)"
        >
          <td class="whitespace-nowrap font-mono text-sm">
            {{ student.studentNumber }}
          </td>
          <td class="whitespace-nowrap font-medium">
            {{ getFullName(student) }}
          </td>
          <td class="whitespace-nowrap">
            {{ student.emailAddress }}
          </td>
          <td class="min-w-56">
            {{ student.programName }}
          </td>
          <td class="whitespace-nowrap">
            {{ student.yearLevel }}
          </td>
          <td class="whitespace-nowrap">
            <span class="badge badge-sm" :class="getStatusBadgeClass(student.status)">
              {{ student.status }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
  import type { StudentRecord } from '~/types/student'

  defineProps<{
    students: StudentRecord[]
  }>()

  const emit = defineEmits<{
    select: [student: StudentRecord]
  }>()

  function getFullName(student: StudentRecord): string {
    return [student.firstName, student.lastName]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(' ')
  }

  function getStatusBadgeClass(status: string): string {
    switch (status.trim().toLowerCase()) {
      case 'active':
        return 'badge-success badge-soft'
      case 'inactive':
        return 'badge-ghost'
      case 'graduated':
        return 'badge-info badge-soft'
      case 'dropped':
      case 'suspended':
        return 'badge-error badge-soft'
      default:
        return 'badge-neutral badge-soft'
    }
  }

  function handleRowSelect(student: StudentRecord) {
    emit('select', student)
  }
</script>
