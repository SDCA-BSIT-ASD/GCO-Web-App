<template>
  <div class="min-h-[calc(100vh-4rem)] bg-base-200 px-4 py-3 sm:px-6">
    <div class="mx-auto max-w-7xl space-y-3">
      <!-- Compact Header -->
      <header class="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-2.5">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-sm -ml-2" @click="goBack">
            <ArrowLeft class="h-4 w-4" />
            Back
          </button>
          <div>
            <h1 class="text-xl font-bold leading-tight sm:text-2xl">DASS-21 Submission Details</h1>
            <p class="text-xs text-base-content/60">Read-only counselor review</p>
          </div>
        </div>
        <div v-if="submission" class="text-left sm:text-right">
          <p class="text-[11px] uppercase tracking-wide text-base-content/60">Submitted</p>
          <p class="text-sm font-medium">{{ formatDate(submission.submittedAt) }}</p>
        </div>
      </header>

      <div v-if="pending" class="rounded-box bg-base-100 p-8 text-center shadow-sm" role="status">
        <span class="loading loading-spinner loading-md text-primary"></span>
        <p class="mt-3 text-sm">Loading submission details...</p>
      </div>

      <div v-else-if="error" class="alert alert-error py-2.5 text-sm" role="alert">
        <span>{{ error.data?.message || error.message }}</span>
      </div>

      <template v-else-if="submission">
        <!-- Slim Flagged Banner -->
        <section
          v-if="submission.flaggedSubscales.length"
          class="alert alert-warning py-2.5 shadow-sm"
          role="alert"
        >
          <TriangleAlert class="h-5 w-5 shrink-0" />
          <div class="flex flex-wrap items-baseline gap-x-2 text-sm">
            <h2 class="font-bold">Follow-up attention required:</h2>
            <p>{{ flaggedSubscaleText }} reached a Severe or Extremely Severe level.</p>
          </div>
        </section>

        <!-- Side-by-Side Student Profile & Subscale Scores -->
        <div class="grid gap-3 lg:grid-cols-12">
          <!-- Student Profile (5 cols) -->
          <section
            class="card border border-base-200 bg-base-100 shadow-sm lg:col-span-5"
            aria-labelledby="student-summary-heading"
          >
            <div class="card-body p-4">
              <h2 id="student-summary-heading" class="text-sm font-bold uppercase tracking-wide text-base-content/70">
                Student Profile
              </h2>
              <dl class="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                <div>
                  <dt class="text-xs text-base-content/60">Student name</dt>
                  <dd class="font-semibold">{{ submission.student.name }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-base-content/60">Student number</dt>
                  <dd class="font-semibold">{{ submission.student.studentNumber }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-base-content/60">Program</dt>
                  <dd class="font-semibold leading-snug">{{ submission.student.program }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-base-content/60">Year level</dt>
                  <dd class="font-semibold">
                    {{
                      typeof submission.student.yearLevel === 'number'
                        ? `Year ${submission.student.yearLevel}`
                        : submission.student.yearLevel
                    }}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <!-- Subscale Scores (7 cols) -->
          <section
            class="card border border-base-200 bg-base-100 shadow-sm lg:col-span-7"
            aria-labelledby="scores-heading"
          >
            <div class="card-body p-4">
              <div class="flex flex-wrap items-baseline justify-between gap-1">
                <h2 id="scores-heading" class="text-sm font-bold uppercase tracking-wide text-base-content/70">
                  Subscale Scores
                </h2>
                <p class="text-xs text-base-content/60">Final score = raw score × 2</p>
              </div>
              <div class="mt-1.5 grid gap-2.5 sm:grid-cols-3">
                <article
                  v-for="subscale in submission.subscales"
                  :key="subscale.name"
                  class="rounded-lg border border-base-200 bg-base-200/40 p-3"
                >
                  <div class="flex items-center justify-between gap-1">
                    <h3 class="text-sm font-semibold">{{ subscale.name }}</h3>
                    <span :class="['badge badge-sm font-medium', severityClass(subscale.severity)]">
                      {{ subscale.severity }}
                    </span>
                  </div>
                  <div class="mt-1.5 flex items-baseline justify-between">
                    <p class="text-2xl font-bold leading-none">{{ subscale.finalScore }}</p>
                    <p class="text-xs text-base-content/60">Raw: {{ subscale.rawScore }} × 2</p>
                  </div>
                </article>
              </div>
            </div>
          </section>
        </div>

        <!-- Compact 0-1-2-3 DASS-21 Item Responses Sheet -->
        <section class="card border border-base-200 bg-base-100 shadow-sm" aria-labelledby="responses-heading">
          <div class="card-body p-0">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 px-4 py-2.5">
              <div>
                <h2 id="responses-heading" class="text-base font-bold">Item Responses</h2>
              </div>
              <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-base-content/70">
                <span><strong>0</strong> = Did not apply at all</span>
                <span><strong>1</strong> = Some degree / some of the time</span>
                <span><strong>2</strong> = Considerable degree / good part of time</span>
                <span><strong>3</strong> = Very much / most of the time</span>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <thead>
                  <tr class="border-b border-base-200 bg-base-200/50 text-xs text-base-content/70">
                    <th class="w-10 py-2 pl-4 pr-1 text-left font-semibold">#</th>
                    <th class="py-2 px-2 text-left font-semibold">Statement</th>
                    <th
                      v-for="scale in [0, 1, 2, 3]"
                      :key="scale"
                      class="w-10 py-2 px-1 text-center font-semibold"
                    >
                      {{ scale }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-base-200/70">
                  <tr
                    v-for="answer in submission.answers"
                    :key="answer.itemNumber"
                    class="hover:bg-base-200/30"
                  >
                    <td class="py-1.5 pl-4 pr-1 font-semibold text-base-content/70">
                      {{ answer.itemNumber }}
                    </td>
                    <td class="py-1.5 px-2 text-sm text-base-content">
                      {{ answer.statement }}
                    </td>
                    <td
                      v-for="scale in [0, 1, 2, 3]"
                      :key="scale"
                      class="py-1.5 px-1 text-center"
                    >
                      <span
                        :class="[
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs transition-colors',
                          isSelectedScale(answer, scale)
                            ? 'bg-primary font-bold text-primary-content shadow-xs'
                            : 'text-base-content/40'
                        ]"
                      >
                        {{ scale }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ArrowLeft, TriangleAlert } from 'lucide-vue-next'

  const route = useRoute()
  const router = useRouter()
  const submissionId = computed(() => String(route.query.id || ''))
  const { data: submission, pending, error } = useDass21Detail(submissionId)

  const flaggedSubscaleText = computed(() => {
    if (!submission.value) {
      return ''
    }

    if (submission.value.flaggedSubscales.length === 1) {
      return submission.value.flaggedSubscales[0]
    }

    const names = submission.value.flaggedSubscales
    return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
  })

  function isSelectedScale(answer: Record<string, unknown>, scale: number) {
    const numeric = answer.score ?? answer.value ?? answer.selectedValue
    if (typeof numeric === 'number') {
      return numeric === scale
    }

    const label = String(answer.selectedLabel ?? '').toLowerCase()
    if (scale === 0) return label.includes('did not apply')
    if (scale === 1) return label.includes('some degree')
    if (scale === 2) return label.includes('considerable degree')
    if (scale === 3) return label.includes('very much')
    return false
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-PH', {
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(new Date(value))
  }

  function severityClass(severity: string) {
    if (severity === 'Normal') return 'badge-success'
    if (severity === 'Mild') return 'badge-info'
    if (severity === 'Moderate') return 'badge-warning'
    return 'badge-error'
  }

  async function goBack() {
    const source = typeof route.query.from === 'string' ? route.query.from : ''

    if (source.startsWith('/') && !source.startsWith('//')) {
      await router.push(source)
      return
    }

    if (window.history.length > 1) {
      router.back()
      return
    }

    await navigateTo('/counselor/dass-21')
  }
</script>