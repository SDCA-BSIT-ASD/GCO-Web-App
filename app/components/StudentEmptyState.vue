<template>
  <div class="rounded-box border border-base-300 bg-base-100 px-6 py-12 text-center shadow-sm">
    <div class="mx-auto flex max-w-md flex-col items-center gap-3">
      <div class="flex h-12 w-12 items-center justify-center rounded-full bg-base-200 text-base-content/60">
        <Users class="h-6 w-6" aria-hidden="true" />
      </div>
      <p class="text-base font-medium text-base-content">
        No students have been added yet.
      </p>
      <p class="text-sm text-base-content/60">
        Student records will appear here once they are added.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { Users } from 'lucide-vue-next'
</script>
