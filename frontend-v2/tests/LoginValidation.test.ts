/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import LoginView from '../src/features/auth/views/LoginView.vue';
import App from '../src/App.vue';
import apiClient from '../src/api/client';
import { useMeetingsStore } from '../src/features/meetings/stores/meetings';
import { useSystemReadinessStore } from '../src/shared/stores/systemReadiness';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockIsReady = vi.fn().mockResolvedValue(undefined);
const mockLogin = vi.fn();
const mockLogout = vi.fn();
const mockInit = vi.fn().mockResolvedValue(undefined);
let mockQuery: Record<string, string> = {};
let mockIsAuthenticated = false;
let mockRouteName = 'login';

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>();
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, replace: mockReplace, isReady: mockIsReady }),
    useRoute: () => ({ query: mockQuery, name: mockRouteName }),
  };
});

vi.mock('../src/features/auth/stores/authStore', () => ({
  useAuthStore: () => ({
    login: mockLogin,
    logout: mockLogout,
    init: mockInit,
    user: null,
    get isAuthenticated() {
      return mockIsAuthenticated;
    },
  }),
}));

vi.mock('../src/shared/firebase/config', () => ({
  auth: {},
}));

vi.mock('../src/api/client', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('LoginView.vue with Email & Password Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQuery = {};
    mockIsAuthenticated = false;
    mockRouteName = 'login';
  });

  it('renders email and password inputs and submit button', () => {
    const wrapper = mount(LoginView);

    expect(wrapper.find('#email').exists()).toBe(true);
    expect(wrapper.find('#password').exists()).toBe(true);
    expect(wrapper.find('button[type="submit"]').text()).toContain('Iniciar Sesión');
  });

  it('shows validation error when email or password is empty', async () => {
    const wrapper = mount(LoginView);

    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain('Por favor ingresa tu correo y contraseña.');
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('logs in successfully and redirects to /dashboard by default', async () => {
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    vi.mocked(apiClient.get).mockResolvedValue({ data: {} });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(mockLogin).toHaveBeenCalledWith('admin@fondo.com', 'Password123!');
    expect(apiClient.get).toHaveBeenCalledWith('/v2/dashboard');
    expect(mockPush).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects to the query redirect path if provided after successful login', async () => {
    mockQuery = { redirect: '/members' };
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    vi.mocked(apiClient.get).mockResolvedValue({ data: {} });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(mockPush).toHaveBeenCalledWith('/members');
  });

  it('displays error when credentials are invalid', async () => {
    mockLogin.mockRejectedValue({ code: 'auth/invalid-credential' });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('wrongpassword');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain('Correo electrónico o contraseña incorrectos.');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('displays error and logs out if backend returns 401 unauthorized (user not registered or inactive)', async () => {
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    vi.mocked(apiClient.get).mockRejectedValue({ response: { status: 401 } });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('inactivo@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(mockLogout).toHaveBeenCalled();
    expect(wrapper.text()).toContain(
      'Este correo no está registrado como socio activo en el fondo. Contacta al administrador.',
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('displays error when email format is invalid', async () => {
    mockLogin.mockRejectedValue({ code: 'auth/invalid-email' });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('invalido@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain('Formato de correo electrónico no válido.');
  });

  it('displays error when rate limited by Firebase', async () => {
    mockLogin.mockRejectedValue({ code: 'auth/too-many-requests' });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain(
      'Demasiados intentos fallidos. Por favor, espere un momento antes de intentar de nuevo.',
    );
  });

  it('displays error when user account is disabled', async () => {
    mockLogin.mockRejectedValue({ code: 'auth/user-disabled' });

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('disabled@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain('Esta cuenta ha sido inhabilitada. Contacte al administrador.');
  });

  it('handles unexpected errors with fallback message and logs out if session was already authenticated', async () => {
    mockIsAuthenticated = true;
    mockLogin.mockRejectedValue(null);

    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(wrapper.text()).toContain('Ocurrió un error al iniciar sesión. Intente de nuevo.');
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('uses min-h-dvh scrollable container, >=48px controls, and autofill attributes', () => {
    const wrapper = mount(LoginView);

    const container = wrapper.find('main');
    expect(container.classes()).toContain('min-h-dvh');

    const emailInput = wrapper.find('#email');
    expect(emailInput.classes()).toContain('min-h-12');
    expect(emailInput.attributes('name')).toBe('email');
    expect(emailInput.attributes('autocomplete')).toBe('username');
    expect(emailInput.attributes('spellcheck')).toBe('false');
    expect(emailInput.attributes('enterkeyhint')).toBe('next');

    const passwordInput = wrapper.find('#password');
    expect(passwordInput.classes()).toContain('min-h-12');
    expect(passwordInput.attributes('name')).toBe('password');
    expect(passwordInput.attributes('autocomplete')).toBe('current-password');
    expect(passwordInput.attributes('enterkeyhint')).toBe('done');

    const submitBtn = wrapper.find('button[type="submit"]');
    expect(submitBtn.classes()).toContain('min-h-12');
  });

  it('toggles password visibility with an accessible 44x44px button', async () => {
    const wrapper = mount(LoginView);

    const passwordInput = wrapper.find('#password');
    const toggleBtn = wrapper.find('button[aria-label="Mostrar contraseña"]');
    expect(toggleBtn.exists()).toBe(true);
    expect(toggleBtn.classes()).toContain('min-h-11');
    expect(toggleBtn.classes()).toContain('min-w-11');
    expect(toggleBtn.attributes('aria-pressed')).toBe('false');
    expect(passwordInput.attributes('type')).toBe('password');

    await toggleBtn.trigger('click');
    expect(passwordInput.attributes('type')).toBe('text');
    expect(wrapper.find('button[aria-label="Ocultar contraseña"]').attributes('aria-pressed')).toBe('true');
  });

  it('shows mobile consultation scope notice only on mobile viewports (<768px)', () => {
    const originalMatchMedia = window.matchMedia;

    try {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: (query: string) =>
          ({
            media: query,
            matches: query === '(max-width: 767px)',
            onchange: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            addListener: () => {},
            removeListener: () => {},
            dispatchEvent: () => true,
          }) as unknown as MediaQueryList,
      });

      const mobileWrapper = mount(LoginView);
      const notice = mobileWrapper.find('[data-test="mobile-scope-notice"]');
      expect(notice.exists()).toBe(true);
      expect(notice.attributes('role')).toBe('note');
      expect(notice.text()).toContain('modo consulta');

      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: (query: string) =>
          ({
            media: query,
            matches: query === '(min-width: 1024px)',
            onchange: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            addListener: () => {},
            removeListener: () => {},
            dispatchEvent: () => true,
          }) as unknown as MediaQueryList,
      });

      const desktopWrapper = mount(LoginView);
      expect(desktopWrapper.find('[data-test="mobile-scope-notice"]').exists()).toBe(false);
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('App.vue wraps /login route in a scrollable min-h-dvh container', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const readinessStore = useSystemReadinessStore();
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(true);
    const meetingsStore = useMeetingsStore();
    vi.spyOn(meetingsStore, 'fetchActiveMeeting').mockResolvedValue(null);

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/login', name: 'login', component: { template: '<div>Login</div>' } }],
    });
    await router.push('/login');
    await router.isReady();

    mockRouteName = 'login';
    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    });
    await flushPromises();

    const loginWrapper = wrapper.find('.min-h-dvh');
    expect(loginWrapper.exists()).toBe(true);
    expect(loginWrapper.classes()).toContain('w-full');
    expect(loginWrapper.classes()).toContain('overflow-y-auto');
    wrapper.unmount();
  });
});
