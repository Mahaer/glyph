import { BrushColors, BrushShapes, CursorStyles, ThemeAccentColors, ThemeModes } from "../constants/layout";

// Types for Store & Overlay Panel

export interface BrushData {
    size: number;
    shape: BrushShapes;
    color: BrushColors;
    showPreview: boolean;
}

export interface CursorData {
    style: CursorStyles;
    showCoordinates: boolean;
}

export interface ThemeData {
    mode: ThemeModes;
    accentColor: ThemeAccentColors;
    overlay: {
        opacity: number;
    }
}

export interface ExecutionData {
    delayBeforeAction: number;
    minConfidenceThreshold: number;
    showPopupOnPrediction: boolean;
    visiblePredictionData: {
        showCharacterPrediction: boolean;
        showModelConfidenceLevel: boolean;
        showActionPrediction: boolean;
    };
    popupDuration: number;
    askForConfirmation: boolean;
}

export interface PredictionData {
    type: 'application' | 'website' | 'systemFunction' | 'workspace' | null;
    name: string | null;
    apps: Array<{
        type: 'application' | 'website';
        name: string;
    }> | null;
}

//-- Types for Helpers --//
 
export interface GridBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Grid {
    id: number;
    fingerprint: string;
    monitorId: number;
    rows: number | '';
    columns: number | '';
    bounds: GridBounds;
}

export interface GridConfig {
    enabled: boolean;
    setGridForEachMonitor: boolean;
    grids: Grid[];
}

export type GridPositionField = 'rowStart' | 'rowEnd' | 'columnStart' | 'columnEnd';

export interface GridPosition {
    id: number;
    monitorId: number;
    fingerprint: string;
    rowStart: number | '';
    rowEnd: number | '';
    columnStart: number | '';
    columnEnd: number | '';
}

export interface Application {
    id: number;
    name: string;
    type: 'application';
    key: Array<string>;
    path: string;
}

export interface Website {
    id: number;
    name: string;
    type: 'website';
    key: Array<string>;
    url: string;
}

export interface SystemFunction {
    id: number;
    name: string;
    type: 'systemFunction';
    key: Array<string>;
    function: string;
    closeOverlayAfterFunction: boolean;
}

export interface WorkspaceApplication {
    id: number;
    name: string;
    type: 'application';
    path: string;
    gridPosition: GridPosition;
}

export interface WorkspaceWebsite {
    id: number;
    name: string;
    type: 'website';
    url: string;
    gridPosition: GridPosition;
}

export type WorkSpaceApps = Array<WorkspaceApplication | WorkspaceWebsite>

export interface Workspace {
    id: number;
    name: string;
    type: 'workspace';
    key: Array<string>;
    gridConfig: GridConfig;
    apps: WorkSpaceApps;
}

export interface Gestures {
    apps: Application[],
    websites: Website[],
    functions: SystemFunction[],
    workspaces: Workspace[] 
}

export interface Shortcut {
    action: string;
    key: string
}

export type ShortcutModifiers = {
  mod?: boolean;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export type OS = 'Windows' | 'Mac' | 'Linux';

export interface MonitorDisplay {
    id: number;
    bounds: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    size: {
        width: number;
        height: number;
    };
    scaleFactor: number;
    rotation: number;
    internal: boolean;
    primaryDisplay: boolean;
    nativeOrigin: {
        x: number;
        y: number;
    },
    workAreaSize: {
        width: number;
        height: number;
    }
}
//-- Types for UI Constants --//

export interface VersionInfo {
    currentVersion: string;
    versions: {[version: string]: {
        releaseDate: string;
        trainingData: string;
        accuracy: string;
        classes: number;
    }}
}

//-- Types for UI Components --//

export interface PanelWrapperProps {
    showPanel: boolean,
    title: string,
    subtitle: string,
    children: React.ReactNode
}

export interface FieldWrapperProps {
    label: string,
    children: React.ReactNode
}

export interface SliderFieldProps {
    label: string,
    value: number,
    unit: string,
    min?: number,
    max?: number,
    step?: number,
    summary?: string
    onChange: (value: number) => void
}

export interface RadioFieldProps {
    label: string;
    radioGroup: string;
    checked: boolean;
    onChange: (checked: boolean) => void
} 

export interface SelectFieldProps {
    label: string
    options: ReadonlyArray<string>
    currentValue: string
    onClick: (value: string) => void
}

export interface ColorFieldProps {
    label: string
    value: string
    quickColors: ReadonlyArray<string>
    onChange: (value: string) => void
}

export interface CheckboxFieldProps {
    label: string
    checked: boolean
    onChange: (checked: boolean) => void
}

export interface gridInput {
    label: string;
    divClasses?: string;
    min?: number;
    max?: number;
    value: number | '';
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => void;
    onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
    helperText?: string | React.ReactNode;
}

export type MonitorGridUIProps = {
    addHighlight: boolean;
    grid: Grid | undefined;
    minHeight: number;
    gridPosition?: GridPosition;
}

export interface ConfigPanelProps<T extends { id: number; name: string; key: string[] }> {
    type: string;
    configs: T[];
    showForm: boolean;
    setShowForm: (show: boolean) => void;
    activeFormId: number | null;
    setActiveFormId: (id: number | null) => void;
    deleteConfig: (id: number) => void;
    smallText: (item: T) => string | React.ReactNode;
    editForm: (item: T) => React.ReactNode;
    addForm: React.ReactNode;
}

export type GridConfigPanelProps = {
    gridEnabled: boolean;
    setGridForEachMonitor: boolean;
    grids: Grid[];
    inSettingsPanel: true;
    gridGlobalControlsHeaderClasses: string;
    gridGlobalControlsInputWrapperClasses: string;
    gridMonitorMapClasses: string;

    setSetGridForEachMonitor: (value: boolean) => void;
    setAllGridSize: (rows: number | '', columns: number | '') => void;
    setAllGridColumns: (columns: number | '') => void;
    setAllGridRows: (rows: number | '') => void;
    setGridColumns: (monitorId: number, columns: number | '') => void;
    setGridRows: (monitorId: number, rows: number | '') => void;
} | {
    gridEnabled: boolean;
    setGridForEachMonitor: boolean;
    grids: Grid[];
    inSettingsPanel: false;
    gridGlobalControlsHeaderClasses: string;
    gridGlobalControlsInputWrapperClasses: string;
    gridMonitorMapClasses: string;

    gridDispatch: React.Dispatch<{ type: string, payload?: any }>;
    setSetGridForEachMonitor: (isUnique: boolean) => ({type: 'setUniqueGridForEachMonitor', payload: boolean});
    setAllGridColumns: (columns: number | '') => ({type: 'setAllGridColumns', payload: {columns: number | ''}});
    setAllGridRows: (rows: number | '') => ({type: 'setAllGridRows', payload: {rows: number | ''}});
    setGridRows: (monitorId: number, rows: number | '') => ({type: 'setGridRows', payload: {monitorId: number, rows: number | ''}});
    setGridColumns: (monitorId: number, columns: number | '') => ({type: 'setGridColumns', payload: {monitorId: number, columns: number | ''}});
}

export type SubscriptionTiers = 'free' | 'lifetime';

export interface SubscriptionData {
    name: string;
    price: string;
    perks: Array<{ name: string; allowed: boolean }>;
}

export interface SubscriptionTier {
    currentTier: SubscriptionTiers;
    subscriptionData: SubscriptionData
}

//-- Types for Form Templates --//

type FormActions = "add" | "edit";

type FormTypes = "application" | "website" | "systemFunction" | "workspace";

export interface FormTemplateWrapperProps {
    show: boolean,
    handleFormClose: () => void,
    saveButton: React.ReactNode,
    title: string,
    subtitle: string,
    namePlaceholder: string,
    usedCharacters: Array<string>,
    configurationName: string,
    setConfigurationName: (name: string) => void,
    showConfigurationNameError: boolean,
    setShowConfigurationNameError: (show: boolean) => void,
    configurationKeys: Array<string>,
    setConfigurationKeys: (keys: Array<string>) => void,
    showConfigurationKeysError: boolean,
    setShowConfigurationKeysError: (show: boolean) => void,
    configurationKeysInput: string,
    setConfigurationKeysInput: (input: string) => void,
    children: React.ReactNode
    formType: FormTypes
    insideWorkspaceForm?: boolean
    isWorkspaceForm: boolean
}

export interface FormTemplateProps<T> {
    show: boolean;
    closeForm: () => void;
    formAction: FormActions;
    formType: FormTypes;
    title: string;
    subtitle: string;
    namePlaceholder: string;
    usedChars?: Array<string>;
    initialName?: string;
    initialKeys?: Array<string>;
    filePathPlaceholder?: string;
    initialFilePath?: string;
    websiteLinkPlaceholder?: string;
    initialWebsiteLink?: string;
    initialSystemFunction?: string;
    getUsedSystemFunctions?: (initialSystemFunction?: string) => Array<string>;
    initialCloseOverlayAfterFunction?: boolean;
    initialGridPosition?: GridPosition;
    gridConfig?: GridConfig;
    insideWorkspaceForm?: boolean;
    formSubmitAction: (item: T) => void;
}

export interface WorkspaceFormTemplateProps {
    show: boolean;
    closeForm: () => void;
    formAction: FormActions;
    title: string;
    subtitle: string;
    namePlaceholder: string;
    applicationNamePlaceholder: string;
    websiteNamePlaceholder: string;
    filePathPlaceholder: string;
    websiteLinkPlaceholder: string;
    usedChars: Array<string>;
    grids: Grid[];
    initialName?: string;
    initialKeys?: Array<string>;
    initialGridConfig?: GridConfig;
    initialAppsConfig?: WorkSpaceApps;
    formSubmitAction: (item: Omit<Workspace, 'id'>) => void;
}

//-- Types for Large Components --//

export interface OverlayProps {
    handleClose: () => Promise<void>;
    OS: OS;
    monitorId: string | null;
    drawingCancelShortcutKey: string;
}

//-- Types for App Launching --//

export enum LaunchCategory {
  SUCCESS = 0,
  LAUNCH_FAILED = 1,
  WINDOW_NOT_FOUND = 2,
  MOVE_REJECTED = 3,
  ACCESS_DENIED = 4,
  PLATFORM_UNSUPPORTED = 5
}

export interface LaunchResult {
  success: boolean;
  category: LaunchCategory;
  platformReason: string;
  windowId: number;
  processId: number;
}