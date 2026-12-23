<template>
  <form @submit.prevent="handleSubmit" class="flex flex-col gap-4">
    <div class="form-control">
      <label class="label" :for="`${formId}-name`">
        <span class="label-text font-medium">Nombre *</span>
      </label>
      <input
        :id="`${formId}-name`"
        v-model="formData.name"
        type="text"
        autocomplete="name"
        required
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="form-control">
      <label class="label" :for="`${formId}-email`">
        <span class="label-text font-medium">Email *</span>
      </label>
      <input
        :id="`${formId}-email`"
        v-model="formData.email"
        type="email"
        inputmode="email"
        autocomplete="email"
        required
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="form-control">
      <label class="label" :for="`${formId}-identification`">
        <span class="label-text font-medium">Identificación</span>
      </label>
      <input
        :id="`${formId}-identification`"
        v-model="formData.identification_number"
        type="text"
        inputmode="numeric"
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="form-control">
      <label class="label" :for="`${formId}-phone`">
        <span class="label-text font-medium">Teléfono</span>
      </label>
      <input
        :id="`${formId}-phone`"
        v-model="formData.phone"
        type="tel"
        inputmode="tel"
        autocomplete="tel"
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="form-control">
      <label class="label" :for="`${formId}-address`">
        <span class="label-text font-medium">Dirección</span>
      </label>
      <input
        :id="`${formId}-address`"
        v-model="formData.address"
        type="text"
        autocomplete="street-address"
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="form-control">
      <label class="label" :for="`${formId}-beneficiary`">
        <span class="label-text font-medium">Beneficiario</span>
      </label>
      <input
        :id="`${formId}-beneficiary`"
        v-model="formData.beneficiary"
        type="text"
        class="input input-bordered w-full min-h-11"
      />
    </div>
    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-4">
      <button type="button" @click="$emit('cancel')" class="btn btn-ghost min-h-11">
        Cancelar
      </button>
      <button type="submit" class="btn btn-success min-h-11">
        Guardar
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import type { CreateMemberRequest } from '@/api/members.api'

const props = defineProps<{
  initialData?: Partial<CreateMemberRequest>
}>()

const emit = defineEmits<{
  submit: [data: CreateMemberRequest]
  cancel: []
}>()

const formId = useId()

const formData = ref<CreateMemberRequest>({
  name: props.initialData?.name || '',
  email: props.initialData?.email || '',
  identification_number: props.initialData?.identification_number || '',
  phone: props.initialData?.phone || '',
  address: props.initialData?.address || '',
  beneficiary: props.initialData?.beneficiary || '',
  role: props.initialData?.role || 'member'
})

function handleSubmit() {
  emit('submit', formData.value)
}
</script>


