<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Project, ProjectCategory } from '@/types'
import MasonryProjectCard from '@/components/standard/MasonryProjectCard.vue'
import PivotProjectCard from '@/components/standard/PivotProjectCard.vue'
import ProjectDetail from '@/components/panorama/ProjectDetail.vue'
import ProjectGallery from '@/components/shared/ProjectGallery.vue'
import PivotCarousel from '@/components/shared/PivotCarousel.vue'
import CategoryFilter from '@/components/standard/CategoryFilter.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useTurnstileAnimation } from '@/composables/useTurnstileAnimation'
import Masonry from 'masonry-layout'

const props = defineProps<{
    projects: Project[]
    allProjects: Project[]
    activeFilter: ProjectCategory
}>()

const emit = defineEmits<{
    filter: [category: ProjectCategory]
}>()

const selectedProject = ref<Project | null>(null)
const galleryOpen = ref(false)
const sectionEl = ref<HTMLElement | null>(null)
const detailRef = ref<InstanceType<typeof ProjectDetail> | null>(null)

const { turn } = useTurnstileAnimation()

const getSectionItems = (): HTMLElement[] => (sectionEl.value ? [sectionEl.value] : [])
const getDetailItems = (): HTMLElement[] => detailRef.value?.getTurnstileItems() ?? []

const visibleProjects = computed(() => props.projects.slice(0, 6))
const projectKey = (project: Project) => project.id
const isMobile = useMediaQuery('(max-width: 767px)')

const gridEl = ref<HTMLElement | null>(null)

type MasonryInstance = {
    layout: () => void
    reloadItems: () => void
    destroy: () => void
}

let masonry: MasonryInstance | null = null

const destroyMasonry = () => {
    masonry?.destroy()
    masonry = null
}

const layoutProjects = () => {
    const el = gridEl.value
    if (!el || isMobile.value || el.offsetWidth === 0) return

    if (masonry) {
        masonry.reloadItems()
        masonry.layout()
        return
    }

    masonry = new Masonry(el, {
        itemSelector: '.project',
        columnWidth: '.project',
        gutter: 16,
        percentPosition: true,
        horizontalOrder: true,
        transitionDuration: '0.3s',
    }) as unknown as MasonryInstance
}

watch(isMobile, (mobile) => {
    if (mobile) {
        destroyMasonry()
        return
    }
    nextTick(layoutProjects)
})

watch(
    () => visibleProjects.value.map((project) => project.id).join('|'),
    () => {
        if (!isMobile.value) nextTick(layoutProjects)
    },
)

const handleWindowResize = () => {
    masonry?.layout()
}

onMounted(() => {
    nextTick(layoutProjects)
    window.addEventListener('load', layoutProjects)
    window.addEventListener('resize', handleWindowResize)

    if (document.fonts?.ready) {
        document.fonts.ready.then(layoutProjects).catch(() => {})
    }
})

onBeforeUnmount(() => {
    window.removeEventListener('load', layoutProjects)
    window.removeEventListener('resize', handleWindowResize)
    destroyMasonry()
    document.body.style.overflow = ''
})

const openProject = (project: Project) =>
    turn({
        direction: 'forward',
        getOutgoing: getSectionItems,
        getIncoming: getDetailItems,
        swap: () => {
            selectedProject.value = project
        },
    })

const closeModal = () =>
    turn({
        direction: 'backward',
        getOutgoing: getDetailItems,
        getIncoming: getSectionItems,
        swap: () => {
            selectedProject.value = null
        },
    })

watch(selectedProject, (project) => {
    document.body.style.overflow = project ? 'hidden' : ''
})
</script>

<template>
    <section id="projects" ref="sectionEl" class="scroll-mt-24 sm:space-y-12">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-4">
            <div class="space-y-4">
                <span class="text-xs uppercase font-bold tracking-widest text-brand-600"
                    >Selected Works</span
                >
                <h2 class="text-3xl font-bold tracking-tight">Recent Projects</h2>
            </div>

            <div class="hidden md:block">
                <CategoryFilter :active-filter="activeFilter" @select="emit('filter', $event)" />
            </div>
        </div>

        <PivotCarousel
            :items="visibleProjects"
            :get-key="projectKey"
            class="-mx-6 md:hidden"
            @select="openProject"
        >
            <template #title="{ item: project }">
                {{ project.pivotTitle }}
            </template>

            <template #default="{ item: project }">
                <PivotProjectCard
                    :title="project.title"
                    :description="project.description"
                    :thumbnail-images="project.thumbnailImages"
                />
            </template>
        </PivotCarousel>

        <div ref="gridEl" class="projects hidden md:block">
            <MasonryProjectCard
                v-for="project in visibleProjects"
                :id="project.id"
                :key="project.id"
                :tech-stack="project.techStack"
                :title="project.title"
                :description="project.description"
                :demo-url="project.demoUrl"
                :thumbnail-images="project.thumbnailImages"
                class="project"
                @click="openProject(project)"
            />
        </div>

        <div
            v-if="allProjects.length > visibleProjects.length"
            class="mt-8 flex justify-center sm:mt-0"
        >
            <button
                type="button"
                class="inline-flex items-center gap-2 border border-zinc-300 px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                @click="galleryOpen = true"
            >
                View all projects
                <span class="font-mono text-[10px] text-zinc-500">({{ allProjects.length }})</span>
            </button>
        </div>

        <Teleport to="body">
            <div v-if="selectedProject" class="fixed inset-0 z-50 overflow-hidden">
                <ProjectDetail
                    ref="detailRef"
                    key="detail"
                    :project="selectedProject"
                    @back="closeModal"
                />
            </div>
        </Teleport>

        <ProjectGallery :projects="allProjects" :open="galleryOpen" @close="galleryOpen = false" />
    </section>
</template>

<style scoped>
.projects {
    position: relative;
    width: 100%;
}

.project {
    display: inline-block;
    width: calc((100% - 2rem) / 3);
    margin-bottom: 1rem;
    vertical-align: top;
}
</style>
