<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Project } from '@/types'
import PanoramaProjectCard from '@/components/panorama/PanoramaProjectCard.vue'
import ProjectDetail from '@/components/panorama/ProjectDetail.vue'
import { useTurnstileAnimation } from '@/composables/useTurnstileAnimation'

const props = defineProps<{
    projects: Project[]
    open: boolean
}>()

const emit = defineEmits<{
    close: []
}>()

const selectedProject = ref<Project | null>(null)
const galleryEl = ref<HTMLElement | null>(null)
const detailRef = ref<InstanceType<typeof ProjectDetail> | null>(null)

const { turn } = useTurnstileAnimation()

const STAGGER_MS = 180
const staggerDelay = (index: number) => `${index * STAGGER_MS}ms`

const getGalleryItems = (): HTMLElement[] => (galleryEl.value ? [galleryEl.value] : [])
const getDetailItems = (): HTMLElement[] => detailRef.value?.getTurnstileItems() ?? []

const openProject = (project: Project) =>
    turn({
        direction: 'forward',
        getOutgoing: getGalleryItems,
        getIncoming: getDetailItems,
        swap: () => {
            selectedProject.value = project
        },
    })

const closeProject = () =>
    turn({
        direction: 'backward',
        getOutgoing: getDetailItems,
        getIncoming: getGalleryItems,
        swap: () => {
            selectedProject.value = null
        },
    })

watch(
    () => props.open,
    (open) => {
        document.body.style.overflow = open ? 'hidden' : ''
        if (!open) selectedProject.value = null
    },
    { immediate: true },
)

const handleKeydown = (event: KeyboardEvent) => {
    if (!props.open) return
    if (event.key === 'Escape' && !selectedProject.value) {
        emit('close')
    }
}

onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
    document.body.style.overflow = ''
})
</script>

<template>
    <Teleport to="body">
        <Transition name="gallery-fade">
            <div v-if="open" class="fixed inset-0 z-50 overflow-hidden bg-white dark:bg-zinc-950">
                <div ref="galleryEl" class="absolute inset-0 overflow-y-auto">
                    <div class="mx-auto w-full max-w-6xl px-6 py-12">
                        <div
                            class="mb-8 flex items-end justify-between gap-6 border-b border-zinc-200 pb-6 dark:border-zinc-900"
                        >
                            <div
                                class="gallery-item space-y-4"
                                :style="{ animationDelay: staggerDelay(0) }"
                            >
                                <span
                                    class="text-xs uppercase font-bold tracking-widest text-brand-600"
                                    >Selected Works</span
                                >
                                <h2 class="text-3xl font-bold tracking-tight">All Projects</h2>
                            </div>

                            <button
                                type="button"
                                class="gallery-item inline-flex items-center gap-2 border border-zinc-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                                :style="{ animationDelay: staggerDelay(1) }"
                                @click="emit('close')"
                            >
                                Close
                                <i class="ph ph-x text-base" />
                            </button>
                        </div>

                        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                            <PanoramaProjectCard
                                v-for="(project, index) in projects"
                                :key="project.id"
                                :project="project"
                                class="gallery-item"
                                :style="{ animationDelay: staggerDelay(index + 2) }"
                                @select="openProject(project)"
                            />
                        </div>
                    </div>
                </div>

                <ProjectDetail
                    v-if="selectedProject"
                    ref="detailRef"
                    key="detail"
                    :project="selectedProject"
                    @back="closeProject"
                />
            </div>
        </Transition>
    </Teleport>
</template>

<style scoped>
.gallery-fade-enter-active,
.gallery-fade-leave-active {
    transition: opacity 220ms ease;
}

.gallery-fade-enter-from,
.gallery-fade-leave-to {
    opacity: 0;
}

.gallery-item {
    animation: gallery-item-in 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes gallery-item-in {
    from {
        opacity: 0;
        transform: translateY(14px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@media (prefers-reduced-motion: reduce) {
    .gallery-fade-enter-active,
    .gallery-fade-leave-active {
        transition: none;
    }

    .gallery-item {
        animation: none;
    }
}
</style>
