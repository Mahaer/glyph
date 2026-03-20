/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import path from 'path';
import { screen } from 'electron';
import { 
  GET_BLOCKED_EXECUTABLES, 
  GET_DANGEROUS_BASE_PATHS, 
  RESERVED_FILE_NAMES, 
  SUSPICIOUS_PATTERNS, 
  VALID_MAC_EXTS, 
  VALID_WINDOWS_EXTS, 
  WINDOWS_PATH_REGEX 
} from '../constants/paths';
import fs from 'fs';
import { returnDefaultGrid } from '../constants/utils';
import { EMNIST_CHAR_MAP } from '../constants/layout';
import * as ort from 'onnxruntime-node';
import { app } from 'electron';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { LaunchCategory } from '../types/types';
import type { LaunchResult } from '../types/types';

export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

const createMonitorFingerprint = (display: Electron.Display) => {
  // Use stable hardware properties (removed bounds.x and bounds.y)
  return `${display.size.width}x${display.size.height}_${display.scaleFactor}_${display.internal}_${display.rotation || 0}`;
};

const getDefaultGridSize = (display: Electron.Display) => {
  const { width, height } = display.size;
  const aspectRatio = width / height;
  return returnDefaultGrid(aspectRatio);
}; 

const updateMonitorIdReferences = (store: any, oldMonitorId: number, newMonitorId: number) => {
  const gestures = store.get('gestures');
  
  // Add safety check
  if (!gestures || !gestures.workspaces) {
    return;
  }
  
  gestures.workspaces = gestures.workspaces.map((workspace: any) => ({
    ...workspace,
    gridConfig: {
        ...workspace.gridConfig,
        grids: workspace.gridConfig.grids.map((grid: any) => ({
            ...grid,
            monitorId: grid.monitorId === oldMonitorId ? newMonitorId : grid.monitorId
        }))
    },
    apps: workspace.apps.map((app: any) => ({
      ...app,
      gridPosition: {
        ...app.gridPosition,
        monitorId: app.gridPosition.monitorId === oldMonitorId 
          ? newMonitorId 
          : app.gridPosition.monitorId
      }
    }))
  })); 
  
  store.set('gestures', gestures);
};

export const updateMonitorData = (store: any) => {
  const displays = screen.getAllDisplays();
  const primaryDisplayId = screen.getPrimaryDisplay().id;
  
  const monitors = {
    displays: displays.map((display) => ({
      id: display.id,
      bounds: display.bounds,
      size: display.size,
      scaleFactor: display.scaleFactor,
      rotation: display.rotation,
      internal: display.internal,
      primaryDisplay: display.id === primaryDisplayId,
      nativeOrigin: display.nativeOrigin,
      workAreaSize: display.workAreaSize
    })).sort((a, b) => (a.primaryDisplay ? -1 : 1) - (b.primaryDisplay ? -1 : 1)),
    primaryDisplayId,
    lastUpdated: new Date().toISOString(),
  }; 
  
  // Get existing grid data
  const existingGrid = store.get('grid') || { grids: [], enabled: true, setGridForEachMonitor: false };
  const existingGrids = existingGrid.grids || [];
   
  // Sort displays by primary first BEFORE processing
  const sortedDisplays = [...displays].sort((a, b) => 
    (a.id === primaryDisplayId ? -1 : 1) - (b.id === primaryDisplayId ? -1 : 1)
  );
  
  // Get next available ID
  let nextGridId = existingGrids.length > 0 
    ? Math.max(...existingGrids.map((g: any) => g.id)) + 1 
    : 1;
  
  // Process sorted displays
  const grids = sortedDisplays.map((display) => {
    const fingerprint = createMonitorFingerprint(display);
    
    // Try to find existing grid by fingerprint (most reliable)
    const existingByFingerprint = existingGrids.find((g: any) => 
      g.fingerprint === fingerprint
    );
    
    if (existingByFingerprint) {
      const oldMonitorId = existingByFingerprint.monitorId;
      const newMonitorId = display.id;
      
      // If monitor ID changed, update all references
      if (oldMonitorId !== newMonitorId) {
        console.log(`Monitor ID changed: ${oldMonitorId} → ${newMonitorId} (fingerprint: ${fingerprint})`);
        updateMonitorIdReferences(store, oldMonitorId, newMonitorId);
      }
      
      // Return updated grid
      return {
        ...existingByFingerprint, 
        monitorId: newMonitorId,
        bounds: display.bounds,
        fingerprint // Keep fingerprint
      };
    }
    
    // Fallback: try to find by current monitor ID (backward compatibility)
    const existingById = existingGrids.find((g: any) => g.monitorId === display.id);
    if (existingById) {
      // Add fingerprint to existing grid that didn't have one
      return {
        ...existingById, 
        bounds: display.bounds,
        fingerprint
      };
    }
    
    // Create new grid
    const defaultSize = getDefaultGridSize(display);
    console.log(`Creating new grid (id: ${nextGridId}) for display with fingerprint: ${fingerprint}`);
    
    return {
      id: nextGridId++,
      monitorId: display.id,
      fingerprint,
      rows: defaultSize.rows,
      columns: defaultSize.columns,
      bounds: display.bounds,
    };
  });
  
  // Filter out disconnected monitors
  const currentMonitorIds = new Set(displays.map(d => d.id));
  const finalGrids = grids.filter((grid: any) => currentMonitorIds.has(grid.monitorId));
  
  store.set('monitors', monitors);
  store.set('grid', { ...existingGrid, grids: finalGrids });

  // console.log(store.store)
  // console.log('Monitors updated:', monitors);
  // console.log('Grids updated:', { ...existingGrid, grids: finalGrids });
};

const normalizePath = (input: string): string => {
  if (!input) return '';
  const platform = process.platform;
  let p = input.trim();
  if (platform === 'win32') {
    // Windows-specific normalization
    const isUNC = p.startsWith('\\\\') || p.startsWith('//');
    // Convert all forward slashes to backslashes
    p = p.replace(/\//g, '\\');
    // Remove multiple consecutive slashes
    p = p.replace(/\\+/g, '\\');
    // Preserve UNC path prefix
    if (isUNC) {
      p = '\\\\' + p.replace(/^\\+/, '');
    }
    // Normalize drive letter to uppercase
    p = p.replace(/^([a-z]):/, (m, drive) => drive.toUpperCase() + ':');
  } else {
    // Unix-like systems (macOS, Linux)
    // Convert backslashes to forward slashes (in case user copied from Windows)
    p = p.replace(/\\/g, '/');
    // Remove multiple consecutive slashes (but preserve leading slash)
    p = p.replace(/\/+/g, '/');
    // Ensure absolute paths start with /
    if (!p.startsWith('/') && !p.startsWith('~')) {
      // Don't auto-fix relative paths, let validation catch it
    }
    // Handle ~ expansion for home directory
    if (p.startsWith('~/')) {
      const homeDir = process.env.HOME || process.env.USERPROFILE || '';
      p = path.join(homeDir, p.slice(2));
    }
  }
  return p;
};

export const validateExecutablePath = (  
  filePath: string,
  options: {
  allowRelativePaths?: boolean;
  allowedDirectories?: string[];
  maxPathLength?: number;
  strictMode?: boolean;
} = {}
): {
  valid: boolean;
  message?: string;
  normalizedPath?: string;
} => {
  const {
    allowRelativePaths = false,
    allowedDirectories = [],
    maxPathLength = 32767, // Windows extended path limit
    strictMode = false, // If true, applies stricter validation
  } = options;
  // Basic input validation
  if (!filePath || typeof filePath !== 'string') {
    return { valid: false, message: 'Path must be a non-empty string' };
  }
  const trimmedPath = filePath.trim();
  if (trimmedPath !== filePath) {
    return { valid: false, message: 'Path contains leading/trailing whitespace' };
  }
  // Normalize path format based on platform
  const normalizedInput = normalizePath(trimmedPath);
  if (trimmedPath.length > maxPathLength) {
    return { valid: false, message: `Path exceeds maximum length of ${maxPathLength}` };
  }
  // Detect platform
  const platform = process.platform;
  const isWindows = platform === 'win32';
  const isMac = platform === 'darwin';
  const isLinux = platform === 'linux';
  // Normalize and resolve path
  let normalizedPath: string;
  let resolvedPath: string;
  try {
    normalizedPath = path.normalize(trimmedPath);
    resolvedPath = path.resolve(normalizedPath);
  } catch (error) {
    return { valid: false, message: 'Invalid path format' };
  }
  // Check for path traversal attempts
  if (normalizedPath.includes('..')) {
    return { valid: false, message: 'Path traversal detected (..)' };
  }
  // Null byte injection check
  if (trimmedPath.includes('\0')) {
    return { valid: false, message: 'Invalid character detected (null byte)' };
  }
  // Validate absolute path requirement
  if (!allowRelativePaths && !path.isAbsolute(resolvedPath)) {
    return { valid: false, message: 'Path must be absolute' };
  }
  // Platform-specific path format validation
  if (isWindows) {
    // Windows path validation
    if (!WINDOWS_PATH_REGEX.test(trimmedPath)) {
      return { valid: false, message: 'Invalid Windows path format' };
    }
    // Check for reserved filenames
    const fileName = path.basename(resolvedPath, path.extname(resolvedPath));
    if (RESERVED_FILE_NAMES.includes(fileName.toUpperCase())) {
      return { valid: false, message: 'Path uses a reserved Windows device name' };
    }
  } else {
    // Unix-like path validation (macOS, Linux)
    if (trimmedPath.includes('\0')) {
      return { valid: false, message: 'Invalid character in path' };
    }
  }
  // Validate file extension
  const ext = path.extname(resolvedPath).toLowerCase();
  if (isWindows) {
    if (!VALID_WINDOWS_EXTS.includes(ext)) {
      return { 
        valid: false, 
        message: `Invalid Windows executable extension. Expected: ${VALID_WINDOWS_EXTS.join(', ')}` 
      };
    }
  } else if (isMac) {
    // macOS can have various extensions or none
    // More lenient on macOS - just warn if unusual
    if (!VALID_MAC_EXTS.includes(ext) && ext !== '') {
      console.warn(`Unusual executable extension on macOS: ${ext}`);
    }
  }
  // Linux executables often have no extension, so we don't validate extension there
  // Check if file exists
  if (!fs.existsSync(resolvedPath)) {
    return { valid: false, message: 'File does not exist at this path' };
  }
  // Check if it's actually a file and get stats
  let stats: fs.Stats;
  try {
    stats = fs.statSync(resolvedPath);
    if (!stats.isFile()) {
      return { valid: false, message: 'Path must point to a file, not a directory' };
    }
  } catch (error) {
    return { valid: false, message: 'Cannot access file (permission denied or file locked)' };
  }
  // Validate file size
  if (stats.size === 0) {
    return { valid: false, message: 'File appears to be empty or corrupted' };
  }
  
  if (strictMode && stats.size < 1024) {
    return { valid: false, message: 'File is too small to be a valid executable' };
  }
  // Unix-like systems: check executable permission
  if (!isWindows) {
    try {
      fs.accessSync(resolvedPath, fs.constants.X_OK);
    } catch (error) {
      return { valid: false, message: 'File is not executable (missing execute permission)' };
    }
  }
  // Check against allowed directories if specified
  if (allowedDirectories.length > 0) {
    const isInAllowedDir = allowedDirectories.some(allowedDir => {
      const resolvedAllowed = path.resolve(allowedDir);
      return resolvedPath.startsWith(resolvedAllowed);
    });
    
    if (!isInAllowedDir) {
      return { valid: false, message: 'Path is not in an allowed directory' };
    }
  }
  // Security checks: Block dangerous system directories
  const normalizedLower = resolvedPath.toLowerCase().replace(/\\/g, '/');
  const dangerousBasePaths = GET_DANGEROUS_BASE_PATHS(isWindows, isMac);
  const isDangerousPath = dangerousBasePaths.some(dangerous => 
    normalizedLower.startsWith(dangerous)
  );
  if (isDangerousPath) {
    return { valid: false, message: 'Cannot select executables from system directories' };
  }
  // Block dangerous executables by filename
  const fileName = path.basename(normalizedLower);

  const blockedExecutables = GET_BLOCKED_EXECUTABLES(isWindows, isMac, isLinux);
  if (blockedExecutables.includes(fileName)) {
    return { valid: false, message: 'This system executable is not allowed for security reasons' };
  }
  // Additional security: Check for suspicious patterns in path
  const suspiciousPatterns = SUSPICIOUS_PATTERNS
  const hasSuspiciousPattern = suspiciousPatterns.some(pattern => 
    pattern.test(resolvedPath)
  );
  if (hasSuspiciousPattern && strictMode) {
    console.warn(`Potentially risky location detected: ${resolvedPath}`);
    return { valid: false, message: 'Executables from temporary/download folders are not allowed in strict mode' };
  }
  return {
    valid: true,
    normalizedPath: resolvedPath,
  };
};

let session: ort.InferenceSession | null = null;

export async function predictDrawnChar(input: Float32Array): Promise<{ char: string, confidence: number }> {
    if (!session) session = await ort.InferenceSession.create(
        path.join(app.getAppPath(), 'assets', 'model', 'model.onnx'),
        { executionProviders: ['cpu'] }
    )
    const tensor = new ort.Tensor('float32', input, [1, 28, 28, 1])
    const results = await session.run({ input_1: tensor })
    const output = Array.from(results.dense_1.data as Float32Array)

    const maxLogit = Math.max(...output)
    const expValues = output.map(v => Math.exp(v - maxLogit))
    const sumExp = expValues.reduce((a, b) => a + b, 0)
    const probabilities = expValues.map(v => v / sumExp)

    const maxIdx = probabilities.indexOf(Math.max(...probabilities))
 
    return {
        char: EMNIST_CHAR_MAP[maxIdx],
        confidence: Math.round(probabilities[maxIdx] * 10000) / 100
    }
}

const execFileAsync = promisify(execFile);

export async function launchApp(
  targetPath: string, x: number, y: number, w: number, h: number, reuseBrowser: boolean = false
): Promise<LaunchResult> {
  const isProd = app.isPackaged;
  
  let binName = 'window_manager';
  if (process.platform === 'win32') binName = 'window_manager.exe';
  else if (process.platform === 'darwin') binName = 'window_manager_mac'; // doesnt really exist yet but the path is there for now

  const exePath = isProd
    ? path.join(process.resourcesPath, 'assets', 'cpp', 'window', binName)
    : path.join(app.getAppPath(), 'assets', 'cpp', 'window', binName);

  const args = [targetPath, x.toString(), y.toString(), w.toString(), h.toString()];
  if (reuseBrowser) {
    args.unshift('--reuse-browser'); // Inject the flag safely
  }

  try {
    const { stdout } = await execFileAsync(exePath, args, { timeout: 15000 }); 
    const lastLine = stdout.trim().split('\n').pop() || '';
    
    try {
      return JSON.parse(lastLine) as LaunchResult;
    } catch (parseError) {
      return {
        success: false,
        category: LaunchCategory.LAUNCH_FAILED,
        platformReason: `Failed to parse sidecar output. Raw output: ${lastLine}`,
        windowId: 0,
        processId: 0
      };
    }
     
  } catch (error: any) {
    let reason = `Sidecar execution failed: ${error.message || 'Unknown error'}`;
    if (error.killed) {
      reason = 'Sidecar execution timed out after 15 seconds. Killed to prevent deadlock.';
    }

    return {
      success: false,
      category: LaunchCategory.LAUNCH_FAILED,
      platformReason: reason,
      windowId: 0,
      processId: 0
    };
  }
}

export async function executeSystemFunction(command: string): Promise<boolean> {
  const isProd = app.isPackaged;
  // For now this works for windows, but when the different types are compiled add them here
  const binPath = isProd
    ? path.join(process.resourcesPath, 'assets', 'cpp', 'system', 'system_controls.exe')
    : path.join(app.getAppPath(), 'assets', 'cpp', 'system', 'system_controls.exe');

  try {
    // We only need to pass the command string as an argument
    await execFileAsync(binPath, [command], { timeout: 5000 });
    return true; // Command executed successfully
  } catch (error) {
    console.error(`System Command Failed [${command}]:`, error);
    return false;
  }
}