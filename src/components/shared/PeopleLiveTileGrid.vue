<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import {
    QUADRANTS,
    TILE_FLIP_MS,
    TILE_SHADES,
    pickTileShade,
    usePeopleLiveTileScheduler,
    type PeopleLiveTile,
    type TileFaceState,
} from '@/composables/usePeopleLiveTileScheduler'
import { techLogos } from '@/data/techLogos'
import { reducedMotionQuery } from '@/utils/media'
import LiveTile from './LiveTile.vue'

const COLS = 6
const ROWS = 3
const TILE_COUNT = COLS * ROWS
const REVEAL_TARGET = 12

const motionQuery = reducedMotionQuery()
let reducedMotion = motionQuery?.matches ?? false

const tiles = reactive<PeopleLiveTile[]>(
    Array.from({ length: TILE_COUNT }, (_, id) => {
        const shade = pickTileShade()
        return {
            id,
            current: { kind: 'color', shade },
            next: { kind: 'color', shade },
            animating: false,
            animMs: TILE_FLIP_MS,
            locked: false,
        }
    }),
)

const finishTimers = new Map<number, number>()

const finishTile = (tile: PeopleLiveTile) => {
    if (!tile.animating) return
    const timer = finishTimers.get(tile.id)
    if (timer !== undefined) {
        window.clearTimeout(timer)
        finishTimers.delete(tile.id)
    }
    tile.current = tile.next
    tile.animating = false
}

const onStart = (tile: PeopleLiveTile) => {
    const timer = window.setTimeout(() => finishTile(tile), tile.animMs + 250)
    finishTimers.set(tile.id, timer)
}

const setTile = (id: number, state: TileFaceState) => {
    const tile = tiles[id]
    if (!tile) return
    tile.current = state
    tile.next = state
}

const seedStaticTiles = () => {
    const anchor = [0, 1, COLS, COLS + 1]
    anchor.forEach((id, index) => {
        setTile(id, { kind: 'logoQuadrant', logo: 0, quadrant: QUADRANTS[index] ?? 'TL' })
    })

    const spots = [2, 4, COLS + 3, COLS * 2 - 1, COLS * 2 + 2, COLS * 3 - 1]
    spots.forEach((id, index) => {
        const tile = tiles[id]
        if (!tile) return
        setTile(id, {
            kind: 'logo',
            logo: index % techLogos.length,
            shade: tile.current.kind === 'color' ? tile.current.shade : TILE_SHADES[0],
        })
    })
}

if (reducedMotion) seedStaticTiles()

const scheduler = usePeopleLiveTileScheduler({
    tiles,
    cols: COLS,
    rows: ROWS,
    poolSize: techLogos.length,
    revealTarget: REVEAL_TARGET,
    onStart,
})

const rootRef = ref<HTMLElement | null>(null)

let observer: InstanceType<typeof window.IntersectionObserver> | null = null
let inView = false

const settleTiles = () => {
    finishTimers.forEach((timer) => window.clearTimeout(timer))
    finishTimers.clear()
    tiles.forEach((tile) => {
        if (!tile.animating) return
        tile.current = tile.next
        tile.animating = false
    })
}

const pause = () => {
    settleTiles()
    scheduler.stop()
}

const resume = () => {
    if (reducedMotion) return
    if (!inView || document.hidden) return
    scheduler.start()
}

const onVisibilityChange = () => {
    if (document.hidden) pause()
    else resume()
}

const onMotionChange = (event: MediaQueryListEvent) => {
    reducedMotion = event.matches
    if (reducedMotion) pause()
    else resume()
}

onMounted(() => {
    motionQuery?.addEventListener('change', onMotionChange)

    if (typeof window.IntersectionObserver === 'undefined') {
        inView = true
        if (!reducedMotion) scheduler.start()
        return
    }

    observer = new window.IntersectionObserver(
        (entries) => {
            inView = entries.some((entry) => entry.isIntersecting)
            if (inView) resume()
            else pause()
        },
        { threshold: 0.01, rootMargin: '200px' },
    )

    if (rootRef.value) observer.observe(rootRef.value)
    document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
    motionQuery?.removeEventListener('change', onMotionChange)
    observer?.disconnect()
    observer = null
    document.removeEventListener('visibilitychange', onVisibilityChange)
    scheduler.destroy()
    finishTimers.forEach((timer) => window.clearTimeout(timer))
    finishTimers.clear()
})
</script>

<template>
    <div ref="rootRef" class="select-none" aria-hidden="true">
        <div
            class="grid"
            :style="{
                gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
                '--anim-ms': `${TILE_FLIP_MS}ms`,
                '--tile-shade-0': TILE_SHADES[0],
                '--tile-shade-1': TILE_SHADES[1],
                '--tile-shade-2': TILE_SHADES[2],
            }"
        >
            <LiveTile
                v-for="tile in tiles"
                :key="tile.id"
                :tile="tile"
                @finished="finishTile(tile)"
            />
        </div>
    </div>
</template>
