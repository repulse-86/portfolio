<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
    TILE_SHADES,
    type PeopleLiveTile,
    type Quadrant,
    type TileFaceState,
} from '@/composables/usePeopleLiveTileScheduler'
import { techLogos, type TechLogo } from '@/data/techLogos'

const props = defineProps<{
    tile: PeopleLiveTile
}>()

const emit = defineEmits<{
    finished: []
}>()

const techLogo = (logo: number): TechLogo => techLogos[logo] ?? (techLogos[0] as TechLogo)

const shadeIndex = (shade: string) => {
    const index = (TILE_SHADES as readonly string[]).indexOf(shade)
    return index === -1 ? 0 : index
}

type FaceView =
    | { kind: 'color'; shadeIndex: number; style: undefined }
    | {
          kind: 'logo'
          style: { backgroundColor: string }
          component: Component
          name: string
          ink: string
      }
    | {
          kind: 'logoQuadrant'
          style: { backgroundColor: string }
          component: Component
          quadrant: Quadrant
      }

const faceViews = computed<FaceView[]>(() =>
    [props.tile.current, props.tile.next].map((state: TileFaceState): FaceView => {
        if (state.kind === 'color') {
            return { kind: 'color', shadeIndex: shadeIndex(state.shade), style: undefined }
        }

        const logo = techLogo(state.logo)
        if (state.kind === 'logo') {
            return {
                kind: 'logo',
                style: { backgroundColor: logo.background },
                component: logo.component,
                name: logo.name,
                ink: logo.ink,
            }
        }

        return {
            kind: 'logoQuadrant',
            style: { backgroundColor: logo.background },
            component: logo.component,
            quadrant: state.quadrant,
        }
    }),
)

const QUADRANT_STYLE: Record<Quadrant, { left: string; top: string }> = {
    TL: { left: '0%', top: '0%' },
    TR: { left: '-100%', top: '0%' },
    BL: { left: '0%', top: '-100%' },
    BR: { left: '-100%', top: '-100%' },
}

const quadrantStyle = (quadrant: Quadrant) => QUADRANT_STYLE[quadrant]

const onAnimationEnd = (event: AnimationEvent) => {
    if (!event.animationName.includes('tile-flip')) return
    emit('finished')
}
</script>

<template>
    <div class="tile aspect-square" :class="{ 'is-animating': tile.animating }">
        <div class="tile-inner" @animationend="onAnimationEnd">
            <div
                v-for="(face, faceIndex) in faceViews"
                :key="faceIndex"
                v-memo="[face]"
                class="tile-face"
                :class="{ 'tile-face--back': faceIndex === 1 }"
                :data-shade="face.kind === 'color' ? face.shadeIndex : undefined"
                :style="face.style"
            >
                <div
                    v-if="face.kind === 'logoQuadrant'"
                    class="absolute h-[200%] w-[200%]"
                    :style="quadrantStyle(face.quadrant)"
                >
                    <component
                        :is="face.component"
                        class="absolute top-1/2 left-1/2 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2"
                    />
                </div>

                <template v-else-if="face.kind === 'logo'">
                    <component
                        :is="face.component"
                        class="absolute top-1/2 left-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2"
                    />
                    <span
                        class="absolute bottom-1 left-1.5 text-[4px] sm:text-[9px] font-semibold uppercase tracking-wider"
                        :style="{ color: face.ink }"
                    >
                        {{ face.name }}
                    </span>
                </template>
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
}

.tile.is-animating .tile-inner {
    will-change: transform;
    animation: tile-flip var(--anim-ms, 950ms) cubic-bezier(0.22, 0.75, 0.26, 0.94) forwards;
}

.tile-face {
    position: absolute;
    inset: 0;
    overflow: hidden;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
}

.tile-face[data-shade='0'] {
    background-color: var(--tile-shade-0);
}

.tile-face[data-shade='1'] {
    background-color: var(--tile-shade-1);
}

.tile-face[data-shade='2'] {
    background-color: var(--tile-shade-2);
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
