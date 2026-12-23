/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import LoginView from '../src/features/auth/views/LoginView.vue';
import apiClient from '../src/api/client';

const mockPush = vi.fn();
const mockLogin = vi.fn();
const mockLogout = vi.fn();
let mockQuery: Record<string, string> = {};

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useRoute: () => ({ query: mockQuery }),
}));

vi.mock('../src/features/auth/stores/authStore', () => ({
  useAuthStore: () => ({
    login: mockLogin,
    logout: mockLogout,
    user: null,
    isAuthenticated: false,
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
  });

  it('renders email and password inputs and submit button', () => {
    const wrapper = mount(LoginView);

    expect(wrapper.find('#email').exists()).toBe(true);
    expect(wrapper.find('#password').exists()).toBe(true);
    expect(wrapper.find('button[type="submit"]').text()).toContain('Iniciar Sesión');
  });

  it('logs in successfully and redirects to /dashboard by default', async () => {
    // ARRANGE
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    vi.mocked(apiClient.get).mockResolvedValue({ data: {} });

    // ACT
    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // ASSERT
    expect(mockLogin).toHaveBeenCalledWith('admin@fondo.com', 'Password123!');
    expect(apiClient.get).toHaveBeenCalledWith('/v2/dashboard');
    expect(mockPush).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects to the query redirect path if provided after successful login', async () => {
    // ARRANGE
    mockQuery = { redirect: '/members' };
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    vi.mocked(apiClient.get).mockResolvedValue({ data: {} });

    // ACT
    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // ASSERT
    expect(mockPush).toHaveBeenCalledWith('/members');
  });

  it('displays error when credentials are invalid', async () => {
    // ARRANGE
    const invalidCredError = { code: 'auth/invalid-credential' };
    mockLogin.mockRejectedValue(invalidCredError);

    // ACT
    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('wrongpassword');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // ASSERT
    expect(wrapper.text()).toContain('Correo electrónico o contraseña incorrectos.');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('displays error and logs out if backend returns 401 unauthorized (user not registered or inactive)', async () => {
    // ARRANGE
    mockLogin.mockResolvedValue({ uid: 'user-123' });
    const error401 = { response: { status: 401 } };
    vi.mocked(apiClient.get).mockRejectedValue(error401);

    // ACT
    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('inactivo@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // ASSERT
    expect(mockLogout).toHaveBeenCalled();
    expect(wrapper.text()).toContain(
      'Este correo no está registrado como socio activo en el fondo. Contacta al administrador.',
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('displays error when rate limited by Firebase', async () => {
    // ARRANGE
    const rateLimitError = { code: 'auth/too-many-requests' };
    mockLogin.mockRejectedValue(rateLimitError);

    // ACT
    const wrapper = mount(LoginView);
    await wrapper.find('#email').setValue('admin@fondo.com');
    await wrapper.find('#password').setValue('Password123!');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    // ASSERT
    expect(wrapper.text()).toContain(
      'Demasiados intentos fallidos. Por favor, espere un momento antes de intentar de nuevo.',
    );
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
      // Mobile (<768px)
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

      // Desktop (>=1024px)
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
});

