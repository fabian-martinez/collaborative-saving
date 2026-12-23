<template>
  <div class="members-view space-y-4 sm:space-y-6 min-w-0">
    <!-- Stackable Responsive Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <h1 class="text-xl sm:text-2xl font-bold m-0">Miembros</h1>
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
        <div class="relative flex-1 sm:flex-initial">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar por nombre, email o identificación..."
            aria-label="Buscar miembros"
            class="input input-bordered w-full sm:w-64 lg:w-72 pl-10 min-h-11"
          />
          <Search
            class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant pointer-events-none"
            aria-hidden="true"
          />
        </div>
        <OperationGuard operation-name="Crear miembro" mode="hide">
          <button
            type="button"
            class="btn btn-success min-h-11 shrink-0"
            data-test="new-member-btn"
            @click="openCreateModal"
          >
            Nuevo Miembro
          </button>
        </OperationGuard>
      </div>
    </div>

    <!-- Mobile read-only scope banner (only rendered on <768px) -->
    <OperationGuard
      operation-name="Gestión de miembros"
      mode="banner"
      compact
      reason="En móvil puedes consultar el directorio y abrir la ficha de cada socio. Para crear, editar o eliminar socios usa iPad/Tablet o escritorio."
    />

    <LoadingSpinner :loading="store.loading" message="Cargando miembros..." />
    <ErrorMessage :error="store.error" />

    <DataTable
      v-if="!store.loading && !store.error"
      :data="filteredItems"
      :columns="columns"
      :actions="!isMobile"
      :empty-message="searchQuery ? 'No se encontraron miembros' : 'No hay miembros registrados'"
      table-label="Listado de miembros"
      row-key="id"
    >
      <!-- Mobile Cards Slot (<768px: direct tap to /members/:id, zero destructive controls) -->
      <template #mobile-card="{ item }">
        <button
          type="button"
          data-test="member-mobile-card"
          class="w-full text-left rounded-box border border-outline-variant/60 bg-base-100 p-4 shadow-xs hover:border-primary/50 active:bg-base-200/70 transition-colors min-h-11 flex items-center gap-3"
          @click="viewMember(item.id)"
        >
          <div
            class="w-10 h-10 rounded-full bg-primary/10 text-primary font-semibold text-sm flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            {{ getInitials(item.name) }}
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-sm text-on-surface truncate">{{ item.name }}</span>
              <span class="badge badge-sm shrink-0" :class="getStatusBadgeClass(item.status)">
                {{ formatStatus(item.status) }}
              </span>
            </div>
            <p class="text-xs text-on-surface-variant truncate">{{ item.email }}</p>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-on-surface-variant font-mono">
              <span>ID: {{ item.identification_number || 'Sin registrar' }}</span>
              <span>Registro: {{ formatDate(item.registration_date) }}</span>
            </div>
          </div>
          <NavArrowRight class="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
        </button>
      </template>

      <!-- Name Slot (consolidates email underneath on iPad 768-1023px) -->
      <template #cell-name="{ item }">
        <div class="min-w-0">
          <p class="font-medium text-on-surface break-words">{{ item.name }}</p>
          <p v-if="isTablet" class="text-xs text-on-surface-variant truncate max-w-[16rem]">
            {{ item.email }}
          </p>
        </div>
      </template>

      <!-- Date Slot -->
      <template #cell-registration_date="{ item }">
        <span class="font-medium tabular-nums whitespace-nowrap">{{ formatDate(item.registration_date) }}</span>
      </template>

      <!-- Status Slot -->
      <template #cell-status="{ item }">
        <span class="badge" :class="getStatusBadgeClass(item.status)">
          {{ formatStatus(item.status) }}
        </span>
      </template>

      <!-- Actions Slot (iPad: View + 44px Overflow Menu; Desktop: View + Edit | Delete) -->
      <template #actions="{ item }">
        <!-- iPad / Tablet: touch-safe 44px View + Overflow menu separating Delete -->
        <div v-if="isTablet" class="relative inline-flex items-center justify-center gap-1">
          <button
            type="button"
            class="btn btn-ghost min-h-11 min-w-11 px-2"
            title="Ver detalles"
            :aria-label="`Ver detalles de ${item.name}`"
            @click="viewMember(item.id)"
          >
            <Eye class="w-5 h-5" aria-hidden="true" />
          </button>

          <div class="relative">
            <button
              type="button"
              class="btn btn-ghost min-h-11 min-w-11 px-2"
              :aria-label="`Más acciones para ${item.name}`"
              :aria-expanded="openActionMenuId === item.id"
              aria-haspopup="menu"
              data-test="ipad-overflow-trigger"
              @click.stop="toggleActionMenu(item.id)"
            >
              <MoreVert class="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              v-if="openActionMenuId === item.id"
              role="menu"
              data-test="ipad-overflow-menu"
              class="absolute right-0 mt-1 w-44 rounded-box bg-base-100 border border-outline-variant shadow-lg p-1.5 z-20 text-left"
              @click.stop
            >
              <button
                type="button"
                role="menuitem"
                class="btn btn-ghost btn-sm w-full justify-start min-h-11 gap-2 font-normal"
                data-test="overflow-edit-btn"
                @click="handleMenuEdit(item)"
              >
                <EditPencil class="w-4 h-4" aria-hidden="true" />
                Editar socio
              </button>
              <div class="my-1 border-t border-outline-variant/50" role="separator" />
              <button
                type="button"
                role="menuitem"
                class="btn btn-ghost btn-sm w-full justify-start min-h-11 gap-2 font-normal text-error hover:bg-error/10"
                data-test="overflow-delete-btn"
                @click="handleMenuDelete(item)"
              >
                <Trash class="w-4 h-4" aria-hidden="true" />
                Eliminar socio
              </button>
            </div>
          </div>
        </div>

        <!-- Desktop: View + Edit, visually separated from Delete -->
        <div v-else class="inline-flex items-center justify-center gap-1">
          <button
            type="button"
            class="btn btn-sm btn-ghost min-h-11 min-w-11 lg:min-h-9 lg:min-w-9"
            title="Ver detalles"
            :aria-label="`Ver detalles de ${item.name}`"
            @click="viewMember(item.id)"
          >
            <Eye class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-sm btn-ghost min-h-11 min-w-11 lg:min-h-9 lg:min-w-9"
            title="Editar"
            :aria-label="`Editar a ${item.name}`"
            @click="editMember(item)"
          >
            <EditPencil class="w-4 h-4" aria-hidden="true" />
          </button>
          <span class="h-5 w-px bg-outline-variant/60 mx-1" aria-hidden="true" />
          <button
            type="button"
            class="btn btn-sm btn-ghost min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 text-error hover:bg-error/10"
            title="Eliminar"
            :aria-label="`Eliminar a ${item.name}`"
            @click="confirmDelete(item)"
          >
            <Trash class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </template>
    </DataTable>

    <!-- Create Modal -->
    <Modal :show="showCreateModal" title="Nuevo Miembro" @close="showCreateModal = false">
      <MemberForm @submit="handleCreate" @cancel="showCreateModal = false" />
    </Modal>

    <!-- Edit Modal -->
    <Modal :show="showEditModal" title="Editar Miembro" @close="showEditModal = false">
      <MemberForm
        v-if="memberToEdit"
        :initial-data="{ ...memberToEdit, role: memberToEdit.role as 'member' | 'admin' | 'treasurer' }"
        @submit="handleEdit"
        @cancel="showEditModal = false"
      />
    </Modal>

    <!-- Delete Confirmation Modal -->
    <Modal :show="showDeleteModal" title="Confirmar Eliminación" max-width="max-w-md" @close="cancelDelete">
      <div class="space-y-3 py-1">
        <p>¿Está seguro de que desea eliminar al miembro <strong>{{ memberToDelete?.name }}</strong>?</p>
        <p class="text-sm text-on-surface-variant">Esta acción no se puede deshacer.</p>
      </div>
      <template #footer>
        <div class="flex flex-col-reverse sm:flex-row justify-end gap-2 w-full">
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            autofocus
            :disabled="isDeleting"
            @click="cancelDelete"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-error min-h-11"
            :disabled="isDeleting"
            data-test="confirm-delete-member"
            @click="handleDelete"
          >
            <span v-if="isDeleting" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            {{ isDeleting ? 'Eliminando...' : 'Eliminar' }}
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<script setup lang="ts">
// 1. Vue
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

// 2. Third-party libraries
import { Search, Eye, EditPencil, Trash, MoreVert, NavArrowRight } from 'iconoir-vue/regular'

// 3. Stores/Composables
import { useMembersStore } from '../stores/members'
import { useSearchableList } from '@/shared/composables/useSearchableList'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'

// 4. Components
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import MemberForm from '../components/MemberForm.vue'

// 5. Types
import type { Member } from '@/api/members.api'

// 6. Utils/Formatters
import { formatDate } from '@/shared/utils/formatters'

const router = useRouter()
const store = useMembersStore()
const { isMobile, isTablet } = useDeviceCapabilities()

// State
const showCreateModal = ref(false)
const showEditModal = ref(false)
const memberToEdit = ref<Member | null>(null)
const showDeleteModal = ref(false)
const memberToDelete = ref<Member | null>(null)
const isDeleting = ref(false)
const openActionMenuId = ref<string | null>(null)

// Contextual search
const membersRef = computed(() => store.members)
const { searchQuery, filteredItems } = useSearchableList<Member>(membersRef, [
  'name',
  'email',
  'identification_number'
])

const columns = computed<Column[]>(() => {
  if (isTablet.value) {
    return [
      { key: 'name', label: 'Nombre' },
      { key: 'identification_number', label: 'Identificación' },
      { key: 'status', label: 'Estado' },
      { key: 'registration_date', label: 'Fecha de Registro' }
    ]
  }
  return [
    { key: 'name', label: 'Nombre' },
    { key: 'email', label: 'Email' },
    { key: 'identification_number', label: 'Identificación' },
    { key: 'status', label: 'Estado' },
    { key: 'registration_date', label: 'Fecha de Registro' }
  ]
})

function closeActionMenu() {
  openActionMenuId.value = null
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && openActionMenuId.value !== null) {
    closeActionMenu()
  }
}

// Lifecycle
onMounted(() => {
  store.fetchMembers()
  if (typeof document !== 'undefined') {
    document.addEventListener('click', closeActionMenu)
    document.addEventListener('keydown', handleDocumentKeydown)
  }
})

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', closeActionMenu)
    document.removeEventListener('keydown', handleDocumentKeydown)
  }
})

// Methods
function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function getStatusBadgeClass(status: string): string {
  return status === 'active' ? 'badge-success' : 'badge-ghost'
}

function formatStatus(status: string): string {
  const map: Record<string, string> = {
    active: 'Activo',
    inactive: 'Inactivo'
  }
  return map[status] || status
}

function viewMember(id: string) {
  closeActionMenu()
  router.push(`/members/${id}`)
}

function openCreateModal() {
  if (isMobile.value) return
  closeActionMenu()
  showCreateModal.value = true
}

function toggleActionMenu(memberId: string) {
  openActionMenuId.value = openActionMenuId.value === memberId ? null : memberId
}

function handleMenuEdit(member: Member) {
  closeActionMenu()
  editMember(member)
}

function handleMenuDelete(member: Member) {
  closeActionMenu()
  confirmDelete(member)
}

function editMember(member: Member) {
  if (isMobile.value) return
  memberToEdit.value = member
  showEditModal.value = true
}

async function handleEdit(data: Parameters<typeof store.updateMember>[1]) {
  if (!memberToEdit.value) return

  try {
    await store.updateMember(memberToEdit.value.id, data)
    showEditModal.value = false
    memberToEdit.value = null
  } catch (e) {
    // Error manejado por store/componente
  }
}

function confirmDelete(member: Member) {
  if (isMobile.value) return
  memberToDelete.value = member
  showDeleteModal.value = true
}

function cancelDelete() {
  showDeleteModal.value = false
  memberToDelete.value = null
}

async function handleDelete() {
  if (!memberToDelete.value) return

  isDeleting.value = true
  try {
    await store.deleteMember(memberToDelete.value.id)
    showDeleteModal.value = false
    memberToDelete.value = null
  } catch (e) {
    // El store maneja el error globalmente
  } finally {
    isDeleting.value = false
  }
}

async function handleCreate(data: Parameters<typeof store.createMember>[0]) {
  try {
    await store.createMember(data)
    showCreateModal.value = false
  } catch (e) {
    // Error manejado por store/componente
  }
}
</script>
