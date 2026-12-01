<script setup lang="ts">
defineProps<{
  id: string
  number: number
  question: string
  showError?: boolean
}>()

const selectedAnswer = defineModel<number | null>()

const options = [
  { value: 0, label: 'Did not apply to me at all' },
  { value: 1, label: 'Applied to me to some degree, or some of the time' },
  { value: 2, label: 'Applied to me to a considerable degree or a good part of time' },
  { value: 3, label: 'Applied to me very much or most of the time' }
]
</script>

<template>
  <div
    :id="id"
    class="rounded-box border border-base-300 p-5 space-y-4"
>
    <h3 class="font-bold">
      Question {{ number }}
    </h3>

    <p>{{ question }}</p>
     <p
      v-if="showError"
      class="text-error text-sm"
      >
      This question is required.
      </p>

    <div class="space-y-2">
      <label
        v-for="option in options"
        :key="option.value"
        class="flex items-center gap-3 rounded-lg border border-base-300 p-3 cursor-pointer hover:bg-base-200"
      >
        <input
          type="radio"
          :name="`question-${number}`"
          :value="option.value"
          v-model="selectedAnswer"
          class="radio radio-primary"
        />

        <span class="text-sm">
          {{ option.value }} — {{ option.label }}
        </span>
      </label>
    </div>
  </div>
</template>