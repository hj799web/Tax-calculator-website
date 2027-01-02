let pendingHeadingFocus = false
let installed = false

export function requestPublicHeadingFocus() {
  pendingHeadingFocus = true
}

export function focusPublicHeading() {
  const heading = document.querySelector('h1')
  if (!heading) return false
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: false })
  return document.activeElement === heading
}

export function installPublicHeadingFocus(router) {
  if (installed || !router) return
  installed = true
  router.afterEach(() => {
    if (!pendingHeadingFocus) return
    pendingHeadingFocus = false
    let attempts = 0
    const tryFocus = () => {
      if (focusPublicHeading() || attempts >= 40) return
      attempts += 1
      window.setTimeout(tryFocus, 50)
    }
    window.setTimeout(tryFocus, 0)
  })
}
