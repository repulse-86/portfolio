export const reducedMotionQuery = () =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

export const prefersReducedMotion = () => reducedMotionQuery()?.matches ?? false

export const toThumbnailUrl = (url: string) => url.replace(/\.(png|jpe?g)$/i, 'l.jpg')
