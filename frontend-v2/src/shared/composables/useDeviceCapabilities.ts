/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { ref, computed, getCurrentScope, onScopeDispose } from 'vue'

export type DeviceType = 'mobile' | 'tablet' | 'desktop'

export const MOBILE_MEDIA_QUERY = '(max-width: 767px)'
export const TABLET_MEDIA_QUERY = '(min-width: 768px) and (max-width: 1023px)'
export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'
export const COARSE_POINTER_MEDIA_QUERY = '(pointer: coarse)'

function createMediaQueryList(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null
  }
  return window.matchMedia(query)
}

function subscribeMediaQuery(
  mql: MediaQueryList | null,
  listener: () => void
): () => void {
  if (!mql) return () => {}

  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', listener)
    return () => mql.removeEventListener('change', listener)
  }

  if (typeof mql.addListener === 'function') {
    mql.addListener(listener)
    return () => mql.removeListener(listener)
  }

  return () => {}
}

/**
 * Reactive viewport and pointer capabilities aligned with Epic #414 breakpoints:
 * - Mobile: <768px
 * - Tablet (iPad): 768px–1023px
 * - Desktop: >=1024px
 * - Coarse pointer: touch-first devices (pointer: coarse)
 */
export function useDeviceCapabilities() {
  const mobileMql = createMediaQueryList(MOBILE_MEDIA_QUERY)
  const tabletMql = createMediaQueryList(TABLET_MEDIA_QUERY)
  const desktopMql = createMediaQueryList(DESKTOP_MEDIA_QUERY)
  const coarsePointerMql = createMediaQueryList(COARSE_POINTER_MEDIA_QUERY)

  const isMobile = ref<boolean>(mobileMql ? mobileMql.matches : false)
  const isTablet = ref<boolean>(tabletMql ? tabletMql.matches : false)
  const isDesktop = ref<boolean>(
    desktopMql ? desktopMql.matches || (!isMobile.value && !isTablet.value) : true
  )
  const isCoarsePointer = ref<boolean>(coarsePointerMql ? coarsePointerMql.matches : false)

  const sync = () => {
    const mobileMatch = mobileMql ? mobileMql.matches : false
    const tabletMatch = tabletMql ? tabletMql.matches : false
    const desktopMatch = desktopMql ? desktopMql.matches : true

    isMobile.value = mobileMatch
    isTablet.value = !mobileMatch && tabletMatch
    isDesktop.value = !mobileMatch && !tabletMatch && (desktopMatch || (!mobileMatch && !tabletMatch))
    isCoarsePointer.value = coarsePointerMql ? coarsePointerMql.matches : false
  }

  const unsubscribers = [
    subscribeMediaQuery(mobileMql, sync),
    subscribeMediaQuery(tabletMql, sync),
    subscribeMediaQuery(desktopMql, sync),
    subscribeMediaQuery(coarsePointerMql, sync),
  ]

  const dispose = () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe())
  }

  if (getCurrentScope()) {
    onScopeDispose(dispose)
  }

  const deviceType = computed<DeviceType>(() => {
    if (isMobile.value) return 'mobile'
    if (isTablet.value) return 'tablet'
    return 'desktop'
  })

  const canOperateCritical = computed<boolean>(() => !isMobile.value)

  return {
    isMobile,
    isTablet,
    isDesktop,
    isCoarsePointer,
    deviceType,
    canOperateCritical,
    dispose,
  }
}
