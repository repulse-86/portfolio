import { onUnmounted } from 'vue'
import { darken, lighten } from '@/utils/color'

export const TILE_BASE_COLOR = '#2563eb'

export const TILE_SHADES = [
    TILE_BASE_COLOR,
    darken(TILE_BASE_COLOR, 0.3),
    lighten(TILE_BASE_COLOR, 0.35),
] as const
export const pickTileShade = (exclude?: string): string => {
    const options = TILE_SHADES.filter((shade) => shade !== exclude)
    return options[Math.floor(Math.random() * options.length)] ?? TILE_SHADES[0]
}

export const QUADRANTS = ['TL', 'TR', 'BL', 'BR'] as const
export type Quadrant = (typeof QUADRANTS)[number]
export type TilePhase = 'color' | 'logo' | 'clear'

export type TileFaceState =
    | { kind: 'color'; shade: string }
    | { kind: 'logo'; logo: number; shade: string }
    | { kind: 'logoQuadrant'; logo: number; quadrant: Quadrant }

export interface PeopleLiveTile {
    id: number
    current: TileFaceState
    next: TileFaceState
    animating: boolean
    animMs: number
    locked: boolean
}

export interface PeopleLiveTileConfig {
    chance: number
    staggerMin: number
    staggerMax: number
    duration: number
    gap: number
    initialDelay: number
    emptyRetry: number
    logoChance: number
    hold: number
}

export interface PeopleLiveTileSchedulerOptions {
    tiles: PeopleLiveTile[]
    cols: number
    rows: number
    poolSize: number
    revealTarget?: number
    config?: Partial<PeopleLiveTileConfig>
    onStart?: (tile: PeopleLiveTile) => void
}

export const TILE_FLIP_MS = 950

const DEFAULTS: PeopleLiveTileConfig = {
    chance: 0.45,
    staggerMin: 200,
    staggerMax: 1800,
    duration: TILE_FLIP_MS,
    gap: 1500,
    initialDelay: 800,
    emptyRetry: 2500,
    logoChance: 0.65,
    hold: 2500,
}

interface BatchItem {
    tile: PeopleLiveTile
    next: TileFaceState
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T

const shuffle = <T>(items: T[]): T[] => {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[items[i], items[j]] = [items[j] as T, items[i] as T]
    }
    return items
}

export function createPeopleLiveTileScheduler({
    tiles,
    cols,
    rows,
    poolSize,
    revealTarget = 12,
    config: overrides,
    onStart,
}: PeopleLiveTileSchedulerOptions) {
    const config: PeopleLiveTileConfig = { ...DEFAULTS, ...overrides }
    const target = Math.min(Math.max(1, revealTarget), poolSize)

    let running = false
    let phase: TilePhase = 'color'
    let batchTimer: number | null = null
    const startTimers = new Set<number>()
    const shown = new Set<number>()

    const pickShade = (tile: PeopleLiveTile) =>
        pickTileShade(tile.current.kind === 'color' ? tile.current.shade : undefined)

    const pickLogo = (): number | null => {
        const unseen: number[] = []
        for (let i = 0; i < poolSize; i++) {
            if (!shown.has(i)) unseen.push(i)
        }
        if (unseen.length === 0) return null
        const logo = pick(unseen)
        shown.add(logo)
        return logo
    }

    const clearStartTimers = () => {
        startTimers.forEach((timer) => window.clearTimeout(timer))
        startTimers.clear()
    }

    const scheduleBatch = (delay: number) => {
        if (batchTimer !== null) window.clearTimeout(batchTimer)
        batchTimer = window.setTimeout(() => {
            batchTimer = null
            runBatch()
        }, delay)
    }

    const findBlockAnchor = (): number[] | null => {
        const anchors: number[][] = []
        for (let r = 0; r < rows - 1; r++) {
            for (let c = 0; c < cols - 1; c++) {
                const indexes = [
                    r * cols + c,
                    r * cols + c + 1,
                    (r + 1) * cols + c,
                    (r + 1) * cols + c + 1,
                ]
                if (indexes.every((i) => tiles[i] && !tiles[i].locked && !tiles[i].animating)) {
                    anchors.push(indexes)
                }
            }
        }
        return anchors.length ? pick(anchors) : null
    }

    const colorState = (tile: PeopleLiveTile): TileFaceState => ({
        kind: 'color',
        shade: pickShade(tile),
    })

    const buildBatch = (): BatchItem[] => {
        const batch: BatchItem[] = []

        if (phase === 'color') {
            for (const tile of tiles) {
                if (tile.animating || tile.locked) continue
                if (Math.random() < config.chance) {
                    batch.push({ tile, next: colorState(tile) })
                }
            }
        } else if (phase === 'logo') {
            const blockExists = tiles.some((tile) => tile.locked)
            if (!blockExists) {
                const anchor = findBlockAnchor()
                if (anchor) {
                    const logo = pickLogo()
                    if (logo !== null) {
                        anchor.forEach((index, quadrantIndex) => {
                            const tile = tiles[index] as PeopleLiveTile
                            tile.locked = true
                            batch.push({
                                tile,
                                next: {
                                    kind: 'logoQuadrant',
                                    logo,
                                    quadrant: QUADRANTS[quadrantIndex] as Quadrant,
                                },
                            })
                        })
                    }
                }
            }

            const inBatch = new Set(batch.map((item) => item.tile.id))
            for (const tile of tiles) {
                if (tile.animating || tile.locked || inBatch.has(tile.id)) continue
                if (Math.random() >= config.chance) continue

                let next: TileFaceState
                if (Math.random() < config.logoChance) {
                    const logo = pickLogo()
                    next =
                        logo !== null
                            ? { kind: 'logo', logo, shade: pickShade(tile) }
                            : colorState(tile)
                } else {
                    next = colorState(tile)
                }
                batch.push({ tile, next })
            }
            shuffle(batch)
        } else {
            tiles.forEach((tile) => {
                tile.locked = false
            })

            const logos = tiles.filter((tile) => !tile.animating && tile.current.kind !== 'color')
            const toClear = shuffle([...logos]).slice(0, 1 + Math.floor(Math.random() * 2))
            const clearing = new Set(toClear.map((tile) => tile.id))
            toClear.forEach((tile) => {
                batch.push({ tile, next: colorState(tile) })
            })

            for (const tile of tiles) {
                if (tile.animating || clearing.has(tile.id)) continue
                if (Math.random() < config.chance) {
                    batch.push({ tile, next: colorState(tile) })
                }
            }
            shuffle(batch)
        }

        return batch
    }

    const fire = (tile: PeopleLiveTile, next: TileFaceState) => {
        tile.next = next
        tile.animMs = config.duration
        tile.animating = true
        onStart?.(tile)
    }

    const runBatch = () => {
        if (!running) return

        if (phase === 'logo' && shown.size >= target) {
            phase = 'clear'
            tiles.forEach((tile) => {
                tile.locked = false
            })
        }

        const currentPhase = phase
        const batch = buildBatch()

        if (batch.length === 0) {
            if (currentPhase === 'clear') phase = 'color'
            scheduleBatch(config.emptyRetry)
            return
        }

        let offset = 0
        batch.forEach((item, index) => {
            if (index > 0) offset += rand(config.staggerMin, config.staggerMax)
            if (offset === 0) {
                fire(item.tile, item.next)
                return
            }
            const timer = window.setTimeout(() => {
                startTimers.delete(timer)
                if (running) fire(item.tile, item.next)
            }, offset)
            startTimers.add(timer)
        })

        const span = offset + config.duration

        if (currentPhase === 'color') {
            phase = 'logo'
            shown.clear()
        } else if (currentPhase === 'logo') {
            phase = shown.size >= target ? 'clear' : 'logo'
        } else {
            const cleared = new Set(batch.map((item) => item.tile.id))
            const stillShowing = tiles.some((tile) => {
                if (cleared.has(tile.id)) return false
                const face = tile.animating ? tile.next : tile.current
                return face.kind !== 'color'
            })
            phase = stillShowing ? 'clear' : 'color'
        }

        const quiet = currentPhase === 'logo' ? config.hold : config.gap
        scheduleBatch(span + quiet)
    }

    const start = () => {
        if (running) return
        running = true
        scheduleBatch(config.initialDelay)
    }

    const stop = () => {
        if (!running) return
        running = false
        if (batchTimer !== null) window.clearTimeout(batchTimer)
        batchTimer = null
        clearStartTimers()
    }

    return { start, stop, destroy: stop }
}

export function usePeopleLiveTileScheduler(options: PeopleLiveTileSchedulerOptions) {
    const scheduler = createPeopleLiveTileScheduler(options)
    onUnmounted(() => scheduler.destroy())
    return scheduler
}
