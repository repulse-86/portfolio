<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
    type PeopleLiveTile,
    type Quadrant,
    type TileFaceState,
    type TileShade,
} from '@/composables/usePeopleLiveTileScheduler'
import { techLogos, type TechLogo } from '@/data/techLogos'

const props = defineProps<{
    tile: PeopleLiveTile
}>()

const emit = defineEmits<{
    finished: []
}>()

const techLogo = (logo: number): TechLogo => techLogos[logo] ?? (techLogos[0] as TechLogo)

type FaceView =
    | { kind: 'color'; shade: TileShade; style: undefined }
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
            return { kind: 'color', shade: state.shade, style: undefined }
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

const flippingElement = (event: AnimationEvent): HTMLElement | null =>
    event.animationName.includes('tile-flip')
        ? (event.currentTarget as HTMLElement).parentElement
        : null

const onAnimationStart = (event: AnimationEvent) => {
    flippingElement(event)?.classList.add('is-flipping')
}

const onAnimationStop = (event: AnimationEvent) => {
    flippingElement(event)?.classList.remove('is-flipping')
}

const onAnimationEnd = (event: AnimationEvent) => {
    if (!event.animationName.includes('tile-flip')) return
    onAnimationStop(event)
    emit('finished')
}
</script>

<template>
    <div
        class="tile aspect-square"
        :class="{ 'is-animating': tile.animating }"
        :style="{ '--anim-delay': `${tile.animDelay}ms` }"
    >
        <div
            class="tile-inner"
            @animationstart="onAnimationStart"
            @animationend="onAnimationEnd"
            @animationcancel="onAnimationStop"
        >
            <div
                v-for="(face, faceIndex) in faceViews"
                :key="faceIndex"
                v-memo="[face]"
                class="tile-face"
                :class="{ 'tile-face--back': faceIndex === 1 }"
                :data-shade="face.kind === 'color' ? face.shade : undefined"
                :style="face.style"
            >
                <div
                    v-if="face.kind === 'logoQuadrant'"
                    class="absolute h-[200%] w-[200%]"
                    :class="`quadrant-${face.quadrant}`"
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

.tile.is-flipping .tile-inner {
    will-change: transform;
}

.tile.is-animating .tile-inner {
    animation: tile-flip var(--anim-ms, 950ms) cubic-bezier(0.22, 0.75, 0.26, 0.94) forwards;
    animation-delay: var(--anim-delay, 0ms);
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

.quadrant-TL {
    top: 0;
    left: 0;
}

.quadrant-TR {
    top: 0;
    left: -100%;
}

.quadrant-BL {
    top: -100%;
    left: 0;
}

.quadrant-BR {
    top: -100%;
    left: -100%;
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
