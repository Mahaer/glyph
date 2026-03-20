import type{ 
    BrushData, 
    CursorData, 
    ExecutionData, 
    Gestures, 
    GridConfig, 
    MonitorDisplay, 
    Shortcut, 
    SubscriptionTiers, 
    ThemeData, 
} from '../types/types';

export default interface StoreSchema {
    brush: BrushData,
    cursor: CursorData,
    theme: ThemeData,
    gestures: Gestures,
    execution: ExecutionData, 
    shortcuts: Shortcut[],
    grid: GridConfig,
    monitors: {
        displays: MonitorDisplay[];
        primaryDisplayId: number | null;
        lastUpdated: string | null;
    },
    subscription: {
        tier: SubscriptionTiers;
        license: {
            key: string | null;
            email: string | null;
            activatedOn: string | null;
            expiresAt: string | null;
        },
        trial: {
            active: boolean;
            startedOn: string | null;
            expiresAt: string | null;
        }
    },
}

let store: any = null;

export const storeDefaults: StoreSchema = {
    brush: {
        size: 20,
        shape: 'Round',
        color: '#db000f',
        showPreview: true
    },
    cursor: {
        style: 'Default',
        showCoordinates: false
    },
    theme: {
        mode: 'Dark',
        accentColor: '#0078d4',
        overlay: {
            opacity: 40
        }
    },
    gestures: {
        apps: [],
        websites: [],
        functions: [],
        workspaces: []
    },
    execution: {
        delayBeforeAction: 500, // in milliseconds;
        minConfidenceThreshold: 75,
        showPopupOnPrediction: true,
        visiblePredictionData: {
            showCharacterPrediction: true,
            showModelConfidenceLevel: true,
            showActionPrediction: true,
        },
        askForConfirmation: true, 
        popupDuration: 2000, // in milliseconds
    },
    shortcuts: [
        { action: 'Close Current Window', key: 'w' },
        { action: 'Cancel Gesture Drawing', key: 'e' },
    ], 
    grid: {
        enabled: true,
        setGridForEachMonitor: true,
        grids: []
    },
    monitors: {
        displays: [],
        primaryDisplayId: null,
        lastUpdated: null,
    },
    subscription: {
        tier: 'free',
        license : {
            key : null,
            email : null,
            activatedOn : null,
            expiresAt : null
        },
        trial : {
            active : false,
            startedOn : null,
            expiresAt : null
        }
    }, 
}

export async function loadStore() {
    if(!store) {
        const { default: ElectronStore } = await import('electron-store');
        store = new ElectronStore<StoreSchema>({
            name: 'user-preferences',
            defaults: storeDefaults
        });
        return store;
    }
}