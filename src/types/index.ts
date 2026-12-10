export interface Skill {
    category: string
    technologies: string
}

export type PanoramaSection = 'about' | 'projects' | 'experience' | 'tools' | 'contact' | 'footer'

export interface Experience {
    period: string
    title: string
    organization: string
    responsibilities: string[]
}

export type ProjectCategory = 'all' | 'systems' | 'personal'

export interface Project {
    id: string
    category: ProjectCategory
    techStack: string
    title: string
    pivotTitle: string
    description: string
    descriptionHtml: string
    demoUrl: string
    images: string[]
    thumbnailImages: string[]
}

export type ProjectInput = Omit<Project, 'descriptionHtml' | 'thumbnailImages'>

export interface ToastState {
    visible: boolean
    message: string
    isError: boolean
}
