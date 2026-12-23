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

function createMatchMediaMock(
  initialMatches: Record<string, boolean>,
  options: { legacyOnly?: boolean; noListeners?: boolean } = {}
) {
  const listeners = new Map<string, Set<Listener>>()
  const states: Record<string, boolean> = { ...initialMatches }

  const matchMedia = (query: string): MediaQueryList => {
    if (!listeners.has(query)) {
      listeners.set(query, new Set())
    }

    if (options.noListeners) {
      return {
        media: query,
        get matches() {
          return Boolean(states[query])
        },
        onchange: null,
        dispatchEvent: () => true,
      } as unknown as MediaQueryList
    }

    if (options.legacyOnly) {
      return {
        media: query,
        get matches() {
          return Boolean(states[query])
        },
        onchange: null,
        dispatchEvent: () => true,
        addListener: (cb: Listener) => {
          listeners.get(query)?.add(cb)
        },
        removeListener: (cb: Listener) => {
          listeners.get(query)?.delete(cb)
        },
      } as unknown as MediaQueryList
    }

    return {
      media: query,
      get matches() {
        return Boolean(states[query])
      },
      onchange: null,
      dispatchEvent: () => true,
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
    } as unknown as MediaQueryList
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

    const caps = useDeviceCapabilities()

    expect(caps.isMobile.value).toBe(false)
    expect(caps.isTablet.value).toBe(false)
    expect(caps.isDesktop.value).toBe(true)
    expect(caps.isCoarsePointer.value).toBe(false)
    expect(caps.deviceType.value).toBe('desktop')
    expect(caps.canOperateCritical.value).toBe(true)
    expect(() => caps.dispose()).not.toThrow()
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

  it('supports legacy addListener/removeListener API and manual dispose outside component scope', () => {
    const mock = createMatchMediaMock(
      {
        [MOBILE_MEDIA_QUERY]: false,
        [TABLET_MEDIA_QUERY]: false,
        [DESKTOP_MEDIA_QUERY]: false,
        [COARSE_POINTER_MEDIA_QUERY]: false,
      },
      { legacyOnly: true }
    )

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: mock.matchMedia,
    })

    const caps = useDeviceCapabilities()
    expect(caps.isDesktop.value).toBe(true)
    expect(mock.getListenerCount()).toBe(4)

    mock.update({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })
    expect(caps.isMobile.value).toBe(true)
    expect(caps.isCoarsePointer.value).toBe(true)

    caps.dispose()
    expect(mock.getListenerCount()).toBe(0)
  })

  it('handles MediaQueryList objects without listener registration methods gracefully', () => {
    const mock = createMatchMediaMock(
      {
        [MOBILE_MEDIA_QUERY]: false,
        [TABLET_MEDIA_QUERY]: true,
        [DESKTOP_MEDIA_QUERY]: false,
        [COARSE_POINTER_MEDIA_QUERY]: true,
      },
      { noListeners: true }
    )

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: mock.matchMedia,
    })

    const caps = useDeviceCapabilities()
    expect(caps.isTablet.value).toBe(true)
    expect(() => caps.dispose()).not.toThrow()
  })
})
