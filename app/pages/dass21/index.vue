
<template>
  <div class="bg-base-200 min-h-[calc(100vh-4rem)] p-6">
    <div class="mx-auto max-w-3xl rounded-box bg-base-100 p-6 shadow space-y-6">

      <!-- Back to Dashboard -->
      <NuxtLink to="/" class="btn btn-ghost btn-sm">
        ← Back to Dashboard
      </NuxtLink>

      <!-- Assessment Heading -->
      <div class="space-y-2">
        <h1 id="dass21-heading" class="text-2xl font-bold">
          Emotional Health & Wellbeing Check-In
        </h1>

        <p id="dass21-instructions" class="text-sm text-base-content/70">
          Please read each statement carefully and select the response
          that best describes your experience.
        </p>

        <p id="dass21-description" class="text-xs text-base-content/50 italic">
          This assessment uses the Depression Anxiety Stress Scales
          (DASS-21), a standardized 21-item self-report questionnaire.
        </p>
      </div>

      <!-- Disclosure Accordion -->
      <details id ="dass21-disclosure" class="collapse collapse-arrow border border-base-300 rounded-box">
        <summary class="collapse-title font-medium">
          About This Assessment
        </summary>

        <div class="collapse-content space-y-3 text-sm">

          <div>
            <h2 class="font-semibold">Data Privacy</h2>
            <p class="text-base-content/70">
              Disclosure information pending confirmation from the school.
            </p>
          </div>

          <div>
            <h2 class="font-semibold">Confidentiality</h2>
            <p class="text-base-content/70">
              Disclosure information pending confirmation from the school.
            </p>
          </div>

          <div>
            <h2 class="font-semibold">Sharing Results</h2>
            <p class="text-base-content/70">
              Disclosure information pending confirmation from the school.
            </p>
          </div>

          <div>
            <h2 class="font-semibold">About DASS-21</h2>
            <p class="text-base-content/70">
              Additional instrument information pending confirmation.
            </p>
          </div>

        </div>
      </details>

      <!-- DASS-21 Questions will go here -->
    <DASS21Question
      :number="1"
      question="Sample question for testing"
      v-model="answers[0]"
    />

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import DASS21Question from '~/components/dass21/DASS21Question.vue'

const answers = ref<(number | null)[]>(
  Array(21).fill(null)
)
</script>