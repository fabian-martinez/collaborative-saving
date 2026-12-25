import { ref, getCurrentScope, onScopeDispose, type Ref } from 'vue'
import type { Member } from '@/api/members.api'

export const PRINTING_RECEIPT_BODY_CLASS = 'is-printing-receipt'
const FALLBACK_CLEANUP_MS = 5000

export function usePrintReceipt(
  selectedMember: Ref<Member | null>,
  receiptModalId: string = 'payment-receipt-print-modal',
  receiptContainerId: string = 'payment-receipt-print-container',
  receiptId: string = 'payment-receipt-print'
) {
  const isPrintModalOpen = ref(false)
  let activeCleanup: (() => void) | null = null
  let renderTimer: ReturnType<typeof setTimeout> | null = null

  function openPrintModal() {
    isPrintModalOpen.value = true
  }

  function closePrintModal() {
    isPrintModalOpen.value = false
  }

  function cleanupActivePrint() {
    if (renderTimer !== null) {
      clearTimeout(renderTimer)
      renderTimer = null
    }
    activeCleanup?.()
  }

  if (getCurrentScope()) {
    onScopeDispose(cleanupActivePrint)
  }

  function printReceipt() {
    if (!selectedMember.value) return

    const receiptElement = document.getElementById(receiptModalId)
    if (!receiptElement) return

    cleanupActivePrint()

    const currentDate = new Date().toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    const originalTitle = document.title
    const memberName = selectedMember.value.name.replace(/\s+/g, '_')
    document.title = `Recibo_${memberName}_${currentDate.replace(/\//g, '-')}`

    // Limpiar cualquier contenedor de impresión previo
    const existingContainer = document.getElementById(receiptContainerId)
    if (existingContainer) {
      existingContainer.remove()
    }

    // Crear contenedor temporal para impresión
    const printContainer = document.createElement('div')
    printContainer.id = receiptContainerId
    printContainer.setAttribute('data-receipt-print-container', 'true')
    printContainer.style.cssText = `
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      min-height: 100vh;
      background: white;
      z-index: 9999;
      visibility: hidden;
    `

    // Clonar el elemento del recibo con todo su contenido (deep clone)
    const clonedReceipt = receiptElement.cloneNode(true) as HTMLElement
    clonedReceipt.id = receiptId
    clonedReceipt.setAttribute('data-receipt-print-content', 'true')

    // Aplicar estilos directamente al clon
    clonedReceipt.style.cssText = `
      position: relative;
      left: auto;
      top: auto;
      transform: none;
      width: 100%;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px 30px;
      background: white;
      box-shadow: none;
      visibility: visible;
      display: block;
      color: #000;
    `

    // Asegurar que todos los elementos hijos sean visibles y tengan estilos correctos
    const allElements = clonedReceipt.querySelectorAll('*')
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement
      const computedStyle = window.getComputedStyle(el as Element)

      if (
        computedStyle.display === 'none' &&
        !htmlEl.classList.contains('no-print')
      ) {
        htmlEl.style.display = ''
      }
      if (
        computedStyle.visibility === 'hidden' &&
        !htmlEl.classList.contains('no-print')
      ) {
        htmlEl.style.visibility = 'visible'
      }

      if (
        computedStyle.color === 'rgba(0, 0, 0, 0)' ||
        computedStyle.color === 'transparent'
      ) {
        htmlEl.style.color = '#000'
      }
    })

    printContainer.appendChild(clonedReceipt)
    document.body.appendChild(printContainer)

    // Forzar renderizado completo antes de imprimir
    void printContainer.offsetHeight
    void clonedReceipt.offsetHeight

    // Asegurar que el contenedor tenga contenido visible
    const hasContent =
      clonedReceipt.textContent &&
      clonedReceipt.textContent.trim().length > 0
    if (!hasContent) {
      console.warn('El recibo está vacío, no se puede imprimir')
      printContainer.remove()
      document.title = originalTitle
      return
    }

    // Hacer el contenedor visible solo para impresión y activar aislamiento CSS
    printContainer.style.visibility = 'visible'
    printContainer.style.position = 'absolute'
    printContainer.style.top = '0'
    printContainer.style.left = '0'
    document.body.classList.add(PRINTING_RECEIPT_BODY_CLASS)

    let cleaned = false
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null

    const cleanup = () => {
      if (cleaned) return
      cleaned = true
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer)
        fallbackTimer = null
      }
      window.removeEventListener('afterprint', cleanup)
      document.body.classList.remove(PRINTING_RECEIPT_BODY_CLASS)
      if (printContainer.parentNode) {
        printContainer.parentNode.removeChild(printContainer)
      }
      document.title = originalTitle
      if (activeCleanup === cleanup) {
        activeCleanup = null
      }
    }

    activeCleanup = cleanup

    // Esperar a que el navegador renderice completamente antes de imprimir
    renderTimer = setTimeout(() => {
      renderTimer = null
      void printContainer.offsetHeight

      // Usar afterprint (compatible con iOS/Android/Safari) + fallback seguro de 5s en lugar de 100ms
      window.addEventListener('afterprint', cleanup, { once: true })
      fallbackTimer = setTimeout(cleanup, FALLBACK_CLEANUP_MS)

      window.print()
    }, 150)
  }

  return {
    isPrintModalOpen,
    openPrintModal,
    closePrintModal,
    printReceipt,
  }
}
