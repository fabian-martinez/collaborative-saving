/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SystemStartupScreen from '../src/shared/components/SystemStartupScreen.vue'
import { useSystemReadinessStore } from '../src/shared/stores/systemReadiness'

describe('SystemStartupScreen.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('should render both service steps in checking and pending states with semantic progress spinner', () => {
    const store = useSystemReadinessStore()
    store.phase = 'checking'
    store.backend = { status: 'checking', latencyMs: null, errorMessage: null }
    store.database = { status: 'pending', latencyMs: null, errorMessage: null }
    store.elapsedSeconds = 1

    const wrapper = mount(SystemStartupScreen)

    expect(wrapper.find('h1').text()).toBe('Preparando la aplicación')
    expect(wrapper.text()).toContain('Servidor Backend (API)')
    expect(wrapper.text()).toContain('Base de Datos')
    expect(wrapper.text()).toContain('Conectando / despertando servidor...')
    expect(wrapper.text()).toContain('En espera del servidor...')
    expect(wrapper.find('progress[aria-label="Verificando Servidor Backend"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Tiempo transcurrido:')
  })

  it('should show elapsed seconds counter once >= 2 seconds', () => {
    const store = useSystemReadinessStore()
    store.phase = 'checking'
    store.backend = { status: 'checking', latencyMs: null, errorMessage: null }
    store.elapsedSeconds = 5

    const wrapper = mount(SystemStartupScreen)

    expect(wrapper.text()).toContain('Tiempo transcurrido: 5 s')
  })

  it('should render both green checks with formatted latency and ready banner during ready-hold', () => {
    const store = useSystemReadinessStore()
    store.phase = 'ready-hold'
    store.backend = { status: 'ready', latencyMs: 12400, errorMessage: null }
    store.database = { status: 'ready', latencyMs: 45, errorMessage: null }

    const wrapper = mount(SystemStartupScreen)

    expect(wrapper.text()).toContain('12.4 s')
    expect(wrapper.text()).toContain('45 ms')
    expect(wrapper.find('[role="status"]').text()).toContain(
      '¡Servicios listos! Abriendo inicio de sesión...'
    )
    expect(wrapper.find('progress').exists()).toBe(false)
  })

  it('should render alert and emit retry when a service fails', async () => {
    const store = useSystemReadinessStore()
    store.phase = 'error'
    store.backend = { status: 'ready', latencyMs: 100, errorMessage: null }
    store.database = {
      status: 'error',
      latencyMs: null,
      errorMessage: 'No se pudo conectar con la base de datos.'
    }

    const wrapper = mount(SystemStartupScreen)

    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('No se pudo conectar con la base de datos.')

    const retryButton = wrapper.find('button')
    expect(retryButton.exists()).toBe(true)
    expect(retryButton.text()).toContain('Reintentar conexión')

    await retryButton.trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('should render pending backend text and checking database spinner state', () => {
    const store = useSystemReadinessStore()

    const pendingWrapper = mount(SystemStartupScreen)
    expect(pendingWrapper.text()).toContain('Pendiente de verificación')
    expect(pendingWrapper.text()).toContain('En espera del servidor...')

    store.phase = 'checking'
    store.backend = { status: 'ready', latencyMs: 120, errorMessage: null }
    store.database = { status: 'checking', latencyMs: null, errorMessage: null }

    const dbCheckingWrapper = mount(SystemStartupScreen)
    expect(
      dbCheckingWrapper.find('progress[aria-label="Verificando Base de Datos"]').exists()
    ).toBe(true)
    expect(dbCheckingWrapper.text()).toContain('Verificando conexión...')
  })
})
