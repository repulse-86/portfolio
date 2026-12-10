<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue'
import {
    QUADRANTS,
    TILE_SHADES,
    usePeopleLiveTileScheduler,
    type PeopleLiveTile,
    type Quadrant,
    type TileFaceState,
} from '@/composables/usePeopleLiveTileScheduler'
import { techLogos, type TechLogo } from '@/data/techLogos'
import { prefersReducedMotion } from '@/utils/media'

const COLS = 6
const ROWS = 3
const TILE_COUNT = COLS * ROWS
const REVEAL_TARGET = 12

const reducedMotion = prefersReducedMotion()

const randomShade = (exclude?: string): string => {
    const options = TILE_SHADES.filter((shade) => shade !== exclude)
    return options[Math.floor(Math.random() * options.length)] ?? TILE_SHADES[0]
}

const tiles = reactive<PeopleLiveTile[]>(
    Array.from({ length: TILE_COUNT }, (_, id) => {
        const shade = randomShade()
        return {
            id,
            current: { kind: 'color', shade },
            next: { kind: 'color', shade },
            animating: false,
            animMs: 950,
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

const onAnimationEnd = (event: AnimationEvent, tile: PeopleLiveTile) => {
    if (!event.animationName.includes('tile-flip')) return
    finishTile(tile)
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
            logo: (index % (techLogos.length - 1)) + 1,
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

const techLogo = (logo: number): TechLogo => techLogos[logo] ?? (techLogos[0] as TechLogo)

const faceStyle = (state: TileFaceState) => {
    if (state.kind === 'logoQuadrant' || state.kind === 'logo') {
        return { backgroundColor: techLogo(state.logo).background }
    }
    return { backgroundColor: state.shade }
}

const QUADRANT_STYLE: Record<Quadrant, { left: string; top: string }> = {
    TL: { left: '0%', top: '0%' },
    TR: { left: '-100%', top: '0%' },
    BL: { left: '0%', top: '-100%' },
    BR: { left: '-100%', top: '-100%' },
}

const quadrantStyle = (quadrant: Quadrant) => QUADRANT_STYLE[quadrant]

onMounted(() => {
    if (reducedMotion) return
    scheduler.start()
})

onUnmounted(() => {
    scheduler.destroy()
    finishTimers.forEach((timer) => window.clearTimeout(timer))
    finishTimers.clear()
})
</script>

<template>
    <div class="select-none" aria-hidden="true">
        <div class="grid" :style="{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }">
            <div
                v-for="tile in tiles"
                :key="tile.id"
                class="tile aspect-square"
                :class="{ 'is-animating': tile.animating }"
                :style="{ '--anim-ms': `${tile.animMs}ms` }"
            >
                <div class="tile-inner" @animationend="onAnimationEnd($event, tile)">
                    <div
                        v-for="(state, faceIndex) in [tile.current, tile.next]"
                        :key="faceIndex"
                        class="tile-face"
                        :class="{ 'tile-face--back': faceIndex === 1 }"
                        :style="faceStyle(state)"
                    >
                        <div
                            v-if="state.kind === 'logoQuadrant'"
                            class="absolute h-[200%] w-[200%]"
                            :style="quadrantStyle(state.quadrant)"
                        >
                            <component
                                :is="techLogo(state.logo).component"
                                class="absolute top-1/2 left-1/2 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2"
                            />
                        </div>

                        <template v-else-if="state.kind === 'logo'">
                            <component
                                :is="techLogo(state.logo).component"
                                class="absolute top-1/2 left-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2"
                            />
                            <span
                                class="absolute bottom-1 left-1.5 text-[7px] sm:text-[9px] font-semibold uppercase tracking-wider"
                                :style="{ color: techLogo(state.logo).ink }"
                            >
                                {{ techLogo(state.logo).name }}
                            </span>
                        </template>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.tile {
    perspective: 1000px;
    overflow: hidden;
}

.tile-inner {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    will-change: transform;
}

.tile.is-animating .tile-inner {
    animation: tile-flip var(--anim-ms, 950ms) cubic-bezier(0.22, 0.75, 0.26, 0.94) forwards;
}

.tile-face {
    position: absolute;
    inset: 0;
    overflow: hidden;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
}

.tile-face--back {
    transform: rotateX(180deg);
}

@keyframes tile-flip {
    0% {
        transform: rotateX(0deg);
    }
    100% {
        transform: rotateX(180deg);
    }
}

@media (prefers-reduced-motion: reduce) {
    .tile.is-animating .tile-inner {
        animation: none;
    }
}
</style>
