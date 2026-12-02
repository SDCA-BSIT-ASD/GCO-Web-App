<template>
  <section class="min-h-[calc(100vh-4rem)] bg-base-200 p-6">
    <div class="mx-auto max-w-6xl space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">Students</h1>
          <p class="text-sm text-base-content/70">
            View and manage all student records.
          </p>
        </div>

        <NuxtLink to="/students/new" class="btn btn-primary btn-sm">
          <Plus class="h-4 w-4" aria-hidden="true" />
          Add Student
        </NuxtLink>
      </div>

      <div
        v-if="pending"
        role="status"
        aria-live="polite"
        class="flex flex-col items-center justify-center gap-3 rounded-box border border-base-300 bg-base-100 px-6 py-12 shadow-sm"
      >
        <span class="loading loading-spinner loading-md text-primary" aria-hidden="true"></span>
        <p class="text-sm text-base-content/70">Loading student records...</p>
      </div>

      <div
        v-else-if="errorMessage"
        role="alert"
        class="alert alert-error flex flex-wrap items-center justify-between gap-4 shadow-sm"
      >
        <div class="flex items-center gap-3">
          <CircleAlert class="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{{ errorMessage }}</span>
        </div>
        <button type="button" class="btn btn-sm" @click="handleRetry">
          Try again
        </button>
      </div>

      <StudentEmptyState v-else-if="students.length === 0" />

      <StudentTable
        v-else
        :students="students"
        @select="handleSelectStudent"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
  import { CircleAlert, Plus } from 'lucide-vue-next'
  import type { StudentRecord } from '~/types/student'

  const { students, pending, errorMessage, refresh } = useStudents()

  function handleRetry() {
    refresh()
  }

  function handleSelectStudent(_student: StudentRecord) {
    // Detail navigation will be wired once the detail route and identifier are finalized.
  }
</script>

