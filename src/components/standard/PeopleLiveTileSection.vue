<script setup lang="ts">
import PeopleLiveTileGrid from '@/components/shared/PeopleLiveTileGrid.vue'
</script>

<template>
    <section id="tools" class="scroll-mt-24 space-y-6">
        <div class="space-y-4">
            <span class="text-xs uppercase font-bold tracking-widest text-brand-600">Toolkit</span>
            <h2 class="text-3xl font-bold tracking-tight">Techstack</h2>
            <p
                class="max-w-2xl text-sm leading-relaxed font-light text-zinc-600 dark:text-zinc-400"
            >
                I work with HTML5, CSS3, JavaScript, TypeScript, PHP, and SQL, building with Vue.js,
                React, Laravel, Spring Boot, and Node.js, implementing real-time communication with
                WebSockets, styling with Tailwind CSS and Bootstrap, storing data in MySQL and
                SQLite, and shipping with Git, GitHub, Docker, and Vite. For Windows Phone 8.1
                development, I use C#, XAML (WinRT), and .NET.
            </p>
        </div>

        <div class="bg-black">
            <PeopleLiveTileGrid />
        </div>
    </section>
</template>
