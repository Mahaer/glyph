import { OS, VersionInfo } from "../types/types";

export const APP_NAME = 'Glyph'
export const NAV_ITEMS = {
    'Appearance': ['Brush', 'Cursor', 'Theme'],
    'Configuration': ['Applications', 'Websites', 'System Functions', 'Workspaces'],
    'Behavior': ['Execution', 'Shortcuts', 'Grid Layout'],
    'More Info': ['Subscription', 'About', 'Help']
};
export const BRUSH_SHAPES = ['Round', 'Square', 'Flat'] as const;
export const BRUSH_SHAPE_MAP = {
    linecap: {
        'Round': 'round' as CanvasLineCap,
        'Square': 'square' as CanvasLineCap,
        'Flat': 'miter' as CanvasLineCap
    },
    previewBorderRadius: {
        'Round': '50%',
        'Square': '0%',
        'Flat': '0%'
    }
}
export type BrushShapes = typeof BRUSH_SHAPES[number];
export const BRUSH_QUICK_COLORS = [
    '#db000f', 
    '#ff7300', 
    '#ffd728', 
    '#44ff00', 
    '#1bffe4', 
    '#a358ff'
] as const; 
export type BrushColors = typeof BRUSH_QUICK_COLORS[number];
export const CURSOR_STYLES = ['Default', 'Crosshair', 'Cell'] as const;
export const CURSOR_MAP = {
    'Default': 'default',
    'Crosshair': 'crosshair',
    'Cell': 'cell'
} 
export type CursorStyles = typeof CURSOR_STYLES[number];
export const THEME_MODES = ['System', 'Dark', 'Light'] as const;
export type ThemeModes = typeof THEME_MODES[number];
export const THEME_QUICK_COLORS = [
    '#c0392b',
    '#f7630c',
    '#d35400',
    '#f9a825',
    '#c6f312',
    '#19d300',
    '#27ae60',
    '#00b294',
    '#00a4e0',
    '#3498db',
    '#0078d4',
    '#2100da',
    '#9b59b6',
    '#e91e63',
    '#e74856',
] as const;
export type ThemeAccentColors = typeof THEME_QUICK_COLORS[number];
export const EMNIST_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabdefghnqrt0123456789".split('')
export const EMNIST_CHAR_MAP = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabdefghnqrt' as const
export const SYSTEM_FUNCTIONS = {
    'Desktop': {
        'SwitchToNextDesktop': { description: 'Switches to the next desktop' },
        'SwitchToPreviousDesktop': { description: 'Switches to the previous desktop' },
        'CreateNewDesktop': { description: 'Creates a new desktop' },
        'DeleteCurrentDesktop': { description: 'Deletes the current desktop' },
    },
    'System Controls': {
        'LockScreen': { description: 'Locks the computer' },
        'Sleep': { description: 'Puts the computer to sleep' },
    },
    'Volume Controls': {
        'VolumeUp': { description: 'Increases system volume by 10%' },
        'VolumeDown': { description: 'Decreases system volume by 10%' },
        'MuteUnmute': { description: 'Toggles between mute and unmute' },
    }, 
    'Task and File Management': {
        'OpenTaskManager': { description: 'Opens task manager' },
        'OpenFileExplorer': { description: 'Opens file explorer' },
        'ShowTaskView': { description: 'Shows all windows/desktops' },
    },
    'Clipboard': {
        'ClipboardHistory': { description: 'Shows clipboard history' },
    },
    'Notifications': {
        'NotificationCenter': { description: 'Opens notification center' },
    },
    'Search': {
        'WindowsSearch': { description: 'Opens Windows search' },
    }
}
export const SUPSCRIPTION_DATA = { // never use this values for actual subscription validation, only the ui
    free: {
        name: 'Free',
        price: '$0',
        perks: [
            { name: '5 total gestures', allowed: true },
            { name: '2 applications', allowed: true },
            { name: '2 websites', allowed: true },
            { name: '0 system functions', allowed: false },
            { name: '1 workspace', allowed: true },
            { name: 'Single monitor', allowed: true },
            { name: 'System functions', allowed: false },
            { name: 'Customize brush/cursor', allowed: false },
        ]
    },
    lifetime: {
        name: 'Lifetime',
        price: '$19.99', // maybe 29.99
        perks: [
            { name: 'Unlimited applications', allowed: true },
            { name: 'Unlimited websites', allowed: true },
            { name: 'Unlimited system functions', allowed: true },
            { name: 'Unlimited workspaces', allowed: true },
            { name: 'Multi-monitor support', allowed: true },
            { name: 'System functions', allowed: true },
            { name: 'Full customization', allowed: true },
            { name: 'Lifetime updates', allowed: true },
        ]
    }
}
export const VERSION_INFO: VersionInfo = {
    currentVersion: '0.1.0-beta',
    versions: {
        '0.1.0-beta': {
            releaseDate: '2024-06-01',
            trainingData: 'EMNIST Balanced Dataset',
            accuracy: '91%', 
            classes: 47
        }
    }
}
export const APPLICATION_NAME_PLACEHOLDER = "e.g., Discord, Visual Studio Code"
export const WEBSITE_NAME_PLACEHOLDER = "e.g., YouTube, ChatGPT"
export const SYSTEM_FUNCTION_NAME_PLACEHOLDER = "e.g., Open Task Manager, Toggle Mute"
export const WORKSPACE_NAME_PLACEHOLDER = "e.g., Work, Gaming Setup"
export const APPLICATION_FILE_PATH_PLACEHOLDER = (OS: OS): string => {
    if(OS === 'Mac') {
        return 'e.g., /Applications/MyApp.app/Contents/MacOS/MyApp'
    } else if(OS === 'Linux') {
        return 'e.g., /usr/bin/myapp'
    } else { // Windows and default case
        return 'e.g., C:\\Program Files\\App\\app.exe'
    }
}
export const WEBSITE_LINK_PLACEHOLDER = "e.g., https://www.example.com"