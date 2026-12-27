<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { isSignInWithEmailLink } from 'firebase/auth';
import AppLayout from '@/layouts/AppLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import SystemStartupScreen from '@/shared/components/SystemStartupScreen.vue';
import ServerLoadingOverlay from '@/shared/components/ServerLoadingOverlay.vue';
import { useSystemReadinessStore } from '@/shared/stores/systemReadiness';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { auth } from '@/shared/firebase/config';

const route = useRoute();
const router = useRouter();
const systemReadiness = useSystemReadinessStore();
const authStore = useAuthStore();

const appBootstrapped = ref(false);

const currentLayout = computed(() => {
  if (route.meta.layout === 'auth' || route.meta.layout === AuthLayout) {
    return AuthLayout;
  }
  return (route.meta.layout as any) || AppLayout;
});

async function bootstrapApp(): Promise<void> {
  const ready = await systemReadiness.checkServices();
  if (!ready) {
    return;
  }

  await authStore.init();
  await router.isReady();

  const isMagicLink =
    !!(route.query.apiKey && route.query.oobCode) ||
    (typeof window !== 'undefined' &&
      isSignInWithEmailLink(auth, window.location.href));

  if (route.name === 'login' && authStore.isAuthenticated && !isMagicLink) {
    await router.replace({ name: 'home' });
  } else if (
    route.matched.some((record) => record.meta.requiresAuth) &&
    !authStore.isAuthenticated
  ) {
    if (isMagicLink) {
      await router.replace({ name: 'login', query: route.query });
    } else {
      await router.replace({ name: 'login' });
    }
  }

  appBootstrapped.value = true;
}

onMounted(() => {
  void bootstrapApp();
});
</script>

<template>
  <SystemStartupScreen v-if="!appBootstrapped" @retry="bootstrapApp" />
  <component :is="currentLayout" v-else>
    <router-view />
  </component>
  <ServerLoadingOverlay />
</template>
