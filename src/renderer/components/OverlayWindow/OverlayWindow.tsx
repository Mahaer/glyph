import { useEffect, useRef, useState } from 'react';
import { useKeyboardShortcut, useStoredValue } from '../../helpers/util';
import { BrushData, CursorData, ExecutionData, Gestures, Grid, MonitorDisplay, OverlayProps, PredictionData, ThemeData } from '../../../types/types';
import { BRUSH_SHAPE_MAP, CURSOR_MAP } from '../../../constants/layout';
import { applyNativeOrigin, convertArrayToMatrix, convertGridPositionToArray, convertMatrixToScreenMapping, findGestureObjByKey, findObjById, getFlattened2dArray, hexToRgba, squareArray, titleStr } from '../../helpers/helpers';
import { returnDefaultGrid } from '../../../constants/utils';
import './OverlayWindow.css';

export default function OverlayWindow({ handleClose, monitorId, OS, drawingCancelShortcutKey }: OverlayProps) {
    const [brush] = useStoredValue<BrushData>('brush')
    const [cursor] = useStoredValue<CursorData>('cursor')
    const [theme] = useStoredValue<ThemeData>('theme')
    const [gestures] = useStoredValue<Gestures>('gestures')
    const [execution] = useStoredValue<ExecutionData>('execution')
    const [gridEnabled] = useStoredValue<boolean>('grid.enabled')
    const [grids] = useStoredValue<Array<Grid>>('grid.grids')
    const [monitors] = useStoredValue<Array<MonitorDisplay>>('monitors.displays')
    const currentMonitor = findObjById(monitors, Number(monitorId), 'id') 
    const defaultGridSize = returnDefaultGrid((currentMonitor?.size.width || 1) / (currentMonitor?.size.height || 1))
    const [showBrushPreview, setShowBrushPreview] = useState<boolean>(brush.showPreview)
    const [showCursorCoordinates, setShowCursorCoordinates] = useState<boolean>(cursor.showCoordinates)
    const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 })
    const [currentPrediction, setCurrentPrediction] = useState<string>('')
    const [predictionConfidence, setPredictionConfidence] = useState<number>(0)
    const [predictionData, setPredictionData] = useState<PredictionData>({type: null, name: null, apps: null})
    const [showWidget, setShowWidget] = useState<boolean>(true)
    const [showPredictionPopup, setShowPredictionPopup] = useState<boolean>(false) 
    const [showConfidenceThresholdProblemMessage, setShowConfidenceThresholdProblemMessage] = useState<boolean>(false) 
    const [forcePredictionPopupClose, setForcePredictionPopupClose] = useState<boolean>(false) 
    const confirmationResolverRef = useRef<((confirmed: boolean) => void) | null>(null);
    const isDrawing = useRef<boolean>(false)
    const isClosing = useRef(false)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const coordsRef = useRef<HTMLDivElement>(null)
    const currentGrid = findObjById(grids, Number(monitorId), 'monitorId')
    const gridColumns = currentGrid?.columns || defaultGridSize.columns
    const gridRows = currentGrid?.rows || defaultGridSize.rows
    const [gridLayout, setGridLayout] = useState<number[]>(getFlattened2dArray(gridRows, gridColumns));
    const cellWidth = useRef<number>(window.innerWidth / gridColumns);
    const cellHeight = useRef<number>(window.innerHeight / gridRows);

    const getContextForMainCanvas = () => canvasRef.current?.getContext('2d')

    const getPos = (e: React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 }
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = getContextForMainCanvas()
            if (!ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };

    const highlightCells = (pos: { x: number, y: number }) => {
        // Calculate efective radius for the brush based on size and shape
        const baseRadius = brush.size / 2
        let brushRadius: number;
        if (brush.shape === 'Round') {
            brushRadius = baseRadius;
        } else if (brush.shape === 'Square') {
            brushRadius = baseRadius * Math.SQRT2;
        } else { // Miter
            brushRadius = 1;
        }
        // Only check cells in a bounding box around the brush
        const minCol = Math.max(0, Math.floor((pos.x - brushRadius) / cellWidth.current));
        const maxCol = Math.min(gridColumns - 1, Math.floor((pos.x + brushRadius) / cellWidth.current));
        const minRow = Math.max(0, Math.floor((pos.y - brushRadius) / cellHeight.current));
        const maxRow = Math.min(gridRows - 1, Math.floor((pos.y + brushRadius) / cellHeight.current));
        const cellsToHighlight = new Set<number>();
        // Only loop through cells in the bounding box
        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                const i = row * gridColumns + col;
                // Calculate cell bounds
                const cellLeft = col * cellWidth.current;
                const cellTop = row * cellHeight.current;
                const cellRight = cellLeft + cellWidth.current;
                const cellBottom = cellTop + cellHeight.current;
                // Find closest point on rectangle to circle center
                const closestX = Math.max(cellLeft, Math.min(pos.x, cellRight));
                const closestY = Math.max(cellTop, Math.min(pos.y, cellBottom));
                // Check if closest point is within brush radius
                const distance = Math.sqrt(
                    Math.pow(pos.x - closestX, 2) + 
                    Math.pow(pos.y - closestY, 2)
                );
                if (distance <= brushRadius) cellsToHighlight.add(i);
            }
        }
        // Apply highlights
        const newGridLayout = [...gridLayout];
        cellsToHighlight.forEach(index => {
            if (gridLayout[index] !== 1) {
                newGridLayout[index] = 1;
            }
        });
        if (cellsToHighlight.size > 0) setGridLayout(squareArray(newGridLayout, gridColumns));
    }

    function getCanvasAs28x28(canvas: HTMLCanvasElement): Float32Array {
        const ctx = canvas.getContext('2d')!
        const { width, height } = canvas
        const imageData = ctx.getImageData(0, 0, width, height)
        const data = imageData.data
        // Find bounding box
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
        // Divide crop into 20x20 grid, average alpha in each cell (area averaging)
        const gridSize = 20
        const cellW = cropW / gridSize
        const cellH = cropH / gridSize
        const averaged = new Float32Array(gridSize * gridSize)
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const x0 = Math.floor(minX + col * cellW)
                const x1 = Math.floor(minX + (col + 1) * cellW)
                const y0 = Math.floor(minY + row * cellH)
                const y1 = Math.floor(minY + (row + 1) * cellH)
                let sum = 0
                let count = 0
                for (let py = y0; py < y1; py++) {
                    for (let px = x0; px < x1; px++) {
                        sum += data[(py * width + px) * 4 + 3]
                        count++
                    }
                }
                averaged[row * gridSize + col] = count > 0 ? sum / count : 0
            }
        }
        // Normalize to 0-1
        const maxVal = Math.max(...averaged)
        if (maxVal > 0) {
            for (let i = 0; i < averaged.length; i++) {
                averaged[i] = averaged[i] / maxVal
            }
        }
        // Place 20x20 centered in 28x28 with 4px padding each side
        const result = new Float32Array(28 * 28)
        const offsetX = Math.round((28 - gridSize) / 2)
        const offsetY = Math.round((28 - gridSize) / 2)
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const dstIdx = (row + offsetY) * 28 + (col + offsetX)
                result[dstIdx] = averaged[row * gridSize + col]
            }
        }
        return result
    }

    const waitForConfirmation = (): Promise<boolean> => {
        return new Promise((resolve) => {
            confirmationResolverRef.current = resolve;
        });
    };

    const completeFunction = async (prediction: string) => {
        const matrix = convertArrayToMatrix(gridLayout, gridColumns, gridRows)
        const screenMapping = convertMatrixToScreenMapping(matrix, currentGrid?.bounds.width || window.innerWidth, currentGrid?.bounds.height || window.innerHeight)
        const finalMapping = applyNativeOrigin(screenMapping!, currentMonitor?.nativeOrigin.x || 0, currentMonitor?.nativeOrigin.y || 0)
        const gestureObj = findGestureObjByKey(gestures, prediction)
        const gestureType = gestureObj?.type
        
        if(finalMapping.y + finalMapping.height > (currentMonitor?.workAreaSize.height || Infinity)) {
            finalMapping.height = (currentMonitor?.workAreaSize.height || finalMapping.height) - finalMapping.y
        } 

        if(!gestureType && execution.askForConfirmation) { setForcePredictionPopupClose(true) }
        setPredictionData({
            type: gestureType || null,
            name: gestureObj?.name || null,
            apps: gestureType === 'workspace' 
                ? gestureObj?.apps.map(app => ({ type: app.type, name: app.name })) ?? null
                : null
        })
        setShowPredictionPopup(true)

        if (execution.showPopupOnPrediction) {
            if (execution.askForConfirmation) {
                const confirmed = await waitForConfirmation();
                if (!confirmed) {
                    closePredictionPopup();
                    return;
                }
            } else {
                await new Promise(resolve => setTimeout(resolve, execution.popupDuration))
            }
        }

        if((!execution.showPopupOnPrediction && predictionConfidence < execution.minConfidenceThreshold)
        || (execution.askForConfirmation && showConfidenceThresholdProblemMessage)) {
            closePredictionPopup();
            return
        }
        if(!gestureType) {
            if(!execution.askForConfirmation || !execution.showPopupOnPrediction) {closePredictionPopup()}
            return;
        };

        switch(gestureObj.type) {
            case 'application':
                console.log('Launching application with path:', gestureObj.path, 'and mapping:', finalMapping);
                try {
                    await window.electron.launchApp(
                        gestureObj.path,
                        finalMapping.x,
                        finalMapping.y,
                        finalMapping.width,
                        finalMapping.height,
                        true
                    )
                } catch (err: any) {
                    console.error('Failed to launch app:', err)
                }
                break;
            case 'website':
                console.log('Launching website with url:', gestureObj.url, 'and mapping:', finalMapping);
                try {
                    await window.electron.launchApp(
                        gestureObj.url,
                        finalMapping.x,
                        finalMapping.y,
                        finalMapping.width,
                        finalMapping.height,
                        true
                    )
                } catch (err: any) {
                    console.error('Failed to launch app:', err)
                }
                break;
            case 'systemFunction':
                const shouldClose = !!gestureObj.closeOverlayAfterFunction; 
                const funcName = gestureObj.function;
                await window.electron.executeSystemFunction(funcName);
                if (shouldClose) { closeOverlay();}
                break;
            case 'workspace':
                for (const app of gestureObj.apps) {
                    const { rowStart, rowEnd, columnStart, columnEnd } = app.gridPosition;
                    const monitorConfig = findObjById(monitors, app.gridPosition.monitorId, 'id')
                    const gridConfig = findObjById(gestureObj.gridConfig.grids, app.gridPosition.monitorId, 'monitorId') 
                    const appGrid = convertGridPositionToArray(rowStart as number, rowEnd as number, columnStart as number, columnEnd as number, gridConfig?.columns as number, gridConfig?.rows as number)                    
                    const appMatrix = convertArrayToMatrix(appGrid, gridConfig?.columns as number, gridConfig?.rows as number);
                    const appScreenMapping = convertMatrixToScreenMapping(appMatrix, monitorConfig?.bounds.width || window.innerWidth, monitorConfig?.bounds.height || window.innerHeight);
                    const appFinalMapping = applyNativeOrigin(appScreenMapping!, monitorConfig?.nativeOrigin.x || 0, monitorConfig?.nativeOrigin.y || 0);

                    if(appFinalMapping.y + appFinalMapping.height > (monitorConfig?.workAreaSize.height || Infinity)) {
                        appFinalMapping.height = (monitorConfig?.workAreaSize.height || appFinalMapping.height) - appFinalMapping.y
                    } 

                    try {
                        await window.electron.launchApp(
                            app.type === 'application' ? app.path : app.url,
                            appFinalMapping.x,
                            appFinalMapping.y,
                            appFinalMapping.width,
                            appFinalMapping.height,
                            true
                        )
                    } catch (err: any) {
                        console.error('Failed to launch app:', err)
                    }
                };
                break;
            default: break; 
        }
        closePredictionPopup()
    }
 
    const getConfidenceStyle = (confidence: number): string => {
        if (confidence >= 85) return 'confidence-green';
        if (confidence >= 65) return 'confidence-yellow';
        return 'confidence-red';
    }; 

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setShowWidget(false)
        isDrawing.current = true
        if(timeoutRef.current) {
            clearTimeout(timeoutRef.current)
            timeoutRef.current = null
        }
        const ctx = getContextForMainCanvas()
        if (!ctx) return
        ctx.lineWidth = brush.size
        ctx.strokeStyle = brush.color
        ctx.lineCap = BRUSH_SHAPE_MAP.linecap[brush.shape]
        ctx.beginPath()
        const pos = getPos(e)
        ctx.moveTo(pos.x, pos.y)
        highlightCells(pos)
    }

    const handleMouseMove = (e: React.MouseEvent) => {
        setCursorPosition({ x: e.clientX, y: e.clientY })
        if (!isDrawing.current) return
        e.preventDefault()
        e.stopPropagation()
        const ctx = getContextForMainCanvas()
        if (!ctx) return
        const pos = getPos(e)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(pos.x, pos.y)
        highlightCells(pos)
    } 

    const handleMouseUp = (e: React.MouseEvent) => {
        if (!isDrawing.current) return
        e.preventDefault()
        e.stopPropagation()
        isDrawing.current = false
        if(timeoutRef.current) clearTimeout(timeoutRef.current)
        timeoutRef.current = setTimeout(async () => {
            const canvasData = Array.from(getCanvasAs28x28(canvasRef.current!))
            // debugCanvas(new Float32Array(canvasData)) // debug stuff
            const prediction = await window.electron.predictChar(canvasData)
            setCurrentPrediction(prediction.char)
            setPredictionConfidence(prediction.confidence)
            if (prediction.confidence < execution.minConfidenceThreshold) { setShowConfidenceThresholdProblemMessage(true) }
            await completeFunction(prediction.char)
            setShowWidget(true)
            clearCanvas()
            setGridLayout(getFlattened2dArray(gridRows, gridColumns));
        }, execution.delayBeforeAction)
    } 

    const closePredictionPopup = () => {
        setShowPredictionPopup(false)
        setTimeout(() => {
            setShowConfidenceThresholdProblemMessage(false)
            setForcePredictionPopupClose(false)
        }, 300)
    }

    const handleMouseLeave = (e: React.MouseEvent) => {
        handleMouseUp(e)
        if(brush.showPreview) setShowBrushPreview(false)
        if(cursor.showCoordinates) setShowCursorCoordinates(false)
    }

    const handleMouseEnter = () => {
        if(brush.showPreview) setShowBrushPreview(true)
        if(cursor.showCoordinates) setShowCursorCoordinates(true)
    }

    const endDrawingState = (e?: KeyboardEvent) => {
        if (!isDrawing.current) return
        e?.preventDefault()
        e?.stopPropagation()
        isDrawing.current = false
        if(timeoutRef.current) clearTimeout(timeoutRef.current)
        setShowWidget(true)
        clearCanvas()
        setGridLayout(getFlattened2dArray(gridRows, gridColumns));
    }

    const closeOverlay = () => {
        if (isClosing.current) return
        isClosing.current = true
        window.electron.closeAllOverlays()
        document.body.classList.add('closing')
        endDrawingState()
        setTimeout(async () => {await handleClose()}, 400)
    } 

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = canvas.offsetWidth
        canvas.height = canvas.offsetHeight
    }, [])

    useEffect(() => {setShowBrushPreview(brush.showPreview)}, [brush.showPreview])

    useEffect(() => {setShowCursorCoordinates(cursor.showCoordinates)}, [cursor.showCoordinates])

    useEffect(() => {
        const color = theme.accentColor
        document.documentElement.style.setProperty('--accent', color);
        document.documentElement.style.setProperty('--accent-40', hexToRgba(color, 0.4));
        document.documentElement.style.setProperty('--accent-80', hexToRgba(color, 0.8));
        document.documentElement.style.setProperty('--accent-50', hexToRgba(color, 0.5));
        document.documentElement.style.setProperty('--accent-30', hexToRgba(color, 0.3));
    }, [theme.accentColor])

    useEffect(() => {
        document.body.style.backgroundColor = `rgba(0, 0, 0, ${theme.overlay.opacity / 100})`
    }, [theme.overlay.opacity])

    useEffect(() => {
        cellWidth.current = window.innerWidth / gridColumns;
        cellHeight.current = window.innerHeight / gridRows;
        setGridLayout(getFlattened2dArray(gridRows, gridColumns));
    }, [gridRows, gridColumns]);

    useEffect(() => window.electron.ipcRenderer.on('trigger-close', closeOverlay), [])

    useKeyboardShortcut(drawingCancelShortcutKey, endDrawingState, { mod: true }, OS)

    return (
        <div className="overlayWindow">
            {showWidget && <div className="widget">
                <button onClick={closeOverlay}>x</button>
            </div>}
            {execution.showPopupOnPrediction && <div className={`predictionPopup ${showPredictionPopup ? 'visible' : 'hidden'}`}>
                {(execution.visiblePredictionData.showCharacterPrediction || execution.visiblePredictionData.showModelConfidenceLevel) && (<>
                    <div className='predictionHeader'>{execution.visiblePredictionData.showCharacterPrediction
                        ? <>The Model Predicted {currentPrediction}{execution.visiblePredictionData.showModelConfidenceLevel && <> With a Confidence of </>}</>
                        : <>The Confidence of This Prediction is </>
                    }<span className={getConfidenceStyle(predictionConfidence)}>{predictionConfidence}%</span></div>
                    <hr /> 
                </>)}
                <div className="predictionData">
                    {predictionData.type 
                        ? <>
                            <span>
                                {execution.askForConfirmation
                                    ? <>{predictionData.type === 'systemFunction' ? 'Execute' : 'Launch'}</>
                                    : <>{predictionData.type === 'systemFunction' ? 'Executing' : 'Launching'}</>
                                }
                                &nbsp;{(predictionData.type === 'systemFunction' && execution.askForConfirmation) ? 'System Function' : predictionData.type}
                                {execution.askForConfirmation && ':'}&nbsp;{predictionData.name}
                                {!execution.askForConfirmation && '...'}
                            </span>
                            {predictionData.apps && <ul>
                                {predictionData.apps.map((app, index) => (
                                    <li key={index}>{titleStr(app.type)}: {app.name}</li>
                                ))}    
                            </ul>}
                        </>
                        : <span>The predicted character is not mapped to any configured action</span>
                    }
                    {showConfidenceThresholdProblemMessage &&
                        <>{execution.askForConfirmation
                            ? <div className='confidenceWarning box'>WARNING: The confidence level of this prediction is lower than your configured threshold ({execution.minConfidenceThreshold}%). Would you still like to continue with this action?</div>
                            : <div className='confidenceError box'>ERROR: The confidence level of this prediction is lower than your configured threshold ({execution.minConfidenceThreshold}%). This action will not be executed. This popup will be closed shortly.</div>
                        }</>
                    }
                </div>
                {execution.askForConfirmation && <>
                    <hr />
                    <div className='predictionConfirmation'>
                        <button className='secondaryButtonStyle' onClick={() => confirmationResolverRef.current?.(false)}>Cancel{forcePredictionPopupClose && <> and Close Popup</>}</button>
                        {!forcePredictionPopupClose &&
                            <button className='primaryButtonStyle' onClick={() => confirmationResolverRef.current?.(true)}>Confirm</button>
                        }
                    </div>
                </>}
            </div>}
            <div
                className={`gridOverlay ${showPredictionPopup ? 'disabledGridOverlay' : ''}`}
                onMouseDown={!showPredictionPopup ? handleMouseDown : undefined}
                onMouseMove={!showPredictionPopup ? handleMouseMove : undefined}
                onMouseUp={!showPredictionPopup ? handleMouseUp : undefined}
                onMouseLeave={!showPredictionPopup ? handleMouseLeave : undefined}
                onMouseEnter={!showPredictionPopup ? handleMouseEnter : undefined}
            > 
                {gridEnabled && <div 
                    className="overlayGrid"
                    style={{
                        gridTemplateColumns: `repeat(${gridColumns}, 1fr)`,
                        gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                        cursor: CURSOR_MAP[cursor.style]
                    }}  
                >
                    {gridLayout.map((value, index) => (
                        <div 
                            key={index} 
                            className={`gridCell ${value === 1 ? 'selected' : ''} ${showPredictionPopup ? 'disabled' : ''}`}
                        >
                            <div id={`${index}`}></div>
                        </div>
                    ))}
                </div>}
                <canvas ref={canvasRef} className="drawingCanvas"></canvas>
                {(showBrushPreview && !showPredictionPopup) && <div style={{
                    position: 'fixed',
                    top: cursorPosition.y - (brush.shape === 'Flat' ? 0 : brush.size / 2),
                    left: cursorPosition.x - (brush.size / 2),
                    width: brush.size,
                    height: brush.shape === 'Flat' ? 1 : brush.size,
                    borderRadius: BRUSH_SHAPE_MAP.previewBorderRadius[brush.shape],
                    backgroundColor: brush.color,
                }}></div>}
                {(showCursorCoordinates && !showPredictionPopup) && <div 
                    className='cursorCoordinates'
                    style={{
                        top: cursorPosition.y + (brush.size / 2),
                        left: cursorPosition.x + (brush.size / 2) + 4,
                        transform: `translateX(${cursorPosition.x > window.innerWidth - (coordsRef.current?.offsetWidth ?? 100) 
                            ? `calc(-100% - ${brush.size + 8}px)` 
                            : '0'}) translateY(${cursorPosition.y > window.innerHeight - (coordsRef.current?.offsetHeight ?? 30) 
                            ? `calc(-100% - ${brush.size + 8}px)` : '0'})`
                    }}
                    ref={coordsRef}
                >({cursorPosition.x + (currentMonitor?.nativeOrigin.x || 0)}, {cursorPosition.y + (currentMonitor?.nativeOrigin.y || 0)})</div>}
            </div>
        </div>
    );
}