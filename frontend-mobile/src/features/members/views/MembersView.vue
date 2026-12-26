<!-- Copyright 2026 Collaborative Saving Project. All rights reserved. -->
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import {
  Search,
  RefreshDouble,
  WarningCircle,
  ShieldCheck,
  Xmark,
} from 'iconoir-vue/regular';
import Card from '@/shared/components/ui/Card.vue';
import AmountDisplay from '@/shared/components/ui/AmountDisplay.vue';
import Badge from '@/shared/components/ui/Badge.vue';
import BottomSheet from '@/shared/components/overlays/BottomSheet.vue';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useFundStore } from '@/features/fund/stores/fundStore';
import { usePrivacyMode } from '@/shared/composables/usePrivacyMode';
import {
  filterDirectoryMembers,
  formatDirectoryMemberAriaLabel,
  type DirectoryFilter,
  type DirectoryMember,
} from '../utils/memberDirectory';

const authStore = useAuthStore();
const fundStore = useFundStore();
const { isHidden } = usePrivacyMode();

const searchQuery = ref('');
const activeFilter = ref<DirectoryFilter>('all');

const isDetailSheetOpen = ref(false);
const selectedMember = ref<DirectoryMember | null>(null);

const currentMemberId = computed(() => authStore.memberProfile?.id || null);

const filteredMembers = computed(() => {
  return filterDirectoryMembers(
    fundStore.directoryMembers,
    searchQuery.value,
    activeFilter.value
  );
});

const hasActiveFilters = computed(
  () => searchQuery.value.trim().length > 0 || activeFilter.value !== 'all'
);

const resultsAnnouncement = computed(() => {
  if (fundStore.loadingMembers && fundStore.directoryMembers.length === 0) {
    return '';
  }
  const count = filteredMembers.value.length;
  return `${count} ${count === 1 ? 'socio encontrado' : 'socios encontrados'}`;
});

const selectedMemberContactItems = computed(() => {
  const m = selectedMember.value;
  if (!m) return [];
  const items: Array<{ label: string; value: string }> = [];
  if (m.email) items.push({ label: 'Correo electrónico', value: m.email });
  if (m.phone) items.push({ label: 'Teléfono', value: m.phone });
  if (m.identification_number) {
    items.push({ label: 'Documento', value: m.identification_number });
  }
  if (m.address) items.push({ label: 'Dirección', value: m.address });
  return items;
});

function openMemberDetail(member: DirectoryMember) {
  selectedMember.value = member;
  isDetailSheetOpen.value = true;
}

function clearSearch() {
  searchQuery.value = '';
}

function resetFilters() {
  searchQuery.value = '';
  activeFilter.value = 'all';
}

function getMemberAriaLabel(member: DirectoryMember): string {
  return formatDirectoryMemberAriaLabel(member, {
    isCurrentUser: member.id === currentMemberId.value,
    isAmountHidden: isHidden.value,
  });
}

function getMemberLoanBadge(member: DirectoryMember): {
  label: string;
  variant: 'success' | 'warning' | 'danger';
} {
  if (member.hasLoan && member.loanStatus === 'En mora') {
    return { label: 'En mora', variant: 'danger' };
  }
  if (member.hasLoan) {
    return { label: 'Crédito activo', variant: 'warning' };
  }
  return { label: 'Al día', variant: 'success' };
}

async function loadDirectory(force = false) {
  await fundStore.fetchDirectoryData(currentMemberId.value || undefined, force);
}

onMounted(() => {
  loadDirectory();
});

watch(currentMemberId, (newId, oldId) => {
  if (newId && newId !== oldId) {
    loadDirectory();
  }
});
</script>

<template>
  <div class="space-y-4">
    <!-- Title & Refresh Toolbar -->
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <h1 class="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
          Directorio de Socios
        </h1>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Comunidad activa del fondo
        </p>
      </div>
      <button
        type="button"
        class="min-h-11 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer px-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="fundStore.loadingMembers"
        aria-label="Actualizar directorio de socios"
        @click="loadDirectory(true)"
      >
        <RefreshDouble
          class="w-3.5 h-3.5 motion-reduce:animate-none"
          :class="{ 'animate-spin': fundStore.loadingMembers }"
          aria-hidden="true"
        />
        <span>Actualizar</span>
      </button>
    </div>

    <!-- Search Bar -->
    <div class="relative">
      <label for="member-directory-search" class="sr-only">
        Buscar socio por nombre o rol
      </label>
      <input
        id="member-directory-search"
        v-model="searchQuery"
        type="search"
        enterkeyhint="search"
        placeholder="Buscar socio por nombre o rol..."
        class="w-full min-h-11 py-2.5 pl-10 rounded-xl bg-white dark:bg-[#091129] border border-slate-200 dark:border-[#17254e] text-sm text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-500/30 transition-all shadow-sm [&::-webkit-search-cancel-button]:hidden"
        :class="searchQuery ? 'pr-12' : 'pr-4'"
      />
      <Search
        class="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <button
        v-if="searchQuery"
        type="button"
        aria-label="Limpiar búsqueda"
        class="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer"
        @click="clearSearch"
      >
        <Xmark class="w-4 h-4" aria-hidden="true" />
      </button>
    </div>

    <!-- Filter Chips -->
    <div
      role="group"
      aria-label="Filtrar socios"
      class="flex gap-2 overflow-x-auto no-scrollbar pb-1"
    >
      <button
        type="button"
        :aria-pressed="activeFilter === 'all'"
        class="min-h-11 px-4 rounded-full text-xs whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
        :class="activeFilter === 'all' ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold shadow-sm' : 'bg-white dark:bg-[#0e1838] border border-slate-200 dark:border-[#1a2750] text-slate-700 dark:text-slate-300 font-semibold hover:text-slate-900 dark:hover:text-white'"
        @click="activeFilter = 'all'"
      >
        Todos ({{ fundStore.directoryMembers.length }})
      </button>
      <button
        type="button"
        :aria-pressed="activeFilter === 'savings'"
        class="min-h-11 px-4 rounded-full text-xs whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
        :class="activeFilter === 'savings' ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold shadow-sm' : 'bg-white dark:bg-[#0e1838] border border-slate-200 dark:border-[#1a2750] text-slate-700 dark:text-slate-300 font-semibold hover:text-slate-900 dark:hover:text-white'"
        @click="activeFilter = 'savings'"
      >
        Con Ahorro ({{ fundStore.membersWithSavingsCount }})
      </button>
      <button
        type="button"
        :aria-pressed="activeFilter === 'loans'"
        class="min-h-11 px-4 rounded-full text-xs whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
        :class="activeFilter === 'loans' ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold shadow-sm' : 'bg-white dark:bg-[#0e1838] border border-slate-200 dark:border-[#1a2750] text-slate-700 dark:text-slate-300 font-semibold hover:text-slate-900 dark:hover:text-white'"
        @click="activeFilter = 'loans'"
      >
        Con Préstamo ({{ fundStore.membersWithLoansCount }})
      </button>
    </div>

    <p v-if="resultsAnnouncement" class="sr-only" aria-live="polite">
      {{ resultsAnnouncement }}
    </p>

    <!-- Error Banner -->
    <div
      v-if="fundStore.errorMembers && fundStore.directoryMembers.length === 0"
      role="alert"
      class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-3"
    >
      <WarningCircle class="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h2 class="text-xs font-bold text-rose-800 dark:text-rose-200">
          No pudimos cargar el directorio de socios
        </h2>
        <p class="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
          {{ fundStore.errorMembers }}
        </p>
        <button
          type="button"
          class="mt-2 min-h-11 inline-flex items-center px-3 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-xs font-bold text-rose-800 dark:text-rose-200 hover:bg-rose-200 dark:hover:bg-rose-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer transition-colors"
          @click="loadDirectory(true)"
        >
          Reintentar ahora
        </button>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div
      v-else-if="fundStore.loadingMembers && fundStore.directoryMembers.length === 0"
      role="status"
      aria-label="Cargando directorio de socios"
      class="space-y-2.5 animate-pulse motion-reduce:animate-none"
    >
      <span class="sr-only">Cargando directorio de socios...</span>
      <div
        v-for="n in 5"
        :key="n"
        class="p-4 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 h-16"
      />
    </div>

    <!-- Members List -->
    <Card v-else class="space-y-2.5">
      <div
        v-if="filteredMembers.length === 0"
        class="p-6 text-center space-y-3"
      >
        <template v-if="hasActiveFilters">
          <div class="space-y-1">
            <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
              No se encontraron socios con los filtros actuales.
            </p>
            <p class="text-[11px] text-slate-600 dark:text-slate-400">
              Prueba con otro nombre o limpia los filtros aplicados.
            </p>
          </div>
          <button
            type="button"
            class="min-h-11 inline-flex items-center justify-center px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-95 transition-all cursor-pointer"
            @click="resetFilters"
          >
            Limpiar filtros
          </button>
        </template>
        <p v-else class="text-xs text-slate-600 dark:text-slate-400">
          Aún no hay socios activos registrados en el fondo.
        </p>
      </div>

      <button
        v-for="member in filteredMembers"
        :key="member.id"
        type="button"
        :aria-label="getMemberAriaLabel(member)"
        class="w-full text-left flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] hover:border-slate-300 dark:hover:border-[#22356a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.99] transition-all cursor-pointer gap-3"
        @click="openMemberDetail(member)"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            class="w-10 h-10 rounded-full bg-slate-200 dark:bg-[#15234c] border border-slate-300 dark:border-[#22356a] flex items-center justify-center font-bold text-sm text-slate-700 dark:text-slate-200 shrink-0"
          >
            {{ (member.name || 'S')[0]?.toUpperCase() }}
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {{ member.name }}
              </span>
              <span
                v-if="member.id === currentMemberId"
                class="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0"
              >
                (Tú)
              </span>
            </div>
            <span class="text-[11px] text-slate-600 dark:text-slate-400 font-mono block truncate">
              {{ member.roleLabel }} • {{ member.sharesCount }} {{ member.sharesCount === 1 ? 'acción' : 'acciones' }}
            </span>
          </div>
        </div>

        <div class="flex flex-col items-end shrink-0 gap-1">
          <AmountDisplay :amount="member.capitalAmount" size="sm" variant="default" />
          <Badge
            :variant="getMemberLoanBadge(member).variant"
            class="!text-[10px] !py-0.5 !px-2"
          >
            {{ getMemberLoanBadge(member).label }}
          </Badge>
        </div>
      </button>
    </Card>

    <!-- Member Detail Sheet -->
    <BottomSheet v-model="isDetailSheetOpen" title="Ficha del Socio">
      <div v-if="selectedMember" class="space-y-4">
        <div class="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#091129] border border-slate-200 dark:border-[#17254e]">
          <div
            aria-hidden="true"
            class="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold text-lg flex items-center justify-center shrink-0"
          >
            {{ (selectedMember.name || 'S')[0]?.toUpperCase() }}
          </div>
          <div class="min-w-0">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white truncate">
              {{ selectedMember.name }}
              <span
                v-if="selectedMember.id === currentMemberId"
                class="text-xs text-emerald-700 dark:text-emerald-400 font-bold"
              >
                (Tú)
              </span>
            </h4>
            <span class="text-xs text-slate-600 dark:text-slate-400">
              {{ selectedMember.roleLabel }} — Estado activo
            </span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200 dark:border-[#17254e]">
            <span class="text-[11px] text-slate-600 dark:text-slate-400 block mb-0.5">
              Ahorro en Acciones
            </span>
            <AmountDisplay :amount="selectedMember.capitalAmount" size="md" variant="default" />
            <span class="text-[10px] text-slate-600 dark:text-slate-400 block mt-0.5 font-mono">
              {{ selectedMember.sharesCount }} {{ selectedMember.sharesCount === 1 ? 'acción' : 'acciones' }}
            </span>
          </div>

          <div class="p-3 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200 dark:border-[#17254e]">
            <span class="text-[11px] text-slate-600 dark:text-slate-400 block mb-0.5">
              Cartera Vigente
            </span>
            <AmountDisplay :amount="selectedMember.debtAmount" size="md" variant="default" />
            <span class="text-[10px] text-slate-600 dark:text-slate-400 block mt-0.5 truncate">
              {{ selectedMember.hasLoan ? (selectedMember.loanType || 'En amortización') : 'Sin créditos' }}
            </span>
          </div>
        </div>

        <!-- Masked Contact Information -->
        <div
          v-if="selectedMemberContactItems.length > 0"
          class="space-y-2"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-400">
              Información de Contacto
            </span>
            <span
              v-if="selectedMember.id !== currentMemberId"
              class="inline-flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-medium"
            >
              <ShieldCheck class="w-3.5 h-3.5" aria-hidden="true" />
              Datos protegidos
            </span>
          </div>

          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200 dark:border-[#17254e] space-y-2 text-xs">
            <div
              v-for="item in selectedMemberContactItems"
              :key="item.label"
              class="flex items-start justify-between gap-3"
            >
              <span class="text-slate-600 dark:text-slate-400 shrink-0">
                {{ item.label }}
              </span>
              <span class="font-mono text-slate-900 dark:text-slate-100 min-w-0 break-words [overflow-wrap:anywhere] text-right">
                {{ item.value }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  </div>
</template>
