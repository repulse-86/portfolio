<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
    defineProps<{
        items: T[]
        copies?: number
        getKey?: (item: T, index: number) => string | number
    }>(),
    {
        copies: 5,
        getKey: (_item: T, index: number) => index,
    },
)

const emit = defineEmits<{
    select: [item: T, index: number]
}>()

type LoopedEntry = {
    item: T
    index: number
    key: string
}

const trackEl = ref<HTMLElement | null>(null)
const contentTrackEl = ref<HTMLElement | null>(null)
const activeTrackIndex = ref(0)
const offset = ref(0)
const contentOffset = ref(0)
const noTransition = ref(true)
const isDragging = ref(false)
const dragX = ref(0)

const loopedItems = computed<LoopedEntry[]>(() => {
    const list: LoopedEntry[] = []
    for (let copy = 0; copy < props.copies; copy += 1) {
        props.items.forEach((item, index) => {
            list.push({ item, index, key: `${copy}-${props.getKey(item, index)}` })
        })
    }
    return list
})

const indexFromTrack = (trackIndex: number) => {
    const len = props.items.length
    if (len === 0) return 0
    return ((trackIndex % len) + len) % len
}

const updateOffset = () => {
    if (trackEl.value) {
        const activeEl = trackEl.value.children[activeTrackIndex.value] as HTMLElement | undefined
        if (activeEl) offset.value = activeEl.offsetLeft
    }
    if (contentTrackEl.value) {
        const activeContentEl = contentTrackEl.value.children[activeTrackIndex.value] as
            HTMLElement | undefined
        if (activeContentEl) contentOffset.value = activeContentEl.offsetLeft
    }
}

const setTrackIndex = (target: number) => {
    const len = props.items.length
    if (len === 0) return

    const min = len
    const max = len * (props.copies - 1)

    let nextTarget = target
    const recentering = nextTarget < min || nextTarget >= max

    if (recentering) {
        nextTarget = len * 2 + indexFromTrack(nextTarget)
        noTransition.value = true
    }

    activeTrackIndex.value = nextTarget

    nextTick(() => {
        updateOffset()
        if (recentering) {
            requestAnimationFrame(() => {
                noTransition.value = false
            })
        }
    })
}

const selectTrack = (trackIndex: number) => {
    if (trackIndex === activeTrackIndex.value) return
    setTrackIndex(trackIndex)
}

const next = () => {
    setTrackIndex(activeTrackIndex.value + 1)
}

const previous = () => {
    setTrackIndex(activeTrackIndex.value - 1)
}

const resetToStart = () => {
    const len = props.items.length
    if (len === 0) return

    activeTrackIndex.value = len * 2
    noTransition.value = true

    nextTick(() => {
        updateOffset()
        requestAnimationFrame(() => {
            noTransition.value = false
        })
    })
}

const titleDragOffset = computed(() => {
    if (!isDragging.value || dragX.value === 0 || !trackEl.value || !contentTrackEl.value) return 0
    const containerWidth = contentTrackEl.value.parentElement?.clientWidth || 1
    const progress = dragX.value / containerWidth
    const children = trackEl.value.children
    const currentEl = children[activeTrackIndex.value] as HTMLElement | undefined
    if (!currentEl) return 0

    if (dragX.value < 0) {
        const nextEl = children[activeTrackIndex.value + 1] as HTMLElement | undefined
        if (!nextEl) return 0
        return progress * (nextEl.offsetLeft - currentEl.offsetLeft)
    }

    const prevEl = children[activeTrackIndex.value - 1] as HTMLElement | undefined
    if (!prevEl) return 0
    return progress * (currentEl.offsetLeft - prevEl.offsetLeft)
})

let touchStartX = 0
let touchStartY = 0
let dragDirectionLocked: 'horizontal' | 'vertical' | null = null
let suppressClick = false

const handleTouchStart = (event: TouchEvent) => {
    const touch = event.changedTouches[0]
    if (!touch) return
    touchStartX = touch.clientX
    touchStartY = touch.clientY
    dragDirectionLocked = null
    suppressClick = false
}

const handleTouchMove = (event: TouchEvent) => {
    const touch = event.changedTouches[0]
    if (!touch) return

    const dx = touch.clientX - touchStartX
    const dy = touch.clientY - touchStartY

    if (dragDirectionLocked === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        if (Math.abs(dx) > Math.abs(dy)) {
            dragDirectionLocked = 'horizontal'
            isDragging.value = true
            suppressClick = true
        } else {
            dragDirectionLocked = 'vertical'
            return
        }
    }

    if (dragDirectionLocked === 'horizontal') {
        event.preventDefault()
        dragX.value = dx
    }
}

const handleTouchEnd = () => {
    if (!isDragging.value) {
        dragDirectionLocked = null
        return
    }

    const containerWidth = contentTrackEl.value?.parentElement?.clientWidth || 300
    const threshold = Math.min(80, containerWidth * 0.22)
    const finalDrag = dragX.value

    isDragging.value = false
    dragX.value = 0
    dragDirectionLocked = null

    if (finalDrag < -threshold) {
        next()
    } else if (finalDrag > threshold) {
        previous()
    }
}

const handleItemClick = (item: T, index: number) => {
    if (suppressClick) {
        suppressClick = false
        return
    }
    emit('select', item, index)
}

watch(
    () => props.items.length,
    () => resetToStart(),
)

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
    resetToStart()

    if (typeof ResizeObserver !== 'undefined' && trackEl.value?.parentElement) {
        resizeObserver = new ResizeObserver(() => {
            noTransition.value = true
            updateOffset()
            requestAnimationFrame(() => {
                noTransition.value = false
            })
        })
        resizeObserver.observe(trackEl.value.parentElement)
    }

    if (document.fonts?.ready) {
        document.fonts.ready
            .then(() => {
                noTransition.value = true
                updateOffset()
                requestAnimationFrame(() => {
                    noTransition.value = false
                })
            })
            .catch(() => {})
    }
})

onBeforeUnmount(() => {
    resizeObserver?.disconnect()
})
</script>

<template>
    <div
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
        @touchcancel="handleTouchEnd"
    >
        <div class="relative pb-1.5 pt-2">
            <div class="ml-5 overflow-hidden">
                <div
                    ref="trackEl"
                    class="relative flex items-baseline gap-3 will-change-transform"
                    :style="{
                        transform: `translateX(${-(offset - titleDragOffset)}px)`,
                        transition:
                            noTransition || isDragging
                                ? 'none'
                                : 'transform 320ms cubic-bezier(0.13, 0.9, 0.2, 1)',
                    }"
                >
                    <button
                        v-for="(entry, trackIndex) in loopedItems"
                        :key="entry.key"
                        type="button"
                        :class="[
                            trackIndex === activeTrackIndex
                                ? 'text-zinc-900 opacity-100 dark:text-zinc-100'
                                : 'text-zinc-400 opacity-50 hover:opacity-80 dark:text-zinc-500',
                            'flex-shrink-0 whitespace-nowrap text-6xl font-thin lowercase tracking-tight transition-all duration-300 focus:outline-none pb-2',
                        ]"
                        @click="selectTrack(trackIndex)"
                    >
                        <slot
                            name="title"
                            :item="entry.item"
                            :index="entry.index"
                            :active="trackIndex === activeTrackIndex"
                        />
                    </button>
                </div>
            </div>
        </div>

        <div class="mx-6 overflow-hidden pb-2">
            <div
                ref="contentTrackEl"
                class="flex items-start gap-6 will-change-transform"
                :style="{
                    transform: `translateX(${-(contentOffset - dragX)}px)`,
                    transition:
                        noTransition || isDragging
                            ? 'none'
                            : 'transform 320ms cubic-bezier(0.13, 0.9, 0.2, 1)',
                }"
            >
                <article
                    v-for="(entry, trackIndex) in loopedItems"
                    :key="`content-${entry.key}`"
                    class="group w-full shrink-0 cursor-pointer"
                    @click="handleItemClick(entry.item, entry.index)"
                >
                    <slot
                        :item="entry.item"
                        :index="entry.index"
                        :active="trackIndex === activeTrackIndex"
                    />
                </article>
            </div>
        </div>
    </div>
</template>
