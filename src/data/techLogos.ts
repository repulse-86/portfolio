import type { Component } from 'vue'
import {
    _React,
    _Vue,
    Bootstrap,
    CSharp,
    Css,
    DockerIcon,
    Dotnet,
    Env,
    GitIcon,
    GithubIcon,
    Html5,
    Java,
    Javascript,
    Laravel,
    MicrosoftWindowsIcon,
    Mysql,
    NodejsIcon,
    Php,
    SpringIcon,
    SqliteIcon,
    SublimetextIcon,
    TailwindIcon,
    TypescriptIcon,
    Vite,
    Websocket,
} from '@dev.icons/vue'
import { darken, lighten } from '@/utils/color'

export interface TechLogo {
    name: string
    component: Component
    color: string
    background: string
    ink: string
}

const brand = (
    name: string,
    component: Component,
    color: string,
    background = lighten(color, 0.75),
): TechLogo => ({
    name,
    component,
    color,
    background,
    ink: darken(color, 0.4),
})

export const techLogos: TechLogo[] = [
    brand('HTML5', Html5, '#e34f26'),
    brand('CSS3', Css, '#1572b6'),
    brand('Tailwind CSS', TailwindIcon, '#06b6d4'),
    brand('JavaScript', Javascript, '#f7df1e'),
    brand('TypeScript', TypescriptIcon, '#3178c6'),
    brand('Java', Java, '#007396', '#ffffff'),
    brand('Bootstrap', Bootstrap, '#7952b3'),
    brand('Vue.js', _Vue, '#4fc08d'),
    brand('React', _React, '#61dafb'),
    brand('Laravel', Laravel, '#ff2d20'),
    brand('Spring Boot', SpringIcon, '#6db33f'),
    brand('MySQL', Mysql, '#4479a1'),
    brand('SQLite', SqliteIcon, '#003b57'),
    brand('PHP', Php, '#777bb4', '#e0d4ff'),
    brand('Node.js', NodejsIcon, '#5fa04e'),
    brand('Git', GitIcon, '#f05032'),
    brand('GitHub', GithubIcon, '#181717'),
    brand('Docker', DockerIcon, '#2496ed'),
    brand('Vite', Vite, '#646cff'),
    brand('.NET', Dotnet, '#512bd4'),
    brand('.ENV', Env, '#ecd53f'),
    brand('Sublime Text', SublimetextIcon, '#ff9800'),
    brand('C#', CSharp, '#68217a'),
    brand('Windows', MicrosoftWindowsIcon, '#ffffff'),
    brand('WebSocket', Websocket, '#231f20'),
]
