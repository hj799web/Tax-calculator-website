export const SHOWCASE_ROUTE_HREF = '#/design-system'

export function goToShowcaseSection(sectionId) {
  if (!sectionId || typeof document === 'undefined') return false
  const target = document.getElementById(sectionId)
  if (!target) return false
  target.scrollIntoView({ block: 'start' })
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1')
  }
  target.focus({ preventScroll: true })
  return true
}

export function onShowcaseSectionClick(event, sectionId) {
  if (event.defaultPrevented) return
  if (event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  goToShowcaseSection(sectionId)
}
