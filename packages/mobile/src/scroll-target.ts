export function resolveScrollTarget(element: HTMLElement, target?: HTMLElement | string): HTMLElement | null {
  if (typeof target === 'string') {
    const found = document.querySelector(target)
    if (!(found instanceof HTMLElement)) throw new Error(`[Naive Mobile] Scroll target not found: ${target}`)
    return found
  }
  if (target) return target
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/(auto|scroll|overlay)/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}
