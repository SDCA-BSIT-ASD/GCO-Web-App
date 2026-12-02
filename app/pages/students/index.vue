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
    </div>
  </section>
</template>

<script setup lang="ts">
  import { Plus } from 'lucide-vue-next'
</script>

