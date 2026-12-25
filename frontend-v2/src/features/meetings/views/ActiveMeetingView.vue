<template>
  <div class="active-meeting-view bg-base-200 min-h-full lg:h-full lg:max-h-full flex flex-col lg:overflow-hidden w-full max-w-full min-w-0">
    <!-- Header Superior Compacto -->
    <div class="bg-base-100 border-b border-base-200 shrink-0">
      <div class="max-w-7xl mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          class="btn btn-ghost min-h-11 px-2 gap-1.5 text-on-surface-variant hover:text-on-surface font-medium text-sm normal-case shrink-0"
          data-test="back-to-meetings-btn"
          @click="goBackToMeetings"
        >
          <NavArrowLeft class="w-5 h-5 shrink-0" aria-hidden="true" />
          <span class="hidden sm:inline">Volver a Reuniones</span>
          <span class="sm:hidden">Volver</span>
        </button>

        <div class="flex items-center gap-2 min-w-0">
          <div class="flex items-center gap-2 px-3 py-1.5 bg-error/10 border border-error/30 rounded-full text-error text-xs font-bold min-w-0">
            <span class="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-error"></span>
            </span>
            <span class="truncate">
              Reunión <span v-if="shortMeetingId">#{{ shortMeetingId }}</span> En Curso
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-2 sm:py-3 w-full flex-1 flex flex-col lg:overflow-hidden min-h-0 min-w-0">
      <LoadingSpinner :loading="store.loading" />
      <ErrorMessage :error="store.error" />

      <div v-if="store.meeting && !store.loading" class="flex-1 flex flex-col lg:overflow-hidden min-h-0 min-w-0 gap-2">
        <!-- Mobile Solo-Monitor Banner via OperationGuard -->
        <OperationGuard
          operation-name="Operaciones de asamblea activa"
          mode="banner"
          compact
          title="Modo Solo Monitor (Móvil)"
          reason="Por seguridad contable, el registro de cobros, revaluación, compra o modificación de acciones, desembolsos y cierre están bloqueados en móvil. Puedes consultar totales, caja, estado de socios y recibos en tiempo real."
        >
          <div class="flex-1 flex flex-col lg:overflow-hidden min-h-0 min-w-0 gap-2">
            <MeetingSummaryCard :summary="store.summary" class="shrink-0" />
            <StepNavigator
              :current-step="store.currentStep"
              class="shrink-0"
              @step-change="handleStepChange"
            />

            <!-- Contenido de los 5 pasos (scroll libre en <lg, split-pane fijo en lg+) -->
            <div class="flex-1 lg:overflow-hidden min-h-0 min-w-0">
              <Step1Collection
                v-if="store.currentStep === 1"
                @completed="handleStepCompleted"
              />
              <Step2Revaluation
                v-if="store.currentStep === 2"
                @completed="handleStepCompleted"
              />
              <Step3StockPurchase
                v-if="store.currentStep === 3"
                @completed="handleStepCompleted"
              />
              <Step4StockModification
                v-if="store.currentStep === 4"
                @completed="handleStepCompleted"
              />
              <Step5Disbursements
                v-if="store.currentStep === 5"
              />
            </div>
          </div>
        </OperationGuard>
      </div>

      <div v-else-if="!store.loading && !store.meeting" class="text-center py-12 shrink-0">
        <p class="text-on-surface-variant">No hay reunión activa</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { NavArrowLeft } from 'iconoir-vue/regular'
import { useActiveMeetingStore } from '../stores/activeMeeting'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import MeetingSummaryCard from '../components/active-meeting/MeetingSummaryCard.vue'
import StepNavigator from '../components/active-meeting/StepNavigator.vue'
import Step1Collection from '../components/active-meeting/Step1Collection.vue'
import Step2Revaluation from '../components/active-meeting/Step2Revaluation.vue'
import Step3StockPurchase from '../components/active-meeting/Step3StockPurchase.vue'
import Step4StockModification from '../components/active-meeting/Step4StockModification.vue'
import Step5Disbursements from '../components/active-meeting/Step5Disbursements.vue'

const router = useRouter()
const store = useActiveMeetingStore()

const shortMeetingId = computed(() => {
  const id = store.meeting?.id
  if (!id) return ''
  return id.length > 8 ? id.slice(0, 8) : id
})

onMounted(async () => {
  if (!store.meeting) {
    await store.fetchActiveMeeting()
  }
  if (store.meeting && !store.summary) {
    await store.fetchSummary()
  }
})

function goBackToMeetings() {
  router.push('/meetings')
}

function handleStepChange(step: number) {
  store.goToStep(step)
}

function handleStepCompleted() {
  store.nextStep()
}
</script>
