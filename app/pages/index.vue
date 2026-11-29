<template>
  <div class="bg-base-200 min-h-[calc(100vh-4rem)] p-6">
    <div class="mx-auto max-w-3xl rounded-box bg-base-100 p-6 shadow">
      <div v-if="currentUser" class="space-y-4">
        <div>
          <p class="text-sm uppercase tracking-wide text-base-content/60">Signed in as</p>
          <h1 class="text-2xl font-bold">{{ currentUser.firstName }} {{ currentUser.lastName }}</h1>
        </div>
        <div class="rounded-box bg-base-200 p-4">
          <p><strong>Email:</strong> {{ currentUser.emailAddress }}</p>
        </div>

        <!-- DASS-21 Assessment -->
        <div class="rounded-box border border-base-300 p-5 space-y-3">
          <h2 class="text-xl font-bold">
            Emotional Health & Wellbeing Check-In
          </h2>
          <p class="text-sm text-base-content/70">
            Take the DASS-21 assessment to check in on your emotional wellbeing.
          </p>
          <!--Disclosure Subtext-->
          <p class="text-xs text-base-content/50 italic">
            This check-in uses the Depression Anxiety Stress Scales (DASS-21),
            a standardized 21-item self-report questionnaire designed to assess
            symptoms related to depression, anxiety, and stress.
          </p>

         <!-- Expandable Disclosure Accordion -->
          <div class="border border-base-300 rounded-lg overflow-hidden">

            <button
              type="button"
              class="flex w-full items-center justify-between p-3 text-left font-medium hover:bg-base-200"
              @click="isDisclosureOpen = !isDisclosureOpen"
            >
              <span>About This Assessment</span>

              <span>{{ isDisclosureOpen ? '−' : '+' }}</span>
            </button>

            <div v-if="isDisclosureOpen" class="border-t border-base-300 p-4 space-y-3">

              <div>
                <h3 class="font-semibold">Data Privacy</h3>
                <p class="text-sm text-base-content/70">
                  Information about how assessment data is collected and stored.
                </p>
              </div>

              <div>
                <h3 class="font-semibold">Confidentiality</h3>
                <p class="text-sm text-base-content/70">
                  Information about who can access your assessment information.
                </p>
              </div>

              <div>
                <h3 class="font-semibold">Sharing Results</h3>
                <p class="text-sm text-base-content/70">
                  Information about how assessment results may be shared with guidance counselors.
                </p>
              </div>

              <div>
                <h3 class="font-semibold">About DASS-21</h3>
                <p class="text-sm text-base-content/70">
                  The DASS-21 is a 21-question self-report measure of depression,  anxiety, and stress symptoms.
                  It can help you reflect on your emotional wellbeing, but it is not a diagnostic tool and 
                  does not replace advice from a qualified professional. If you have any concerns about your mental health,
                  please consider reaching out to a qualified healthcare provider.
                </p>
              </div>

            </div>
          </div>
          
          <NuxtLink to="/dass21" class="btn btn-primary">
            Start Assessment
          </NuxtLink>
        </div>
        
      </div>
      <div v-else class="text-center">
        <p class="text-lg">You are not signed in.</p>
        <NuxtLink to="/login" class="btn btn-primary mt-4">Go to sign in</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

  const { currentUser } = useCurrentUser()

  const isDisclosureOpen = ref(false)
</script>