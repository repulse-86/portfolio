export const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const toThumbnailUrl = (url: string) => url.replace(/\.(png|jpe?g)$/i, 'l.jpg')
