<template>
  <div class="w-full max-w-full min-w-0">
    <!-- Custom Mobile Cards Slot (when consumer provides #mobile-card on mobile viewports) -->
    <div
      v-if="useCustomMobileCards"
      class="space-y-3"
      role="list"
      :aria-label="tableLabel"
    >
      <div
        v-for="(item, index) in data"
        :key="getRowKey(item, index)"
        role="listitem"
      >
        <slot name="mobile-card" :item="item" :index="index" />
      </div>

      <div
        v-if="data.length === 0"
        class="rounded-box border border-outline-variant/60 bg-base-100 text-center text-on-surface-variant py-8 px-4 text-sm"
      >
        {{ emptyMessage }}
      </div>
    </div>

    <!-- Responsive Table (desktop/tablet table + automatic @container stacked cards when narrow) -->
    <div
      v-else
      class="data-table-wrapper w-full max-w-full min-w-0 overflow-x-auto"
      :class="{ 'data-table-responsive': responsiveMode !== 'scroll' }"
      tabindex="0"
      role="region"
      :aria-label="tableLabel"
    >
      <table class="table table-zebra w-full">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key" scope="col">
              {{ column.label }}
            </th>
            <th v-if="actions" scope="col" class="text-center">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in data" :key="getRowKey(item, index)">
            <td
              v-for="column in columns"
              :key="column.key"
              :data-label="column.label"
            >
              <div class="data-table-cell-value min-w-0">
                <slot :name="`cell-${column.key}`" :item="item" :value="getValue(item, column.key)">
                  {{ formatValue(getValue(item, column.key), column.format) }}
                </slot>
              </div>
            </td>
            <td
              v-if="actions"
              data-label="Acciones"
              class="data-table-actions-cell text-center"
            >
              <div class="data-table-cell-value">
                <slot name="actions" :item="item" :index="index"></slot>
              </div>
            </td>
          </tr>
          <tr v-if="data.length === 0" class="data-table-empty-row">
            <td
              :colspan="columns.length + (actions ? 1 : 0)"
              class="text-center text-on-surface-variant py-8"
            >
              {{ emptyMessage }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, useSlots } from 'vue'
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/shared/utils/formatters'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'

export interface Column {
  key: string
  label: string
  format?: 'currency' | 'date' | 'datetime' | 'number' | 'percentage'
}

const props = withDefaults(
  defineProps<{
    data: T[]
    columns: Column[]
    actions?: boolean
    emptyMessage?: string
    rowKey?: string | ((item: T) => string)
    tableLabel?: string
    responsiveMode?: 'auto' | 'cards' | 'scroll'
  }>(),
  {
    actions: false,
    emptyMessage: 'No hay registros disponibles',
    tableLabel: 'Tabla de datos',
    responsiveMode: 'auto',
  }
)

const slots = useSlots()
const { isMobile } = useDeviceCapabilities()

const useCustomMobileCards = computed(
  () => Boolean(slots['mobile-card']) && isMobile.value && props.responsiveMode !== 'scroll'
)

function getRowKey(item: T, index: number): string {
  if (props.rowKey) {
    if (typeof props.rowKey === 'function') {
      return props.rowKey(item)
    }
    const record = item as Record<string, unknown>
    return String(record[props.rowKey] ?? index)
  }
  return String(index)
}

function getValue(item: T, key: string): unknown {
  return (item as Record<string, unknown>)[key]
}

function formatValue(value: unknown, format?: string): string {
  if (value === null || value === undefined) return '-'

  switch (format) {
    case 'currency':
      return formatCurrency(Number(value))
    case 'date':
      return formatDate(String(value))
    case 'datetime':
      return formatDateTime(String(value))
    case 'number':
      return formatNumber(Number(value))
    case 'percentage':
      return `${formatNumber(Number(value) * 100)}%`
    default:
      return String(value)
  }
}
</script>

<style scoped>
.data-table-wrapper {
  container-type: inline-size;
  container-name: data-table;
}

.data-table-wrapper thead {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
}

@container data-table (inline-size < 40rem) {
  .data-table-responsive .table,
  .data-table-responsive tbody,
  .data-table-responsive tr,
  .data-table-responsive td {
    display: block;
    width: 100%;
  }

  .data-table-responsive thead {
    display: none;
  }

  .data-table-responsive tbody tr:not(.data-table-empty-row) {
    margin-block-end: 0.75rem;
    padding: 0.75rem;
    border: 1px solid var(--color-outline-variant, #c6c6cd);
    border-radius: var(--radius-box, 0.5rem);
    background-color: var(--color-base-100, #ffffff);
  }

  .data-table-responsive tbody tr:not(.data-table-empty-row) td {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.375rem 0;
    border-bottom: 1px solid color-mix(in srgb, var(--color-outline-variant, #c6c6cd) 45%, transparent);
    text-align: right;
  }

  .data-table-responsive tbody tr:not(.data-table-empty-row) td:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .data-table-responsive tbody tr:not(.data-table-empty-row) td::before {
    content: attr(data-label);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-on-surface-variant, #45464d);
    text-align: left;
    flex-shrink: 0;
    max-width: 45%;
  }

  .data-table-responsive tbody tr:not(.data-table-empty-row) td.data-table-actions-cell {
    align-items: center;
    padding-top: 0.5rem;
  }

  .data-table-responsive .data-table-cell-value {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
}
</style>

