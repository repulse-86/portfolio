<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Experience, PanoramaSection, Project, Skill } from '@/types'
import AboutPanel from './AboutPanel.vue'
import ProjectsPanel from './ProjectsPanel.vue'
import ExperiencePanel from './ExperiencePanel.vue'
import ContactPanel from './ContactPanel.vue'
import FooterPanel from './FooterPanel.vue'
import ProjectDetail from './ProjectDetail.vue'
import ProjectGallery from '@/components/shared/ProjectGallery.vue'
import PeopleLiveTileGrid from '@/components/shared/PeopleLiveTileGrid.vue'
import ScrollHint from './ScrollHint.vue'
import { useTurnstileAnimation } from '@/composables/useTurnstileAnimation'
import { useWheelPager } from '@/composables/useWheelPager'
import { prefersReducedMotion } from '@/utils/media'
import { findNearestIndex, getSnapPoints } from '@/utils/scroll'

const props = defineProps<{
    skills: Skill[]
    experience: Experience[]
    projects: Project[]
    copyBtnText: string
}>()

const emit = defineEmits<{
    copy: []
    sectionChange: [section: PanoramaSection]
}>()

const viewport = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)
const detailRef = ref<InstanceType<typeof ProjectDetail> | null>(null)
const currentStep = ref(0)
const selectedProject = ref<Project | null>(null)
const galleryOpen = ref(false)

const { isAnimating: isTurning, turn } = useTurnstileAnimation()

const projectPageCount = ref(1)
const introPageCount = ref(projectPageCount.value)
let introDelaysLocked = false

const SECTION_BASE_MS = 40
const SECTION_STAGGER_MS = 400
const sectionDelay = (index: number) => `${SECTION_BASE_MS + index * SECTION_STAGGER_MS}ms`

watch(projectPageCount, (count) => {
    if (!introDelaysLocked) introPageCount.value = count
})

let snapPoints: number[] = []
const refreshSnapPoints = () => {
    snapPoints = getSnapPoints(viewport.value)
}
const getPoints = () => {
    if (snapPoints.length === 0) refreshSnapPoints()
    return snapPoints
}

let isProgrammaticScrollTimer: ReturnType<typeof setTimeout> | null = null
const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window

const animateScrollTo = (targetX: number) => {
    if (!viewport.value) return
    const maxScroll = Math.max(0, viewport.value.scrollWidth - viewport.value.clientWidth)
    const clampedTarget = Math.max(0, Math.min(targetX, maxScroll))
    viewport.value.scrollTo({
        left: clampedTarget,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
    if (!supportsScrollEnd) {
        isProgrammaticScrollTimer = setTimeout(() => {
            isProgrammaticScrollTimer = null
        }, 300)
    }
}

const onScrollEnd = () => {
    if (isProgrammaticScrollTimer !== null) {
        clearTimeout(isProgrammaticScrollTimer)
        isProgrammaticScrollTimer = null
    }
}

const getNearestStepIndex = (scrollLeft: number): number =>
    findNearestIndex(getPoints(), scrollLeft)

const goToStep = (index: number) => {
    const points = getPoints()
    if (points.length === 0) return
    const clampedIdx = Math.max(0, Math.min(index, points.length - 1))
    currentStep.value = clampedIdx
    animateScrollTo(points[clampedIdx])
}

const scrollToSection = async (sectionId: string) => {
    if (!viewport.value || !track.value || isTurning.value) return
    if (selectedProject.value) await closeProject()
    const el = track.value.querySelector<HTMLElement>(`#${sectionId}`)
    if (!el) return
    const points = getPoints()
    let closestIdx = 0
    let minDiff = Infinity
    points.forEach((pt, idx) => {
        const diff = Math.abs(pt - el.offsetLeft)
        if (diff < minDiff) {
            minDiff = diff
            closestIdx = idx
        }
    })
    goToStep(closestIdx)
}

const handleScroll = () => {
    if (!viewport.value || !track.value) return
    const nearestIdx = getNearestStepIndex(viewport.value.scrollLeft)
    currentStep.value = nearestIdx

    const activeChild = track.value.children[nearestIdx] as HTMLElement
    if (activeChild && activeChild.id) {
        const rawId = activeChild.id
        const baseId = rawId.startsWith('projects') ? 'projects' : rawId
        emit('sectionChange', baseId as PanoramaSection)
    }
}

useWheelPager(viewport, (direction) => goToStep(currentStep.value + direction), {
    skipClassName: 'panorama-hover-scroll',
})

const handleResize = () => {
    refreshSnapPoints()
    goToStep(currentStep.value)
}

watch(projectPageCount, () => nextTick(refreshSnapPoints))

onMounted(() => {
    introDelaysLocked = true
    refreshSnapPoints()
    if (viewport.value) {
        viewport.value.addEventListener('scroll', handleScroll, { passive: true })
        viewport.value.addEventListener('scrollend', onScrollEnd, { passive: true })
    }
    window.addEventListener('resize', handleResize)
    nextTick(refreshSnapPoints)
})

onUnmounted(() => {
    if (isProgrammaticScrollTimer !== null) clearTimeout(isProgrammaticScrollTimer)
    if (viewport.value) {
        viewport.value.removeEventListener('scroll', handleScroll)
        viewport.value.removeEventListener('scrollend', onScrollEnd)
    }
    window.removeEventListener('resize', handleResize)
})

const getPanoramaItems = (): HTMLElement[] => (viewport.value ? [viewport.value] : [])

const openProject = (project: Project) =>
    turn({
        direction: 'forward',
        getOutgoing: getPanoramaItems,
        getIncoming: () => detailRef.value?.getTurnstileItems() ?? [],
        swap: () => {
            selectedProject.value = project
        },
    })

const closeProject = () =>
    turn({
        direction: 'backward',
        getOutgoing: () => detailRef.value?.getTurnstileItems() ?? [],
        getIncoming: getPanoramaItems,
        swap: () => {
            selectedProject.value = null
        },
    })

defineExpose({ scrollToSection, scrollToStep: goToStep })
</script>

<template>
    <div
        id="app"
        class="relative flex-1 min-h-0 w-full h-full flex flex-col bg-white text-black overflow-hidden select-none dark:bg-zinc-950 dark:text-white"
    >
        <main
            ref="viewport"
            class="flex-1 w-full h-full overflow-x-auto overflow-y-hidden no-scrollbar relative flex flex-col justify-between snap-x snap-mandatory scroll-pl-6 sm:scroll-pl-32"
        >
            <div
                ref="track"
                class="panorama-top-gap flex-1 flex items-stretch pl-6 sm:pl-32 pr-[15vw] sm:pr-[50vw] w-max shrink-0 h-full"
            >
                <section
                    id="about"
                    class="shrink-0 snap-start flex flex-col mr-4 sm:mr-8 w-[85vw] sm:w-[50vw] h-full"
                    :style="{ '--intro-delay': sectionDelay(0) }"
                >
                    <div class="panorama-intro-section flex flex-col h-full">
                        <div
                            class="panorama-hover-scroll flex flex-col h-full overflow-y-auto pb-8"
                        >
                            <div class="mb-4 flex items-baseline justify-between">
                                <h2
                                    class="text-2xl sm:text-3xl font-normal lowercase tracking-tight"
                                >
                                    about
                                </h2>
                            </div>
                            <AboutPanel :skills="props.skills" @navigate="scrollToSection" />
                        </div>
                    </div>
                </section>

                <ProjectsPanel
                    :projects="props.projects"
                    :reveal-start="SECTION_BASE_MS + SECTION_STAGGER_MS"
                    @select="openProject"
                    @page-count="projectPageCount = $event"
                    @view-all="galleryOpen = true"
                />

                <section
                    id="experience"
                    class="shrink-0 snap-start flex flex-col mr-4 sm:mr-8 w-[85vw] sm:w-[50vw] h-full"
                    :style="{ '--intro-delay': sectionDelay(1 + introPageCount) }"
                >
                    <div class="panorama-intro-section flex flex-col h-full">
                        <div
                            class="panorama-hover-scroll flex flex-col h-full overflow-y-auto pb-8"
                        >
                            <div class="mb-4 flex items-baseline justify-between">
                                <h2
                                    class="text-2xl sm:text-3xl font-normal lowercase tracking-tight"
                                >
                                    experience
                                </h2>
                            </div>
                            <ExperiencePanel :experience="props.experience" />
                        </div>
                    </div>
                </section>

                <section
                    id="tools"
                    class="shrink-0 snap-start flex flex-col mr-4 sm:mr-8 w-[85vw] sm:w-[50vw] h-full"
                    :style="{ '--intro-delay': sectionDelay(2 + introPageCount) }"
                >
                    <div class="panorama-intro-section flex flex-col h-full">
                        <div class="flex flex-col h-full overflow-hidden">
                            <div class="mb-4 flex items-baseline justify-between gap-4">
                                <h2
                                    class="text-2xl sm:text-3xl font-normal lowercase tracking-tight"
                                >
                                    techstack
                                </h2>
                            </div>
                            <div class="space-y-6">
                                <p
                                    class="text-xs sm:text-sm leading-relaxed font-light text-zinc-400"
                                >
                                    I work with HTML5, CSS3, JavaScript, TypeScript, PHP, and SQL,
                                    building with Vue.js, React, Laravel, Spring Boot, and Node.js,
                                    implementing real-time communication with WebSockets, styling
                                    with Tailwind CSS and Bootstrap, storing data in MySQL and
                                    SQLite, and shipping with Git, GitHub, Docker, and Vite. For
                                    Windows Phone 8.1 development, I use C#, XAML (WinRT), and .NET.
                                </p>
                                <PeopleLiveTileGrid />
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    id="contact"
                    class="shrink-0 snap-start flex flex-col mr-4 sm:mr-8 w-[85vw] sm:w-[50vw] h-full"
                    :style="{ '--intro-delay': sectionDelay(3 + introPageCount) }"
                >
                    <div class="panorama-intro-section flex flex-col h-full">
                        <div class="flex flex-col h-full overflow-y-auto">
                            <div class="mb-4 flex items-baseline justify-between">
                                <h2
                                    class="text-2xl sm:text-3xl font-normal lowercase tracking-tight"
                                >
                                    contact
                                </h2>
                            </div>
                            <ContactPanel :copy-btn-text="props.copyBtnText" @copy="emit('copy')" />
                        </div>
                    </div>
                </section>

                <section
                    id="footer"
                    class="shrink-0 snap-start flex flex-col mr-4 sm:mr-8 w-[85vw] sm:w-[50vw] h-full"
                    :style="{ '--intro-delay': sectionDelay(4 + introPageCount) }"
                >
                    <div class="panorama-intro-section flex flex-col h-full">
                        <div class="flex flex-col h-full overflow-hidden">
                            <FooterPanel @navigate="scrollToSection" />
                        </div>
                    </div>
                </section>
            </div>
        </main>

        <ScrollHint v-if="!selectedProject && !galleryOpen" />

        <ProjectDetail
            v-if="selectedProject"
            ref="detailRef"
            key="detail"
            :project="selectedProject"
            @back="closeProject"
        />

        <ProjectGallery
            :projects="props.projects"
            :open="galleryOpen"
            @close="galleryOpen = false"
        />
    </div>
</template>

<style scoped>
/*
 * Gap between the header and the panorama columns.
 * Regular height (800px viewport) = pt-6 (1.5rem); above that it grows by
 * 50px per 100px of extra height: calc(50vh - 376px) == 1.5rem + (100vh - 800px) * 0.5
 */
.panorama-top-gap {
    padding-top: clamp(1.5rem, calc(50vh - 376px), 20rem);
    padding-top: clamp(1.5rem, calc(50dvh - 376px), 20rem);
}

@media (min-width: 640px) {
    .panorama-hover-scroll {
        overflow-y: hidden;
        scrollbar-width: none;
    }

    .panorama-hover-scroll:hover {
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: rgb(161 161 170 / 0.6) transparent;
    }

    .panorama-hover-scroll:hover::-webkit-scrollbar {
        display: block;
        width: 8px;
    }

    .panorama-hover-scroll:hover::-webkit-scrollbar-thumb {
        background-color: rgb(161 161 170 / 0.6);
        border-radius: 9999px;
    }

    .panorama-hover-scroll:hover::-webkit-scrollbar-track {
        background-color: transparent;
    }
}
</style>
