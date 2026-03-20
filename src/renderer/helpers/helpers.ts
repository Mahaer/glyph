import { Grid, GridBounds, Gestures, Application, Website, SystemFunction, Workspace } from "../../types/types"

export function showShortendedBadge(keys: Array<string>): string {
    if (keys.length <= 2) {
        return keys.join('/')
    } else {
        return keys.slice(0, 1).join('/') + '...'
    }
}

export const sortKeys = (keys: Array<string>) => {
    const order = { uppercase: 0, digit: 1, lowercase: 2 }
    const getType = (char: string) => {
        if (char >= 'A' && char <= 'Z') return 'uppercase'
        if (char >= 'a' && char <= 'z') return 'lowercase'
        if (char >= '0' && char <= '9') return 'digit'
        return 'lowercase' // default to lowercase for other chars
    }
    return [...keys].sort((a, b) => {
        const typeA = getType(a)
        const typeB = getType(b)
        if (typeA !== typeB) {
            return order[typeA] - order[typeB]
        }
        return a.localeCompare(b)
    })
}

export function validateWebsiteUrl(url: string): { valid: boolean; message?: string } {
    if (!url || typeof url !== 'string') {
        return { valid: false };
    }
    url = url.trim();
    if (!url) {
        return { valid: false };
    }
    if (!url.match(/^https?:\/\//i)) {
        url = 'https://' + url;
    }
    try {
        const urlObj = new URL(url);
        if (!['http:', 'https:'].includes(urlObj.protocol)) {
            return { valid: false, message: 'URL must use HTTP or HTTPS protocol' };
        }
        const hostname = urlObj.hostname;
        if (!hostname) {
            return { valid: false, message: 'URL must have a valid hostname' };
        }
        if (hostname !== 'localhost' && !hostname.includes('.')) {
            return { valid: false, message: 'URL must have a valid domain (e.g., example.com)' };
        }
        const hostnamePattern = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        if (!hostnamePattern.test(hostname)) {
        return { valid: false, message: 'URL contains invalid characters in hostname' };
        }
        return { valid: true };
    } catch (e) {
        return { valid: false, message: 'URL format is invalid' };
    }
}

export const normalizeWebsiteUrl = (url: string): string | null => {
    if (!url || !url.trim()) {
        return null
    }
    let normalized = url.trim()
    normalized = normalized.trim()
    if (!/^https?:\/\//i.test(normalized)) {
        normalized = 'https://' + normalized
    }
    try {
        const urlObj = new URL(normalized)
        if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
            return null
        }
            urlObj.protocol = 'https:'
        if (urlObj.port === '443' || urlObj.port === '80') {
            urlObj.port = ''
        }
            urlObj.hostname = urlObj.hostname.toLowerCase()
        if (urlObj.pathname !== '/' && urlObj.pathname.endsWith('/')) {
            urlObj.pathname = urlObj.pathname.slice(0, -1)
        }
        if (urlObj.search === '?') {
            urlObj.search = ''
        }
        if (urlObj.hash === '#') {
            urlObj.hash = ''
        }
        return urlObj.toString()
    } catch (error) {
        return null
    }
}

export const subtractArrays = (arr1: Array<string>, arr2: Array<string>) => {
    const set2 = new Set(arr2);
    return arr1.filter(item => !set2.has(item))
}

export const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if(['e', 'E', '.', '-', '+'].includes(e.key)) {
        e.preventDefault();
    }
}

export const gridStyling = (grid: Grid | undefined, minHeight: number) => ({
    aspectRatio: (grid?.bounds.width || 16) * (grid?.bounds.height || 9),
    gridTemplateColumns: `repeat(${grid?.columns ?? 0}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${grid?.rows ?? 0}, minmax(${minHeight}px, 1fr))`,
    height: `min(${minHeight}px, calc(100cqw / ${(grid?.bounds.width || 16) * (grid?.bounds.height || 9)}))`
})

export const getFlattened2dArray = (rows: number, columns: number) => Array.from({ length: rows * columns }).map(() => 0)

export function findObjById<T extends Record<K, number>, K extends keyof T>(
    arr: T[], 
    value: number, 
    key: K
): T | undefined {
    return arr.find(obj => obj[key] === value)
}

export const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/*function getCanvasAs28x28(canvas: HTMLCanvasElement): Float32Array {
    const ctx = canvas.getContext('2d')!
    const { width, height } = canvas
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data

    let minX = width, minY = height, maxX = 0, maxY = 0
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > 0) {
                minX = Math.min(minX, x)
                minY = Math.min(minY, y)
                maxX = Math.max(maxX, x)
                maxY = Math.max(maxY, y)
            }
        }
    }

    const cropW = maxX - minX
    const cropH = maxY - minY

    // Step 1: fit into 20x20 preserving aspect ratio
    const scale = 20 / Math.max(cropW, cropH)
    const scaledW = Math.round(cropW * scale)
    const scaledH = Math.round(cropH * scale)

    const mid = document.createElement('canvas')
    mid.width = scaledW
    mid.height = scaledH
    const midCtx = mid.getContext('2d')!
    midCtx.imageSmoothingEnabled = true
    midCtx.imageSmoothingQuality = 'high'
    midCtx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, scaledW, scaledH)

    const midData = midCtx.getImageData(0, 0, scaledW, scaledH)

    // Step 2: place centered in 28x28 with 4px padding each side
    const offscreen = document.createElement('canvas')
    offscreen.width = 28
    offscreen.height = 28
    const offCtx = offscreen.getContext('2d')!

    const offsetX = Math.round((28 - scaledW) / 2)
    const offsetY = Math.round((28 - scaledH) / 2)

    const outData = offCtx.getImageData(0, 0, 28, 28)
    for (let y = 0; y < scaledH; y++) {
        for (let x = 0; x < scaledW; x++) {
            const srcIdx = (y * scaledW + x) * 4
            const dstIdx = ((y + offsetY) * 28 + (x + offsetX)) * 4
            const alpha = midData.data[srcIdx + 3]
            outData.data[dstIdx] = alpha
            outData.data[dstIdx + 1] = alpha
            outData.data[dstIdx + 2] = alpha
            outData.data[dstIdx + 3] = 255
        }
    }
    // fill background black
    for (let i = 0; i < 28 * 28; i++) {
        if (outData.data[i * 4 + 3] === 0) {
            outData.data[i * 4 + 3] = 255
        }
    }
    offCtx.putImageData(outData, 0, 0)

    const out = offCtx.getImageData(0, 0, 28, 28).data
    const result = new Float32Array(28 * 28)
    for (let i = 0; i < 28 * 28; i++) {
        result[i] = out[i * 4] / 255
    }
    return result
} 
alternate canvas preprocessing function*/
/*function debugCanvas(input: Float32Array) {
    const canvas = document.createElement('canvas')
    canvas.width = 28
    canvas.height = 28
    canvas.style.width = '280px'
    canvas.style.height = '280px'
    canvas.style.position = 'fixed'
    canvas.style.top = '10px'
    canvas.style.right = '10px'
    canvas.style.zIndex = '9999'
    canvas.style.imageRendering = 'pixelated'
    const ctx = canvas.getContext('2d')!
    const imageData = ctx.createImageData(28, 28)
    for (let i = 0; i < 28 * 28; i++) {
        const v = input[i] * 255
        imageData.data[i * 4] = v
        imageData.data[i * 4 + 1] = v
        imageData.data[i * 4 + 2] = v
        imageData.data[i * 4 + 3] = 255
    }
    ctx.putImageData(imageData, 0, 0)
    document.body.appendChild(canvas)
} 
used to debug the canvas by seeing the preprocessed data. use only in testing*/

export const squareArray = (arr: number[], columns: number) => {
    const rows = arr.length / columns;
    const result = [...arr];
    let minRow = rows, maxRow = -1;
    let minCol = columns, maxCol = -1;
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] === 1) {
            const row = Math.floor(i / columns);
            const col = i % columns;
            minRow = Math.min(minRow, row);
            maxRow = Math.max(maxRow, row);
            minCol = Math.min(minCol, col);
            maxCol = Math.max(maxCol, col);
        }
    }
    for (let row = minRow; row <= maxRow; row++) {
        for (let col = minCol; col <= maxCol; col++) {
            const index = row * columns + col;
            result[index] = 1;
        }
    }
    return result;
}

export const convertArrayToMatrix: (array: number[], columns: number, rows: number) => number[][] = (array: number[], columns: number, rows: number) => {
    if (array.length < columns * rows) return []
    const matrix = [];
    for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < columns; c++) {
            row.push(array[r * columns + c]);
        }
        matrix.push(row);
    }
    return matrix;
}

export const convertMatrixToScreenMapping: (matrix: number[][], screenWidth: number, screenHeight: number) => GridBounds | null = (matrix: number[][], screenWidth: number, screenHeight: number) => {
    const rows = matrix.length;
    const columns = matrix[0].length;

    const cellWidth = screenWidth / columns;
    const cellHeight = screenHeight / rows;

    let minRow = rows, maxRow = -1;
    let minCol = columns, maxCol = -1;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
            if (matrix[r][c] === 1) {
            minRow = Math.min(minRow, r);
            maxRow = Math.max(maxRow, r);
            minCol = Math.min(minCol, c);
            maxCol = Math.max(maxCol, c);
            }
        }
    }

    if (maxRow === -1) return null; // no 1's found

    return {
        x: minCol * cellWidth,
        y: minRow * cellHeight,
        width: (maxCol - minCol + 1) * cellWidth,
        height: (maxRow - minRow + 1) * cellHeight,
    };
}

export const applyNativeOrigin: (mapping: GridBounds, x: number, y: number) => { x: number, y: number, width: number, height: number } = (mapping, x, y) => ({
    ...mapping,
    x: mapping.x + x,
    y: mapping.y + y,
});

export const findGestureObjByKey = (gestures: Gestures, character: string): Application | Website | SystemFunction | Workspace | null => {
  const all = [
    ...gestures.apps,
    ...gestures.websites,
    ...gestures.functions,
    ...gestures.workspaces,
  ];

  return all.find(item => item.key.includes(character)) ?? null;
}

export const convertGridPositionToArray = (rowStart: number, rowEnd: number, columnStart: number, columnEnd: number, columns: number, rows: number): number[] => {
    const arr = new Array(columns * rows).fill(0);
    for (let r = rowStart - 1; r <= rowEnd - 1; r++) {
        for (let c = columnStart - 1; c <= columnEnd - 1; c++) {
            arr[r * columns + c] = 1;
        }
    }
    return arr;
}

export const titleStr = (str: string): string => str[0].toUpperCase() + str.slice(1)