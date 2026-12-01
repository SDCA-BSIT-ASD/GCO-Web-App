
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
      <details id="dass21-disclosure" class="collapse collapse-arrow border border-base-300 rounded-box">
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
    <div class="space-y-4">
      <DASS21Question
        v-for="(question, index) in questions"
        :key="question.id"
        :id="`question-${question.id}`"
        :number="question.id"
        :question="question.text"
        :show-error="showValidation && answers[index] === null"
        v-model="answers[index]"
      />
    </div>
            <!-- Submit Assessment -->
      <div class="flex justify-end pt-4">
        <button
          type="button"
          class="btn btn-primary"
          @click="validateAnswers"
        >
          Submit Assessment
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import DASS21Question from '~/components/dass21/DASS21Question.vue'

const answers = ref<(number | null)[]>(
  Array(21).fill(null)
)

const showValidation = ref(false)

//DASS-21 Questions
const questions = [
  { id: 1, category: 'stress', text: 'I found it hard to wind down' },
  { id: 2, category: 'anxiety', text: 'I was aware of dryness of my mouth' },
  { id: 3, category: 'depression', text: 'I couldn’t seem to experience any positive feeling at all ' },
  { id: 4, category: 'anxiety', text: 'I experienced breathing difficulty (e.g. excessively rapid breathing, breathlessness in the absence of physical exertion)' },
  { id: 5, category: 'depression', text: 'I found it difficult to work up the initiative to do things ' },
  { id: 6, category: 'stress', text: 'I tended to over-react to situations' },
  { id: 7, category: 'anxiety', text: 'I experienced trembling (e.g. in the hands)' },
  { id: 8, category: 'stress', text: 'I felt that I was using a lot of nervous energy' },
  { id: 9, category: 'anxiety', text: 'I was worried about situations in which I might panic and make a fool of myself' },
  { id: 10, category: 'depression', text: 'I felt that I had nothing to look forward to ' },
  { id: 11, category: 'stress', text: 'I found myself getting agitated' },
  { id: 12, category: 'stress', text: 'I found it difficult to relax ' },
  { id: 13, category: 'depression', text: 'I felt down-hearted and blue' },
  { id: 14, category: 'stress', text: 'I was intolerant of anything that kept me from getting on with what I was doing ' },
  { id: 15, category: 'anxiety', text: 'I felt I was close to panic' },
  { id: 16, category: 'depression', text: 'I was unable to become enthusiastic about anything' },
  { id: 17, category: 'depression', text: 'I felt I wasn’t worth much as a person' },
  { id: 18, category: 'stress', text: 'I felt that I was rather touchy' },
  { id: 19, category: 'anxiety', text: 'I was aware of the action of my heart in the absence of physical exertion (e.g. sense of heart rate increase, heart missing a beat) ' },
  { id: 20, category: 'anxiety', text: 'I felt scared without any good reason' },
  { id: 21, category: 'depression', text: 'I felt that life was meaningless' }
]

const validateAnswers = async () => {
  showValidation.value = true

  const firstUnansweredIndex = answers.value.findIndex(
    answer => answer === null
  )

  if (firstUnansweredIndex !== -1) {
  await nextTick()

  const unansweredQuestion = questions[firstUnansweredIndex]

  if (unansweredQuestion) {
    document
      .getElementById(`question-${unansweredQuestion.id}`)
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
  }

  return false
}
  return true
}
</script>