import { onMounted, onUnmounted, ref } from 'vue'

export interface FooterHighlightCycleOptions {
    count: number
    intervalMs?: number
    resumeDelayMs?: number
}

export function useFooterHighlightCycle({
    count,
    intervalMs = 1800,
    resumeDelayMs = 2500,
}: FooterHighlightCycleOptions) {
    const activeIndex = ref(0)
    const hoveredIndex = ref<number | null>(null)

    let cycleTimer: number | null = null
    let resumeTimeout: number | null = null

    const stopCycle = () => {
        if (cycleTimer !== null) {
            window.clearInterval(cycleTimer)
            cycleTimer = null
        }
    }

    const startCycle = () => {
        stopCycle()
        if (count <= 1) return
        cycleTimer = window.setInterval(() => {
            if (hoveredIndex.value === null) {
                activeIndex.value = (activeIndex.value + 1) % count
            }
        }, intervalMs)
    }

    const handleMouseEnter = (index: number) => {
        hoveredIndex.value = index
        stopCycle()
        if (resumeTimeout !== null) {
            window.clearTimeout(resumeTimeout)
            resumeTimeout = null
        }
    }

    const handleMouseLeave = () => {
        hoveredIndex.value = null
        if (resumeTimeout !== null) window.clearTimeout(resumeTimeout)
        resumeTimeout = window.setTimeout(() => {
            resumeTimeout = null
            if (hoveredIndex.value === null) startCycle()
        }, resumeDelayMs)
    }

    const isActive = (index: number) =>
        hoveredIndex.value === index || (hoveredIndex.value === null && activeIndex.value === index)

    onMounted(startCycle)

    onUnmounted(() => {
        stopCycle()
        if (resumeTimeout !== null) window.clearTimeout(resumeTimeout)
    })

    return { activeIndex, hoveredIndex, isActive, handleMouseEnter, handleMouseLeave }
}
