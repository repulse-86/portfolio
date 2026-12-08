<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const visible = ref(false)
let showTimer: ReturnType<typeof setTimeout> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null
let desktopQuery: MediaQueryList | null = null

const hide = () => {
    visible.value = false
}

const onDesktopChange = (event: MediaQueryListEvent) => {
    if (!event.matches) hide()
}

const clearTimers = () => {
    if (showTimer !== null) clearTimeout(showTimer)
    if (hideTimer !== null) clearTimeout(hideTimer)
    showTimer = null
    hideTimer = null
}

onMounted(() => {
    desktopQuery = window.matchMedia('(min-width: 1024px)')
    if (!desktopQuery.matches) return

    desktopQuery.addEventListener('change', onDesktopChange)

    showTimer = setTimeout(() => {
        visible.value = true
    }, 3500)
    hideTimer = setTimeout(hide, 11000)

    window.addEventListener('wheel', hide, { passive: true, once: true })
    window.addEventListener('touchstart', hide, { passive: true, once: true })
})

onUnmounted(() => {
    clearTimers()
    desktopQuery?.removeEventListener('change', onDesktopChange)
    window.removeEventListener('wheel', hide)
    window.removeEventListener('touchstart', hide)
})
</script>

<template>
    <Transition name="scroll-hint">
        <div v-if="visible" class="scroll-hint-anchor" role="status" aria-live="polite">
            <div class="relative w-56">
                <span
                    class="absolute -right-[5px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 bg-zinc-900/75 dark:bg-zinc-100/80"
                    aria-hidden="true"
                />
                <div
                    class="relative border border-white/15 bg-zinc-900/75 px-3 py-2.5 pl-4 text-white backdrop-blur-sm dark:border-black/10 dark:bg-zinc-100/80 dark:text-zinc-900"
                >
                    <span
                        class="absolute inset-y-0 left-0 w-[3px] bg-brand-600"
                        aria-hidden="true"
                    />
                    <p class="text-xs leading-snug">
                        <span class="font-semibold">This page scrolls sideways.</span>
                        Drag the vertical scrollbar to read top to bottom.
                    </p>
                </div>
            </div>
        </div>
    </Transition>
</template>

<style scoped>
.scroll-hint-anchor {
    position: absolute;
    top: 60%;
    right: calc(50vw - 8rem + 14px);
    z-index: 30;
    transform: translateY(-50%);
    pointer-events: none;
}

@media (max-width: 1023px) {
    .scroll-hint-anchor {
        display: none;
    }
}

.scroll-hint-enter-active,
.scroll-hint-leave-active {
    transition:
        opacity 0.6s ease,
        transform 0.6s ease;
}

.scroll-hint-enter-from,
.scroll-hint-leave-to {
    opacity: 0;
    transform: translate(10px, -50%);
}
</style>
