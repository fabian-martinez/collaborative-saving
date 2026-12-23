<script setup lang="ts">
/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Eye, EyeClosed, InfoCircle } from 'iconoir-vue/regular';
import { useAuthStore } from '../stores/authStore';
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities';
import ErrorMessage from '@/shared/components/ErrorMessage.vue';
import apiClient from '@/api/client';

interface LoginErrorShape {
  status?: number;
  code?: string;
  message?: string;
  response?: {
    status?: number;
  };
}

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const { isMobile } = useDeviceCapabilities();

const email = ref('');
const password = ref('');
const showPassword = ref(false);
const error = ref('');
const loading = ref(false);

async function handleLogin() {
  const targetEmail = email.value.trim();
  const targetPassword = password.value;

  if (!targetEmail || !targetPassword) {
    error.value = 'Por favor ingresa tu correo y contraseña.';
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    await authStore.login(targetEmail, targetPassword);

    // Validar si el usuario está registrado en la base de datos de socios
    await apiClient.get('/v2/dashboard');

    const redirect = (route.query.redirect as string) || '/dashboard';
    router.push(redirect);
  } catch (err: unknown) {
    const e = (err ?? {}) as LoginErrorShape;
    if (
      e.status === 401 ||
      (e.response && e.response.status === 401) ||
      e.message?.includes('401')
    ) {
      error.value =
        'Este correo no está registrado como socio activo en el fondo. Contacta al administrador.';
      await authStore.logout();
    } else if (
      e.code === 'auth/invalid-credential' ||
      e.code === 'auth/user-not-found' ||
      e.code === 'auth/wrong-password'
    ) {
      error.value = 'Correo electrónico o contraseña incorrectos.';
    } else if (e.code === 'auth/invalid-email') {
      error.value = 'Formato de correo electrónico no válido.';
    } else if (e.code === 'auth/too-many-requests') {
      error.value =
        'Demasiados intentos fallidos. Por favor, espere un momento antes de intentar de nuevo.';
    } else if (e.code === 'auth/user-disabled') {
      error.value = 'Esta cuenta ha sido inhabilitada. Contacte al administrador.';
    } else {
      error.value = e.message || 'Ocurrió un error al iniciar sesión. Intente de nuevo.';
      if (authStore.isAuthenticated) {
        await authStore.logout();
      }
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main
    class="min-h-dvh w-full flex flex-col items-center justify-center bg-base-200 px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
  >
    <div class="card w-full max-w-md bg-base-100 shadow-xl border border-outline-variant/40">
      <div class="card-body p-5 sm:p-8 gap-0">
        <h1 class="text-headline-md font-bold text-on-surface text-center mb-1">
          Iniciar Sesión
        </h1>
        <p class="text-sm text-on-surface-variant text-center mb-5">
          Ingresa tus credenciales para acceder a la administración del fondo.
        </p>

        <form @submit.prevent="handleLogin" class="space-y-4">
          <div class="form-control w-full">
            <label class="label pt-0 pb-1.5" for="email">
              <span class="label-text text-label-md font-medium text-on-surface">
                Correo Electrónico
              </span>
            </label>
            <input
              id="email"
              v-model="email"
              name="email"
              type="email"
              placeholder="correo@ejemplo.com"
              class="input input-bordered w-full min-h-12 text-base bg-base-100"
              required
              autocomplete="username"
              spellcheck="false"
              autocapitalize="none"
              enterkeyhint="next"
            />
          </div>

          <div class="form-control w-full">
            <label class="label pt-0 pb-1.5" for="password">
              <span class="label-text text-label-md font-medium text-on-surface">
                Contraseña
              </span>
            </label>
            <div class="relative w-full">
              <input
                id="password"
                v-model="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                class="input input-bordered w-full min-h-12 pr-12 text-base bg-base-100"
                required
                autocomplete="current-password"
                enterkeyhint="done"
              />
              <button
                type="button"
                class="btn btn-ghost btn-circle min-h-11 min-w-11 absolute right-1 top-1/2 -translate-y-1/2 text-on-surface-variant"
                :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                <EyeClosed v-if="showPassword" class="w-5 h-5" aria-hidden="true" />
                <Eye v-else class="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <ErrorMessage
            v-if="error"
            :error="error"
            title="Error al ingresar"
          />

          <div class="pt-2">
            <button
              type="submit"
              class="btn btn-primary w-full min-h-12 text-base"
              :disabled="loading"
            >
              <span v-if="loading" class="loading loading-spinner" aria-hidden="true"></span>
              <span v-if="loading">Iniciando sesión...</span>
              <span v-else>Iniciar Sesión</span>
            </button>
          </div>
        </form>

        <!-- Aviso informativo de alcance en dispositivo móvil (<768px) -->
        <div
          v-if="isMobile"
          role="note"
          data-test="mobile-scope-notice"
          class="mt-5 flex items-start gap-2.5 rounded-lg border border-outline-variant/60 bg-surface-container-low p-3 text-xs text-on-surface-variant"
        >
          <InfoCircle class="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <p class="leading-relaxed">
            En móvil el panel opera en <strong class="text-on-surface">modo consulta</strong>.
            Las operaciones administrativas críticas y de asamblea están habilitadas en iPad o computador.
          </p>
        </div>
      </div>
    </div>
  </main>
</template>
