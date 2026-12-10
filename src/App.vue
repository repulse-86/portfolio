<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { PanoramaSection } from '@/types'
import { skills } from '@/data/skills'
import { experience } from '@/data/experience'
import { projects } from '@/data/projects'
import { useTheme } from '@/composables/useTheme'
import { useClipboard } from '@/composables/useClipboard'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import StandardView from '@/components/standard/StandardView.vue'
import PanoramaView from '@/components/panorama/PanoramaView.vue'
import ToastNotification from '@/components/shared/ToastNotification.vue'
import { email } from '@/data/site'

const { toggleTheme } = useTheme()
const { copyBtnText, toast, copyEmailToClipboard } = useClipboard(email)

const mobileMenuOpen = ref(false)
const panoramaMode = ref(true)
const activeSection = ref<PanoramaSection>('about')
const panoramaRef = ref<InstanceType<typeof PanoramaView> | null>(null)

const togglePanorama = () => {
    panoramaMode.value = !panoramaMode.value
}

const resetWindowScroll = () => {
    window.scrollTo(0, 0)
}

watch(
    panoramaMode,
    (enabled) => {
        document.documentElement.classList.toggle('panorama-mode', enabled)
        activeSection.value = 'about'
        resetWindowScroll()
        nextTick(resetWindowScroll)
    },
    { immediate: true },
)

const handleSectionClick = (section: PanoramaSection) => {
    if (!panoramaMode.value) {
        activeSection.value = section
        return
    }

    panoramaRef.value?.scrollToSection(section)
}
</script>

<template>
    <div
        id="top"
        :class="panoramaMode ? 'flex h-dvh flex-col overflow-hidden' : 'flex min-h-screen flex-col'"
    >
        <ToastNotification :toast="toast" />
        <AppHeader
            v-model:mobile-menu-open="mobileMenuOpen"
            :panorama-mode="panoramaMode"
            :active-section="activeSection"
            @toggle-theme="toggleTheme"
            @toggle-panorama="togglePanorama"
            @section-click="handleSectionClick"
        />

        <Transition name="view-slide">
            <StandardView
                v-if="!panoramaMode"
                key="normal"
                :skills="skills"
                :experience="experience"
                :projects="projects"
                :copy-btn-text="copyBtnText"
                @copy="copyEmailToClipboard"
            />

            <PanoramaView
                v-else
                key="panorama"
                ref="panoramaRef"
                :skills="skills"
                :experience="experience"
                :projects="projects"
                :copy-btn-text="copyBtnText"
                @copy="copyEmailToClipboard"
                @section-change="activeSection = $event"
            />
        </Transition>

        <AppFooter v-if="!panoramaMode" />
    </div>
</template>
