type Rgb = [number, number, number]

const clamp = (value: number) => Math.min(255, Math.max(0, Math.round(value)))

export const parseHex = (hex: string): Rgb => {
    const value = hex.replace('#', '')
    const full =
        value.length === 3
            ? [...value].map((channel) => channel + channel).join('')
            : value.padEnd(6, '0')
    return [
        parseInt(full.slice(0, 2), 16),
        parseInt(full.slice(2, 4), 16),
        parseInt(full.slice(4, 6), 16),
    ]
}

const toHex = (rgb: Rgb) =>
    '#' + rgb.map((channel) => clamp(channel).toString(16).padStart(2, '0')).join('')

const mix = (hex: string, target: Rgb, amount: number): string => {
    const [r, g, b] = parseHex(hex)
    return toHex([
        r + (target[0] - r) * amount,
        g + (target[1] - g) * amount,
        b + (target[2] - b) * amount,
    ])
}

export const darken = (hex: string, amount: number) => mix(hex, [0, 0, 0], amount)

export const lighten = (hex: string, amount: number) => mix(hex, [255, 255, 255], amount)

export const isLightColor = (hex: string) => {
    const [r, g, b] = parseHex(hex)
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6
}

export const contrastOn = (hex: string, light = '#eff6ff', dark = '#0b1e4d') =>
    isLightColor(hex) ? dark : light
