<script setup lang="ts">
defineProps<{
    title: string
    description: string
    thumbnailImages: string[]
}>()
</script>

<template>
    <div class="mt-4 space-y-6">
        <p
            class="whitespace-pre-line text-sm font-light leading-relaxed text-black dark:text-white"
        >
            {{ description }}
        </p>

        <div v-if="thumbnailImages[0]" class="relative aspect-video w-full overflow-hidden">
            <img
                :src="thumbnailImages[0]"
                :alt="`${title} preview`"
                loading="lazy"
                decoding="async"
                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 border border-black dark:border-white"
            />
        </div>

        <div class="flex items-center justify-end pt-2 text-xs">
            <span class="flex items-center text-brand-600">
                View <i class="ph ph-arrow-right ml-1" />
            </span>
        </div>
    </div>
</template>
