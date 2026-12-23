/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, afterEach } from 'vitest'
import { effectScope } from 'vue'
import {
  useDeviceCapabilities,
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY,
} from '../src/shared/composables/useDeviceCapabilities'

type Listener = (event: MediaQueryListEvent) => void

function createMatchMediaMock(initialMatches: Record<string, boolean>) {
  const listeners = new Map<string, Set<Listener>>()
  const states: Record<string, boolean> = { ...initialMatches }

  const matchMedia = (query: string): MediaQueryList => {
    if (!listeners.has(query)) {
      listeners.set(query, new Set())
    }

    const mql = {
      media: query,
      get matches() {
        return Boolean(states[query])
      },
      onchange: null,
      addEventListener: (_type: string, cb: Listener) => {
        listeners.get(query)?.add(cb)
      },
      removeEventListener: (_type: string, cb: Listener) => {
        listeners.get(query)?.delete(cb)
      },
      addListener: (cb: Listener) => {
        listeners.get(query)?.add(cb)
      },
      removeListener: (cb: Listener) => {
        listeners.get(query)?.delete(cb)
      },
      dispatchEvent: () => true,
    } as unknown as MediaQueryList

    return mql
  }

  const update = (nextMatches: Record<string, boolean>) => {
    Object.assign(states, nextMatches)
    for (const [query, cbs] of listeners.entries()) {
      const event = { matches: Boolean(states[query]), media: query } as MediaQueryListEvent
      cbs.forEach((cb) => cb(event))
    }
  }

  const getListenerCount = () => {
    let total = 0
    listeners.forEach((set) => {
      total += set.size
    })
    return total
  }

  return { matchMedia, update, getListenerCount }
}

describe('useDeviceCapabilities', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
  })

  it('defaults to desktop non-touch when matchMedia is unavailable', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: undefined,
    })

    const { isMobile, isTablet, isDesktop, isCoarsePointer, deviceType, canOperateCritical } =
      useDeviceCapabilities()

    expect(isMobile.value).toBe(false)
    expect(isTablet.value).toBe(false)
    expect(isDesktop.value).toBe(true)
    expect(isCoarsePointer.value).toBe(false)
    expect(deviceType.value).toBe('desktop')
    expect(canOperateCritical.value).toBe(true)
  })

  it('detects mobile, tablet, desktop, and coarse pointer reactively', () => {
    const mock = createMatchMediaMock({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: mock.matchMedia,
    })

    const scope = effectScope()
    const caps = scope.run(() => useDeviceCapabilities())!

    expect(caps.isMobile.value).toBe(true)
    expect(caps.isTablet.value).toBe(false)
    expect(caps.isDesktop.value).toBe(false)
    expect(caps.isCoarsePointer.value).toBe(true)
    expect(caps.deviceType.value).toBe('mobile')
    expect(caps.canOperateCritical.value).toBe(false)

    // Switch to iPad/Tablet
    mock.update({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    expect(caps.isMobile.value).toBe(false)
    expect(caps.isTablet.value).toBe(true)
    expect(caps.isDesktop.value).toBe(false)
    expect(caps.isCoarsePointer.value).toBe(true)
    expect(caps.deviceType.value).toBe('tablet')
    expect(caps.canOperateCritical.value).toBe(true)

    // Switch to Desktop
    mock.update({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
      [COARSE_POINTER_MEDIA_QUERY]: false,
    })

    expect(caps.isMobile.value).toBe(false)
    expect(caps.isTablet.value).toBe(false)
    expect(caps.isDesktop.value).toBe(true)
    expect(caps.isCoarsePointer.value).toBe(false)
    expect(caps.deviceType.value).toBe('desktop')
    expect(caps.canOperateCritical.value).toBe(true)

    // Scope disposal cleans up all matchMedia listeners
    expect(mock.getListenerCount()).toBe(4)
    scope.stop()
    expect(mock.getListenerCount()).toBe(0)
  })
})
