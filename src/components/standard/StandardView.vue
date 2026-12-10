<script setup lang="ts">
import type { Experience, Project, ProjectCategory, Skill } from '@/types'
import HeroSection from './HeroSection.vue'
import AboutSection from './AboutSection.vue'
import ExperienceSection from './ExperienceSection.vue'
import ProjectsSection from './ProjectsSection.vue'
import PeopleLiveTileSection from './PeopleLiveTileSection.vue'
import ContactSection from './ContactSection.vue'
import { useProjectFilter } from '@/composables/useProjectFilter'

const props = defineProps<{
    skills: Skill[]
    experience: Experience[]
    projects: Project[]
    copyBtnText: string
}>()

const emit = defineEmits<{
    copy: []
}>()

const { activeFilter, filteredProjects } = useProjectFilter(props.projects)

const handleFilter = (category: ProjectCategory) => {
    activeFilter.value = category
}
</script>

<template>
    <main class="mx-auto w-full max-w-5xl flex-grow space-y-24 px-6 py-12 md:space-y-32">
        <HeroSection />
        <AboutSection :skills="props.skills" />
        <ExperienceSection :experience="props.experience" />
        <ProjectsSection
            :projects="filteredProjects"
            :all-projects="props.projects"
            :active-filter="activeFilter"
            @filter="handleFilter"
        />
        <PeopleLiveTileSection />
        <ContactSection :copy-btn-text="props.copyBtnText" @copy="emit('copy')" />
    </main>
</template>
