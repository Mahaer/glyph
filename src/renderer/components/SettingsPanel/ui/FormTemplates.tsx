import { useRef, useState, useEffect, useMemo, useReducer, Fragment } from "react"
import { EMNIST_CHARS, SYSTEM_FUNCTIONS } from "../../../../constants/layout"
import { 
    normalizeWebsiteUrl, 
    sortKeys, 
    subtractArrays, 
    validateWebsiteUrl, 
} from "../../../helpers/helpers";
import type {
    GridBounds,
    GridConfig,
    GridPosition,
    GridPositionField,
    Grid,
    MonitorDisplay,
    WorkspaceApplication,
    WorkspaceWebsite,
    WorkSpaceApps,
    FormTemplateWrapperProps,
    FormTemplateProps,
    WorkspaceFormTemplateProps
} from "../../../../types/types"
import { GridConfigPanel, GridInput, MonitorGridUI } from "./UIComponents";
import { useStoredValue } from "../../../helpers/util";

function FormTemplateWrapper({ 
    show, handleFormClose, saveButton, title, subtitle, namePlaceholder, usedCharacters,
    configurationName, setConfigurationName, showConfigurationNameError, setShowConfigurationNameError,
    configurationKeys, setConfigurationKeys, showConfigurationKeysError, setShowConfigurationKeysError,
    configurationKeysInput, setConfigurationKeysInput, children, formType, insideWorkspaceForm,
    isWorkspaceForm
}: FormTemplateWrapperProps) {
    const [showCharPicker, setShowCharPicker] = useState<boolean>(false);
    const configurationKeyInputRef = useRef<HTMLInputElement | null>(null);
    
    const handleConfigurationNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setConfigurationName(e.target.value)
        if(showConfigurationNameError) setShowConfigurationNameError(false);
    }
    const addConfigurationKey = (key: string) => {
        setConfigurationKeys([...configurationKeys, key])
        if(showConfigurationKeysError) setShowConfigurationKeysError(false);
    }
    const handleConfigurationKeysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        if (!raw || raw.length !== 1) return;
        const char = raw;
        const upper = char.toUpperCase();
        const isValid = EMNIST_CHARS.includes(char) || EMNIST_CHARS.includes(upper);
        if (!isValid) return;
        const validChar = EMNIST_CHARS.includes(char) ? char : upper; 
        if (configurationKeys.includes(validChar)) return;
        if (usedCharacters?.includes(validChar)) return;
        addConfigurationKey(validChar);
        setConfigurationKeysInput('');
    }
    const handleConfigurationKeysKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if(e.key === 'Backspace' && configurationKeysInput === '') handleRemoveConfigurationKey(configurationKeys[configurationKeys.length - 1])
    }
    const handleRemoveConfigurationKey = (keyToRemove: string) => {
        setConfigurationKeys(configurationKeys.filter(key => key !== keyToRemove))
    }
    const handleCharPickerButtonMouseDown = (e: React.MouseEvent, char: string) => {
        if([...configurationKeys, ...usedCharacters].includes(char)) return;
        e.preventDefault();
        const onMouseUp = () => {
            addConfigurationKey(char)
            configurationKeyInputRef?.current?.blur()
            document.removeEventListener('mouseup', onMouseUp)
        }
        document.addEventListener('mouseup', onMouseUp)
    }

    if (isWorkspaceForm) {
        return (
            <div className={`formTemplate ${show ? 'active' : ''} ${formType === 'systemFunction' && !isWorkspaceForm ? 'showOverflow': ''}`}>
                <h2>{title}</h2>
                <p className="subtitle">{subtitle}</p>
                <div className="workspacePanel">
                    <h2>1. Basic Info</h2>
                    <p className="subtitle">Provide metadata for this workspace</p>
                    <div className="formGroup">
                        <label>Name</label>
                        <input
                            type="text"
                            className={`formTemplateDefaultInput ${showConfigurationNameError ? 'error' : ''}`}
                            maxLength={50}
                            placeholder={showConfigurationNameError ? 'Name is required' : namePlaceholder}
                            autoComplete="off"
                            autoCapitalize="false"
                            autoCorrect="off"
                            spellCheck="false"
                            value={configurationName || ''}
                            onChange={handleConfigurationNameChange}
                        />
                        <div className="helperText">{configurationName?.length || 0}/50 characters</div>
                    </div>
                    {!insideWorkspaceForm && <div className="formGroup">
                        <label>Activation Key/s</label>
                        <div className="tagInputContainer">
                            <div 
                                className={`tagInputWrapper ${showConfigurationKeysError ? 'error' : ''}`}
                                style={{ paddingLeft: configurationKeys.length === 0 ? '' : '12px' }}
                            >
                                <div className="tagsContainer">
                                    {configurationKeys.map((key) => (
                                        <div className="selectedTag" key={key}>
                                            {key}
                                            <button onClick={() => handleRemoveConfigurationKey(key)}>&times;</button>
                                        </div>
                                    ))}
                                </div>
                                <input
                                    type="text"
                                    maxLength={1}
                                    value={configurationKeysInput}
                                    placeholder="Type a character..."
                                    autoComplete="off"
                                    autoCapitalize="off"
                                    autoCorrect="off"
                                    spellCheck='false'
                                    ref={configurationKeyInputRef}
                                    onFocus={() => setShowCharPicker(true)}
                                    onBlur={() => setShowCharPicker(false)}
                                    onChange={handleConfigurationKeysChange}
                                    onKeyDown={handleConfigurationKeysKeyDown}
                                />
                            </div>
                            {showCharPicker && (
                                <div className="charPicker" onMouseDown={(e) => e.preventDefault()}>
                                    <div>Click to Add Character</div>
                                    <div className="charGrid">
                                        {EMNIST_CHARS.map((char) => (
                                            <button
                                                key={char}
                                                className={`${[...configurationKeys, ...usedCharacters].includes(char) ? 'disabled' : ''}`}
                                                onMouseDown={(e) => handleCharPickerButtonMouseDown(e, char)}
                                            >{char}</button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="helperText">Character/s that will trigger this application</div>
                    </div>}
                </div>
                <hr className='workspacePanelSeparator'/>
                {children}
                <div className="formActions">
                    <button className="secondaryButtonStyle" onClick={handleFormClose}>Cancel</button>
                    {saveButton}
                </div>
            </div>
        )
    }

    return (
        <div className={`formTemplate ${show ? 'active' : ''} ${formType === 'systemFunction' && !isWorkspaceForm ? 'showOverflow': ''}`}>
            <h2>{title}</h2>
            <p className="subtitle">{subtitle}</p>
            <div className="formGroup">
                <label>Name</label>
                <input
                    type="text"
                    className={`formTemplateDefaultInput ${showConfigurationNameError ? 'error' : ''}`}
                    maxLength={50}
                    placeholder={showConfigurationNameError ? 'Name is required' : namePlaceholder}
                    autoComplete="off"
                    autoCapitalize="false"
                    autoCorrect="off"
                    spellCheck="false"
                    value={configurationName || ''}
                    onChange={handleConfigurationNameChange}
                />
                <div className="helperText">{configurationName?.length || 0}/50 characters</div>
            </div>
            {!insideWorkspaceForm && <div className="formGroup">
                <label>Activation Key/s</label>
                <div className="tagInputContainer">
                    <div 
                        className={`tagInputWrapper ${showConfigurationKeysError ? 'error' : ''}`}
                        style={{ paddingLeft: configurationKeys.length === 0 ? '' : '12px' }}
                    >
                        <div className="tagsContainer">
                            {configurationKeys.map((key) => (
                                <div className="selectedTag" key={key}>
                                    {key}
                                    <button onClick={() => handleRemoveConfigurationKey(key)}>&times;</button>
                                </div>
                            ))}
                        </div>
                        <input
                            type="text"
                            maxLength={1}
                            value={configurationKeysInput}
                            placeholder="Type a character..."
                            autoComplete="off"
                            autoCapitalize="off"
                            autoCorrect="off"
                            spellCheck='false'
                            ref={configurationKeyInputRef}
                            onFocus={() => setShowCharPicker(true)}
                            onBlur={() => setShowCharPicker(false)}
                            onChange={handleConfigurationKeysChange}
                            onKeyDown={handleConfigurationKeysKeyDown}
                        />
                    </div>
                    {showCharPicker && (
                        <div className="charPicker" onMouseDown={(e) => e.preventDefault()}>
                            <div>Click to Add Character</div>
                            <div className="charGrid">
                                {EMNIST_CHARS.map((char) => (
                                    <button
                                        key={char}
                                        className={`${[...configurationKeys, ...usedCharacters].includes(char) ? 'disabled' : ''}`}
                                        onMouseDown={(e) => handleCharPickerButtonMouseDown(e, char)}
                                    >{char}</button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                <div className="helperText">Character/s that will trigger this application</div>
            </div>}
            {children}
            <div className="formActions">
                <button className="secondaryButtonStyle" onClick={handleFormClose}>Cancel</button>
                {saveButton}
            </div>
        </div>
    )
}

const gridPositionActions = {
    setAll: (payload: GridPosition) => ({type: 'setAll', payload} as const),
    setId: (id: number) => ({type: 'setId', payload: id} as const),
    setMonitorId: (monitorId: number) => ({type: 'setMonitorId', payload: monitorId} as const),
    setFingerprint: (fingerprint: string) => ({type: 'setFingerprint', payload: fingerprint} as const),
    setRowStart: (rowStart: number | '') => ({type: 'setRowStart', payload: rowStart} as const),
    setRowEnd: (rowEnd: number | '') => ({type: 'setRowEnd', payload: rowEnd} as const),
    setColumnStart: (columnStart: number | '') => ({type: 'setColumnStart', payload: columnStart} as const),
    setColumnEnd: (columnEnd: number | '') => ({type: 'setColumnEnd', payload: columnEnd} as const),
}

const gridPositionReducer = (state: GridPosition, action: { type: string, payload: any }): GridPosition => {
    switch(action.type){
        case 'setAll':
            return action.payload;
        case 'setId':
            return {...state, id: action.payload};
        case 'setMonitorId':
            return {...state, monitorId: action.payload};
        case 'setFingerprint':
            return {...state, fingerprint: action.payload};
        case 'setRowStart':
            return {...state, rowStart: action.payload};
        case 'setRowEnd':
            return {...state, rowEnd: action.payload};
        case 'setColumnStart':
            return {...state, columnStart: action.payload};
        case 'setColumnEnd':
            return {...state, columnEnd: action.payload};
        default:
            return state;
    }
}

export function FormTemplate<T>({ 
    show, closeForm, formAction, formType, title, subtitle, 
    namePlaceholder, usedChars,initialName, initialKeys, filePathPlaceholder,
    initialFilePath, websiteLinkPlaceholder, initialWebsiteLink, initialSystemFunction, 
    getUsedSystemFunctions, initialCloseOverlayAfterFunction, initialGridPosition, 
    gridConfig, insideWorkspaceForm, formSubmitAction
}: FormTemplateProps<T>) {
    const [configurationName, setConfigurationName] = useState<string>(initialName || '');
    const [showConfigurationNameError, setShowConfigurationNameError] = useState<boolean>(false);
    const [configurationKeys, setConfigurationKeys] = useState<Array<string>>(initialKeys || []);
    const [showConfigurationKeysError, setShowConfigurationKeysError] = useState<boolean>(false);
    const [configurationKeysInput, setConfigurationKeysInput] = useState<string>('');
    let usedCharacters = usedChars || []
    if(initialKeys) usedCharacters = subtractArrays(usedChars || [], initialKeys);

    const [applicationFilePath, setApplicationFilePath] = useState<string>(initialFilePath || '');
    const [showApplicationFilePathError, setShowApplicationFilePathError] = useState<boolean>(false);
    const [applicationFilePathErrorMessage, setApplicationFilePathErrorMessage] = useState<string>('');
    const hiddenApplicationErrorMessage = useRef<string>('');
    
    const handleApplicationFilePathChange = (e: React.ChangeEvent<HTMLInputElement> | {target: {value: string}}) => {
        setApplicationFilePath(e.target.value)
        if(showApplicationFilePathError) {
            setShowApplicationFilePathError(false)
            setApplicationFilePathErrorMessage('')
            hiddenApplicationErrorMessage.current = '';
        };
    }
    const handleApplicationFileSelection = async () => {
        const filePath = await window.electron.openFileDialog();
        if (filePath) {
            handleApplicationFilePathChange({ target: { value: filePath } });
        }
    }
    const handleApplicationFilePathFocus = () => {
        if(showApplicationFilePathError){
            hiddenApplicationErrorMessage.current = applicationFilePathErrorMessage;
            setApplicationFilePathErrorMessage('')
        };
    }
    const handleApplicationFilePathBlur = () => {
        if(showApplicationFilePathError) {
            setApplicationFilePathErrorMessage(hiddenApplicationErrorMessage.current);
        } else if(hiddenApplicationErrorMessage.current !== '') {
            hiddenApplicationErrorMessage.current = '';
        }
    }

    const [websiteURL, setWebsiteURL] = useState<string>(initialWebsiteLink || '');
    const [showWebsiteURLError, setShowWebsiteURLError] = useState<boolean>(false);
    const [websiteURLErrorMessage, setWebsiteURLErrorMessage] = useState<string>('');
    const hiddenWebsiteErrorMessage = useRef<string>('');

    const handleWebsiteURLChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setWebsiteURL(e.target.value)
        if(showWebsiteURLError) {
            setShowWebsiteURLError(false)
            setWebsiteURLErrorMessage('')
            hiddenWebsiteErrorMessage.current = '';
        }
    }
    const handleWebsiteURLFocus = () => {
        if(showWebsiteURLError){
            hiddenWebsiteErrorMessage.current = websiteURLErrorMessage;
            setWebsiteURLErrorMessage('')
        }
    }
    const handleWebsiteURLBlur = () => {
        if(showWebsiteURLError) {
            setWebsiteURLErrorMessage(hiddenWebsiteErrorMessage.current);
        } else if(hiddenWebsiteErrorMessage.current !== '') {
            hiddenWebsiteErrorMessage.current = '';
        }
    }

    const [showSystemFunctionDropdown, setShowSystemFunctionDropdown] = useState<boolean>(false);
    const [selectedSystemFunction, setSelectedSystemFunction] = useState<string>(initialSystemFunction?.split(' – ')[0] || '');
    const [showSystemFunctionError, setShowSystemFunctionError] = useState<boolean>(false);
    const [closeOverlayAfterFunction, setCloseOverlayAfterFunction] = useState<boolean>(initialCloseOverlayAfterFunction ?? true);
    const usedSystemFunctions = useMemo(() => getUsedSystemFunctions?.(initialSystemFunction) ?? [], [getUsedSystemFunctions, initialSystemFunction]);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    const handleDropdownOptionClick = (funcName: string, funcDetails: { description: string }) => {
        if([...usedSystemFunctions, selectedSystemFunction.split(' – ')[0]].includes(funcName)) return;
        setSelectedSystemFunction(`${funcName} – ${funcDetails.description}`);
        setShowSystemFunctionDropdown(false);
        if(showSystemFunctionError) setShowSystemFunctionError(false);
    }

    const [openMonitorSelectionDropdown, setOpenMonitorSelectionDropdown] = useState<boolean>(false);
    const monitorDropdownRef = useRef<HTMLDivElement | null>(null);

    const initialGridPositionState: GridPosition = initialGridPosition || {
        id: 1,
        monitorId: gridConfig?.grids[0]?.monitorId || 1,
        fingerprint: gridConfig?.grids[0]?.fingerprint || '',
        rowStart: 1,
        rowEnd: 1,
        columnStart: 1,
        columnEnd: 1,
    };
    const [gridPositionState, gridPositionDispatch] = useReducer(gridPositionReducer, initialGridPositionState);
    const handleGridPositionMonitorChange = (gridId: number) => {
        const selectedGrid = gridConfig?.grids.find(grid => grid.id === gridId);
        gridPositionDispatch(gridPositionActions.setId(gridId));
        gridPositionDispatch(gridPositionActions.setMonitorId(selectedGrid?.monitorId || 1));
        gridPositionDispatch(gridPositionActions.setFingerprint(selectedGrid?.fingerprint || ''));
        
        const maxRows = selectedGrid?.rows || 1;
        const maxColumns = selectedGrid?.columns || 1;
        
        if((gridPositionState.rowStart || 1) > maxRows) {
            gridPositionDispatch(gridPositionActions.setRowStart(maxRows));
        }
        if((gridPositionState.rowEnd || 1) > maxRows) {
            gridPositionDispatch(gridPositionActions.setRowEnd(maxRows));
        }
        if((gridPositionState.columnStart || 1) > maxColumns) {
            gridPositionDispatch(gridPositionActions.setColumnStart(maxColumns));
        }
        if((gridPositionState.columnEnd || 1) > maxColumns) {
            gridPositionDispatch(gridPositionActions.setColumnEnd(maxColumns));
        }
        setOpenMonitorSelectionDropdown(false);
    };
    const handleGridPositionChange = (e: React.ChangeEvent<HTMLInputElement>, field: GridPositionField) => {
        let initialValue: string = e.target.value;
        if (initialValue === '') {
            const action = {
                rowStart: gridPositionActions.setRowStart,
                rowEnd: gridPositionActions.setRowEnd,
                columnStart: gridPositionActions.setColumnStart,
                columnEnd: gridPositionActions.setColumnEnd,
            }[field];
            
            gridPositionDispatch(action(''));
            return;
        }
        // After this point, we know value is not empty, so work with numbers only
        let numValue = Number(initialValue);
        const isRow = field === 'rowStart' || field === 'rowEnd';
        const isStart = field === 'rowStart' || field === 'columnStart';
        // Get max value
        const currentGrid = gridConfig?.grids?.find(g => g.id === gridPositionState.id);
        const maxValue = isRow 
            ? currentGrid?.rows
            : currentGrid?.columns;
        // Clamp value
        if (numValue < 1) {
            numValue = 1;
        }
        // Only clamp to max if max exists and is a number
        if (maxValue) {
            const max = Number(maxValue);
            if (numValue > max) {
                numValue = max;
            }
        }
        // Auto-adjust opposite boundary
        if (isStart) {
            // If start > end, move end
            const currentEnd = isRow ? gridPositionState.rowEnd : gridPositionState.columnEnd;
            if (numValue > Number(currentEnd)) {
                const endAction = isRow 
                    ? gridPositionActions.setRowEnd 
                    : gridPositionActions.setColumnEnd;
                gridPositionDispatch(endAction(numValue));
            }
        } else {
            // If end < start, move start
            const currentStart = isRow ? gridPositionState.rowStart : gridPositionState.columnStart;
            if (numValue < Number(currentStart)) {
                const startAction = isRow 
                    ? gridPositionActions.setRowStart 
                    : gridPositionActions.setColumnStart;
                gridPositionDispatch(startAction(numValue));
            }
        }
        // Set the main value
        const action = {
            rowStart: gridPositionActions.setRowStart,
            rowEnd: gridPositionActions.setRowEnd,
            columnStart: gridPositionActions.setColumnStart,
            columnEnd: gridPositionActions.setColumnEnd,
        }[field];
        gridPositionDispatch(action(numValue));
    };
    const handleGridPositionBlur = (e: React.ChangeEvent<HTMLInputElement>, field: GridPositionField) => {
        const value = e.target.value
        const numValue: number = Number(value);
        const minValues: Record<GridPositionField, number> = {
            rowStart: 1,
            rowEnd: 1,
            columnStart: gridPositionState.rowStart || 1,
            columnEnd: gridPositionState.columnStart || 1,
        }
        const actions = {
            rowStart: gridPositionActions.setRowStart,
            rowEnd: gridPositionActions.setRowEnd,
            columnStart: gridPositionActions.setColumnStart,
            columnEnd: gridPositionActions.setColumnEnd,
        }
        if (value === '' || numValue < minValues[field]) {
            gridPositionDispatch(actions[field](minValues[field]));
        }
    };

    const selectedGrid = gridConfig?.grids?.[gridPositionState.id - 1];
    const selectedGridRows = selectedGrid?.rows || 1
    const selectedGridColumns = selectedGrid?.columns || 1
 
    const handleFormClose = () => {
        closeForm();
        setTimeout(() => {
            setConfigurationName('');
            setShowConfigurationNameError(false);
            setConfigurationKeys([]);
            setShowConfigurationKeysError(false);
            setConfigurationKeysInput('');
            if(formType === 'application'){
                setApplicationFilePath('');
                setShowApplicationFilePathError(false);
                setApplicationFilePathErrorMessage('');
                hiddenApplicationErrorMessage.current = '';
            }
            if(formType === 'website'){
                setWebsiteURL('');
                setShowWebsiteURLError(false);
                setWebsiteURLErrorMessage('');
                hiddenWebsiteErrorMessage.current = '';
            }
            if(formType === 'systemFunction'){
                setSelectedSystemFunction('');
                setShowSystemFunctionError(false);
                setCloseOverlayAfterFunction(true);
            }
        }, 150)
    }

    const handleSave = async () => {
        let returnAfterChecks = false
        if(configurationName.trim() === '') {
            setShowConfigurationNameError(true);
            returnAfterChecks = true;
        }
        if(
            (!insideWorkspaceForm) &&
            (!configurationKeys || configurationKeys.length === 0)
        ) {
            setShowConfigurationKeysError(true);
            returnAfterChecks = true;
        }
        if(formType === 'application'){
            const pathValidation = await window.electron.validateFilePath(applicationFilePath);
            if(!pathValidation.valid) {
                setShowApplicationFilePathError(true);
                setApplicationFilePathErrorMessage(pathValidation.message);
                returnAfterChecks = true;
            }
        }
        if(formType === 'website'){
            const websiteValidation = validateWebsiteUrl(websiteURL);
            if(!websiteValidation.valid) {
                setShowWebsiteURLError(true);
                setWebsiteURLErrorMessage(websiteValidation.message || 'Invalid Website URL');
                returnAfterChecks = true;
            }
        }
        if(formType === 'systemFunction'){
            if(selectedSystemFunction === '') {
                setShowSystemFunctionError(true);
                returnAfterChecks = true;
            }
        }
        if(returnAfterChecks) return;
        switch(formType){
            case 'application':
                if(!insideWorkspaceForm){
                    formSubmitAction({
                        name: configurationName,
                        type: 'application',
                        key: sortKeys(configurationKeys),
                        path: applicationFilePath,
                    } as unknown as T);
                } else {
                    formSubmitAction({
                        name: configurationName,
                        type: 'application',
                        path: applicationFilePath,
                        gridPosition: gridPositionState,
                    } as unknown as T);
                }
                break;
            case 'website':
                if(!insideWorkspaceForm){
                    formSubmitAction({
                        name: configurationName,
                        type: 'website',
                        key: sortKeys(configurationKeys),
                        url: normalizeWebsiteUrl(websiteURL),
                    } as unknown as T)
                } else {
                    formSubmitAction({
                        name: configurationName,
                        type: 'website',
                        url: normalizeWebsiteUrl(websiteURL),
                        gridPosition: gridPositionState,
                    } as unknown as T)
                }
                break;
            case 'systemFunction':
                formSubmitAction({
                    name: configurationName,
                    type: 'systemFunction',
                    key: sortKeys(configurationKeys),
                    function: selectedSystemFunction,
                    closeOverlayAfterFunction: closeOverlayAfterFunction,
                } as unknown as T); 
                break;
            default: break;
        }
        handleFormClose();
    }

    useEffect(() => {
        if(show) return;
        handleFormClose();
    }, [show])

    useEffect(() => {
        gridPositionDispatch(gridPositionActions.setMonitorId(gridConfig?.grids[0]?.monitorId || 1));
        gridPositionDispatch(gridPositionActions.setFingerprint(gridConfig?.grids[0]?.fingerprint || ''));
    }, [gridConfig])

    useEffect(() => {
        if(formAction === 'add') return;
        if(show) {
            setConfigurationName(initialName || '');
            setConfigurationKeys(initialKeys || []);
            if(formType === 'application'){
                setApplicationFilePath(initialFilePath || '');
            }
            if(formType === 'website'){
                setWebsiteURL(initialWebsiteLink || '');
            }
            if(formType === 'systemFunction'){
                setSelectedSystemFunction(initialSystemFunction?.split(' – ')[0] || '');
                setCloseOverlayAfterFunction(initialCloseOverlayAfterFunction ?? true);
            }
        }
    }, [
        show, formAction, formType, initialName, initialKeys, initialFilePath,
        initialWebsiteLink, initialSystemFunction, initialCloseOverlayAfterFunction
    ])

    useEffect(() => {
        if (!insideWorkspaceForm) return;
        if (!monitorDropdownRef?.current) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (monitorDropdownRef.current && !monitorDropdownRef.current.contains(event.target as Node)) {
                setOpenMonitorSelectionDropdown(false);
            }
        };
        if (openMonitorSelectionDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [monitorDropdownRef, openMonitorSelectionDropdown]);

    useEffect(() => {
        if (formType !== 'systemFunction') return;
        if (!dropdownRef?.current) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowSystemFunctionDropdown(false);
            }
        };
        if (showSystemFunctionDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [dropdownRef, showSystemFunctionDropdown]);

    useEffect(() => {
        if (!insideWorkspaceForm) return;
        if (!gridConfig || !gridConfig.grids) return;
        if (!gridConfig.enabled) return;
        if (initialGridPosition) {
            gridPositionDispatch(gridPositionActions.setAll(initialGridPosition));
            return;
        };
        gridPositionDispatch(gridPositionActions.setAll({
            id: 1,
            monitorId: gridConfig?.grids[0]?.monitorId || 1,
            fingerprint: gridConfig?.grids[0]?.fingerprint || '',
            rowStart: 1,
            rowEnd: gridConfig.grids[0]?.rows || 1,
            columnStart: 1,
            columnEnd: gridConfig.grids[0]?.columns || 1,
        }));
    }, [gridConfig, initialGridPosition, show]);

    //functions that change based on form action & type: handleSave, the first useEffect, closeForm
    return (
        <FormTemplateWrapper
            show={show}
            handleFormClose={handleFormClose}
            saveButton={<button className="primaryButtonStyle" onClick={handleSave}>Save</button>}
            title={title}
            subtitle={subtitle}
            namePlaceholder={namePlaceholder}
            usedCharacters={usedCharacters}
            configurationName={configurationName}
            setConfigurationName={setConfigurationName}
            showConfigurationNameError={showConfigurationNameError}
            setShowConfigurationNameError={setShowConfigurationNameError}
            configurationKeys={configurationKeys}
            setConfigurationKeys={setConfigurationKeys}
            showConfigurationKeysError={showConfigurationKeysError}
            setShowConfigurationKeysError={setShowConfigurationKeysError}
            configurationKeysInput={configurationKeysInput}
            setConfigurationKeysInput={setConfigurationKeysInput}
            isWorkspaceForm={false}
            insideWorkspaceForm={insideWorkspaceForm}
            formType={formType}
        >
            {formType === 'application' && <div className="formGroup">
                <label>Executable File Path</label>    
                <div className="fileInputGroup">
                    <input 
                        type="text"
                        className={`formTemplateDefaultInput ${showApplicationFilePathError ? 'error' : ''}`}
                        placeholder={showApplicationFilePathError ? 'File Path Cannot be Empty' : (filePathPlaceholder || '')} 
                        autoComplete='off'
                        autoCapitalize='false'
                        autoCorrect='off'
                        spellCheck='false'
                        value={applicationFilePath}
                        onChange={handleApplicationFilePathChange}
                        onFocus={handleApplicationFilePathFocus}
                        onBlur={handleApplicationFilePathBlur}
                    />
                    <button onClick={handleApplicationFileSelection}>Browse</button>
                </div>
                {applicationFilePathErrorMessage && <span className='errorMessage'>*{applicationFilePathErrorMessage}</span>}
                <div className="helperText">Paste path or browse for .exe file</div>
            </div>}
            {formType === 'website' && <div className="formGroup">
                <label>Website URL</label>
                <input
                    type="text"
                    className={`formTemplateDefaultInput ${showWebsiteURLError ? 'error' : ''}`}
                    placeholder={showWebsiteURLError ? 'Website URL Cannot be Empty' : (websiteLinkPlaceholder || '')}
                    autoComplete="off"
                    autoCapitalize="false"
                    autoCorrect="off"
                    spellCheck="false"
                    value={websiteURL}
                    onChange={handleWebsiteURLChange}
                    onFocus={handleWebsiteURLFocus}
                    onBlur={handleWebsiteURLBlur}
                /> 
                {websiteURLErrorMessage && <span className='errorMessage'>*{websiteURLErrorMessage}</span>}
                <div className="helperText">Type or Paste a valid website URL</div>
            </div>}
            {formType === 'systemFunction' && <>
                <div className="formGroup">
                    <div className="systemFunctionContainer">
                        <label>System Function:</label>
                        <div className="dropdown" ref={dropdownRef}>
                            <div
                                className={`selected ${showSystemFunctionError ? 'error' : ''}`}
                                style={{borderColor: showSystemFunctionDropdown ? 'var(--accent)' : ''}}
                                onClick={() => setShowSystemFunctionDropdown(prev => !prev)}
                            >{selectedSystemFunction
                                ? <>
                                    <span>{selectedSystemFunction.split(' – ')[0]}</span>
                                    <span className="spanParent">
                                        <span>{selectedSystemFunction.split(' – ')[1]}</span>
                                        <span
                                            className="dropdownArrow"
                                            style={{
                                                transform: showSystemFunctionDropdown
                                                    ? 'rotate(0deg)'
                                                    : 'rotate(-90deg)'  
                                            }}
                                        >▼</span>
                                    </span>
                                </>
                                : <>
                                    <span className="placeholder">{showSystemFunctionError 
                                    ? 'A system function must be selected' 
                                    : 'Choose a system function'
                                    }</span>
                                    <span className="spanParent">
                                        <span></span>
                                        <span 
                                            className="dropdownArrow"
                                            style={{transform: showSystemFunctionDropdown
                                                ? 'rotate(0deg)'
                                                : 'rotate(-90deg)'  
                                            }}
                                        >▼</span>
                                    </span>
                                </>
                            }</div>
                            {showSystemFunctionDropdown && <div className="optionsWrapper">
                                <div className="options">
                                    {Object.entries(SYSTEM_FUNCTIONS).map(([category, functions], id) => (
                                        <div key={id} className="optionGroup">
                                            <div className="optionGroupLabel">{category}</div>
                                            {Object.entries(functions).map(([funcName, funcDetails], funcId) => (
                                                <div
                                                    key={funcId}
                                                    className={`option ${[...usedSystemFunctions, selectedSystemFunction.split(' – ')[0]].includes(funcName) ? 'disabled' : ''}`}
                                                    onClick={() => handleDropdownOptionClick(funcName, funcDetails)}
                                                >
                                                    <div>{funcName}</div>
                                                    <div>{funcDetails.description}</div>
                                                </div>
                                            ))}
                                        </div>
                                    ))}    
                                </div>    
                            </div>}
                        </div>
                    </div>
                </div>
                <div className="formGroup">
                    <div className="systemFunctionCheckbox">
                        <label htmlFor="closeOverlayAfterFunction">Close Overlay After Function</label>
                        <input 
                            type="checkbox" 
                            id="closeOverlayAfterFunction" 
                            checked={closeOverlayAfterFunction}
                            onChange={() => setCloseOverlayAfterFunction(prev => !prev)}
                        />
                    </div>
                </div>
            </>}
            {insideWorkspaceForm && <div className="formGroup">
                <label>Window Position</label>
                <div className="monitorGridConfig" style={{background: 'var(--bg-1)'}}>
                    <div>
                        <div className="monitorSelection">
                            <h3>Monitor: </h3>
                            <div ref={monitorDropdownRef}>
                                <div onClick={() => setOpenMonitorSelectionDropdown(true)}>
                                    <span>{gridPositionState.id}</span>
                                    <span style={{
                                        transform: openMonitorSelectionDropdown 
                                            ? 'rotate(0deg) scale(0.8)' 
                                            : 'rotate(-90deg) scale(0.8)'
                                    }}>▼</span>
                                </div>
                                {openMonitorSelectionDropdown && <div className="monitorOptions">
                                    {(gridConfig?.grids || []).map((grid, index) => (
                                        <button key={index} onClick={() => handleGridPositionMonitorChange(grid.id)}>
                                            <span>{grid.id} <span className="monitorBounds">({grid.bounds.width}x{grid.bounds.height})</span></span>
                                        </button>
                                    ))}
                                </div>}
                            </div>
                        </div>
                        <p className="subtitle">({selectedGrid?.bounds.width || 0}x{selectedGrid?.bounds.height || 0})</p>
                        <div className="gridInputs" style={{visibility: gridConfig?.enabled ? 'visible' : 'hidden'}}>
                            <GridInput
                                label="Row Start"
                                max={selectedGridRows}
                                value={gridPositionState.rowStart}
                                onChange={(e) => handleGridPositionChange(e, 'rowStart')}
                                onBlur={(e) => handleGridPositionBlur(e, 'rowStart')}
                                helperText={<>Must be &ge; 1 and &le; {selectedGridRows}</>}
                            />
                            <GridInput
                                label="Row End"
                                max={selectedGridRows}
                                value={gridPositionState.rowEnd}
                                onChange={(e) => handleGridPositionChange(e, 'rowEnd')}
                                onBlur={(e) => handleGridPositionBlur(e, 'rowEnd')}
                                helperText={<>Must be &ge; 1 and &le; {selectedGridRows}</>}
                            />
                            <GridInput
                                label="Column Start"
                                max={selectedGridColumns}
                                value={gridPositionState.columnStart}
                                onChange={(e) => handleGridPositionChange(e, 'columnStart')}
                                onBlur={(e) => handleGridPositionBlur(e, 'columnStart')}
                                helperText={<>Must be &ge; 1 and &le; {selectedGridColumns}</>}
                            />
                            <GridInput
                                label="Column End"
                                max={selectedGridColumns}
                                value={gridPositionState.columnEnd}
                                onChange={(e) => handleGridPositionChange(e, 'columnEnd')}
                                onBlur={(e) => handleGridPositionBlur(e, 'columnEnd')}
                                helperText={<>Must be &ge; 1 and &le; {selectedGridColumns}</>}
                            />
                        </div>
                    </div>
                    <MonitorGridUI
                        addHighlight={true}
                        grid={gridConfig?.grids?.[gridPositionState.id - 1]}
                        minHeight={380}
                        gridPosition={gridPositionState}
                    />
                </div>
                <div className="helperText">Configure the positioning of the window</div>
            </div>}
        </FormTemplateWrapper>
    )
}

const gridConfigActions = {
    setGridData: (gridData: Grid[]) => ({type: 'setGridData', payload: gridData} as const),
    setGridEnabled: (isEnabled: boolean) => ({type: 'setGridEnabled', payload: isEnabled} as const),
    setUniqueGridForEachMonitor: (isUnique: boolean) => ({type: 'setUniqueGridForEachMonitor', payload: isUnique} as const),
    setGridColumns: (monitorId: number, columns: number | '') => ({type: 'setGridColumns', payload: {monitorId, columns}} as const),
    setGridRows: (monitorId: number, rows: number | '') => ({type: 'setGridRows', payload: {monitorId, rows}} as const),
    setAllGridColumns: (columns: number | '') => ({type: 'setAllGridColumns', payload: {columns}} as const),
    setAllGridRows: (rows: number | '') => ({type: 'setAllGridRows', payload: {rows}} as const),
}

const gridConfigReducer = (state: GridConfig, action: { type: string, payload?: any }): GridConfig => {
    let newState = { ...state };
    switch(action.type){
        case 'setGridData':
            newState = {
                ...state,
                grids: action.payload
            };
            break;
        case 'setGridEnabled':
            newState = {
                ...state,
                enabled: action.payload
            };
            break;
        case 'setUniqueGridForEachMonitor':
            newState = {
                ...state,
                setGridForEachMonitor: action.payload
            };
            break;
        case 'setGridColumns':
            newState =  {
                ...state,
                grids: state.grids.map(cfg =>
                cfg.monitorId === action.payload.monitorId
                    ? { ...cfg, columns: action.payload.columns }
                    : cfg
                )
            };
            break;
        case 'setAllGridColumns':
            newState = {
                ...state,
                grids: (state.grids || []).map(cfg => ({
                    ...cfg,
                    columns: action.payload.columns
                }))
            };
            break;
        case 'setAllGridRows':
            newState = {
                ...state,
                grids: state.grids.map(cfg => ({
                    ...cfg,
                    rows: action.payload.rows
                }))
            };
            break;
        case 'setGridRows':
            newState =  {
                ...state,
                grids: state.grids.map(cfg =>
                cfg.monitorId === action.payload.monitorId
                    ? { ...cfg, rows: action.payload.rows }
                    : cfg
                )
            };
            break;
        default:
            break;
    }
    return newState;
}

const appConfigActions = {
    setAll: (apps: WorkSpaceApps) => ({type: 'setAll', payload: apps} as const),
    addAppWithId: (app: Omit<WorkspaceApplication, 'id'> | Omit<WorkspaceWebsite, 'id'>) => ({type: 'addAppWithId', payload: app} as const),
    editAppWithId: (id: number, app: Omit<WorkspaceApplication, 'id'> | Omit<WorkspaceWebsite, 'id'>) => ({type: 'editAppWithId', payload: {id, app}} as const),
    deleteAppWithId: (id: number) => ({type: 'deleteAppWithId', payload: id} as const),
    reset: (initialAppsConfig?: WorkSpaceApps) => ({type: 'reset', payload: initialAppsConfig} as const),
}

const appConfigReducer = (state: WorkSpaceApps, action: { type: string, payload?: any }): WorkSpaceApps => {
    let newState = [...state];
    switch(action.type){
        case 'setAll':
            newState = action.payload;
            break;
        case 'addAppWithId':
            const newId = state.length > 0 ? Math.max(...state.map(app => app.id)) + 1 : 1;
            newState = [
                ...state,
                {
                    id: newId,
                    ...action.payload
                }
            ];
            break;
        case 'editAppWithId':
            newState = state.map(app => 
                app.id === action.payload.id 
                    ? { id: app.id, ...action.payload.app }
                    : app
            );
            break;
        case 'deleteAppWithId':
            newState = newState.filter(app => app.id !== action.payload);
            break;
        case 'reset':
            newState = action.payload;
            break;
        default: break;
            
    }
    return newState;
}

export function WorkspaceFormTemplate({ 
    show, closeForm, formAction, title, subtitle, namePlaceholder, 
    applicationNamePlaceholder, websiteNamePlaceholder, filePathPlaceholder, websiteLinkPlaceholder,
    usedChars, grids, initialName, initialKeys, initialGridConfig, initialAppsConfig, formSubmitAction
}: WorkspaceFormTemplateProps) {
    const [configurationName, setConfigurationName] = useState<string>(initialName || '');
    const [showConfigurationNameError, setShowConfigurationNameError] = useState<boolean>(false);
    const [configurationKeys, setConfigurationKeys] = useState<Array<string>>(initialKeys || []);
    const [showConfigurationKeysError, setShowConfigurationKeysError] = useState<boolean>(false);
    const [configurationKeysInput, setConfigurationKeysInput] = useState<string>('');
    let usedCharacters = usedChars || []
    if(initialKeys) usedCharacters = subtractArrays(usedChars, initialKeys);

    const [currentWorkspaceFormStep, setCurrentWorkspaceFormStep] = useState<number>(1);
    const [showApplicationSubForm, setShowApplicationSubForm] = useState<boolean>(false);
    const [applicationEditFormActiveId, setApplicationEditFormActiveId] = useState<number | null>(null);
    const [showWebsiteSubForm, setShowWebsiteSubForm] = useState<boolean>(false);
    const [showWorkspaceEmptyError, setShowWorkspaceEmptyError] = useState<boolean>(false);
    const anyFormOpen: boolean = (showApplicationSubForm || applicationEditFormActiveId || showWebsiteSubForm) ? true : false;

    const initialGridConfigState: GridConfig = initialGridConfig || {
        enabled: true,
        setGridForEachMonitor: true,
        grids
    }
    const [gridConfigState, gridConfigDispatch] = useReducer(gridConfigReducer, initialGridConfigState);
    const handleGridEnabledChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        gridConfigDispatch(gridConfigActions.setGridEnabled(e.target.checked));
        if(!e.target.checked){
            setTimeout(() => {
                gridConfigDispatch(gridConfigActions.setAllGridColumns(1));
                gridConfigDispatch(gridConfigActions.setAllGridRows(1));
                gridConfigDispatch(gridConfigActions.setUniqueGridForEachMonitor(true));
            }, 150);
        } else {
            setTimeout(() => {
                gridConfigDispatch(gridConfigActions.setGridData(getInitialGridConfigData()));
            }, 150);
        }
    }

    const [appConfigState, appConfigDispatch] = useReducer(appConfigReducer, initialAppsConfig || []);

    const handleApplicationSubFormOpen = (): void => {
        setShowApplicationSubForm(true);
        if(showWorkspaceEmptyError) setShowWorkspaceEmptyError(false);
    }
    const handleWebsiteSubFormOpen = (): void => {
        setShowWebsiteSubForm(true);
        if(showWorkspaceEmptyError) setShowWorkspaceEmptyError(false);
    }

    const [monitors] = useStoredValue<MonitorDisplay[]>('monitors.displays');
    
    const getInitialGridConfigData = () => {
        const getOptimalFormTemplateGridColumns = (aspectRatio: number) => {
            if (aspectRatio > 5 / 4) {
                return 4;
            } else if (aspectRatio < 4 / 5) {
                return 2;
            } else {
                return 2;
            }
        }
        const getOptimalFormTemplateGridRows = (aspectRatio: number) => {
            if (aspectRatio > 5 / 4) {
                return 1;
            } else if (aspectRatio < 4 / 5) {
                return 3;
            } else {
                return 2;
            }
        }
        return monitors.map((display, index) => {
            const aspectRatio = display.bounds.width / display.bounds.height;
            return {
                bounds: display.bounds,
                columns: getOptimalFormTemplateGridColumns(aspectRatio),
                rows: getOptimalFormTemplateGridRows(aspectRatio),
                fingerprint: `${display.size.width}x${display.size.height}_${display.scaleFactor}_${display.internal}_${display.rotation || 0}`,
                id: index + 1,
                monitorId: display.id,
            }
        })
    }
 
    const handleFormClose = () => {
        closeForm();
        setTimeout(() => {
            setConfigurationName('');
            setShowConfigurationNameError(false);
            setConfigurationKeys([]);
            setShowConfigurationKeysError(false);
            setConfigurationKeysInput('');

            setCurrentWorkspaceFormStep(1);
            setShowApplicationSubForm(false);
            setApplicationEditFormActiveId(null);
            setShowWebsiteSubForm(false);
            appConfigDispatch(appConfigActions.reset(initialAppsConfig || []));
            setShowWorkspaceEmptyError(false);
        }, 300);
    }

    const handleSave = () => {
        let returnAfterChecks: boolean = false
        if(configurationName.trim() === '') {
            setShowConfigurationNameError(true);
            returnAfterChecks = true;
        }
        if(!configurationKeys || configurationKeys.length === 0) {
            setShowConfigurationKeysError(true);
            returnAfterChecks = true;
        }
        if(!appConfigState || appConfigState.length === 0){
            setShowWorkspaceEmptyError(true);
            returnAfterChecks = true;
        }
        if(returnAfterChecks) return;
        setCurrentWorkspaceFormStep(3);
        formSubmitAction({
            name: configurationName,
            key: sortKeys(configurationKeys),
            type: 'workspace',
            gridConfig: gridConfigState,
            apps: appConfigState,
        })
        handleFormClose()
    }

    useEffect(() => {
        if(show) return;
        handleFormClose();
    }, [show])

    useEffect(() => {
        if(!show){
            setTimeout(() => {
                gridConfigDispatch(gridConfigActions.setGridData(initialGridConfigState.grids));
                gridConfigDispatch(gridConfigActions.setGridEnabled(initialGridConfigState.enabled));
                gridConfigDispatch(gridConfigActions.setUniqueGridForEachMonitor(initialGridConfigState.setGridForEachMonitor));
            }, 300);
        } else {
            gridConfigDispatch(gridConfigActions.setGridData(grids));
        }
    }, [show, grids]); 

    useEffect(() => {
        if(initialGridConfig){
            gridConfigDispatch(gridConfigActions.setGridEnabled(initialGridConfig.enabled));
            gridConfigDispatch(gridConfigActions.setUniqueGridForEachMonitor(initialGridConfig.setGridForEachMonitor));
            gridConfigDispatch(gridConfigActions.setGridData(initialGridConfig.grids));
            return;
        }
        if(monitors.length){
            gridConfigDispatch(gridConfigActions.setGridData(getInitialGridConfigData()));
        }
    }, [monitors])

    useEffect(() => {
        if(!show) return;
        if(!initialAppsConfig) return;
        appConfigDispatch(appConfigActions.setAll(initialAppsConfig));
    }, [show, initialAppsConfig]);

    useEffect(() => {
        if(!show) return;
        if(!initialName) return;
        setConfigurationName(initialName);
    }, [show, initialName]);

    useEffect(() => {
        if(!show) return;
        if(!initialKeys) return;
        setConfigurationKeys(initialKeys);
    }, [show, initialKeys]); 

    return (
        <FormTemplateWrapper
            show={show}
            handleFormClose={handleFormClose}
            saveButton={currentWorkspaceFormStep < 2
                ? <button className="primaryButtonStyle" onClick={() => setCurrentWorkspaceFormStep(2)}>Next</button>
                : <button
                    className={`primaryButtonStyle ${anyFormOpen ? 'disabled' : ''}`}
                    disabled={anyFormOpen ? true : false}
                    onClick={handleSave}
                >Save</button>
            }
            title={title}
            subtitle={subtitle}
            namePlaceholder={namePlaceholder}
            usedCharacters={usedCharacters}
            configurationName={configurationName}
            setConfigurationName={setConfigurationName}
            showConfigurationNameError={showConfigurationNameError}
            setShowConfigurationNameError={setShowConfigurationNameError}
            configurationKeys={configurationKeys}
            setConfigurationKeys={setConfigurationKeys}
            showConfigurationKeysError={showConfigurationKeysError}
            setShowConfigurationKeysError={setShowConfigurationKeysError}
            configurationKeysInput={configurationKeysInput}
            setConfigurationKeysInput={setConfigurationKeysInput}
            isWorkspaceForm={true}
            insideWorkspaceForm={false}
            formType="workspace"
        >
            <div className="workspacePanel workspaceStepPanel"> 
                <div className={`workspaceFormStep ${formAction === 'edit' ? 'faded' : ''} ${currentWorkspaceFormStep < 2 ? 'active' : ''}`}>
                    {formAction === 'edit' && <h5 className="workspaceStepFormErrorMessage">Cannot edit workspace grid configuration after initialization</h5>}
                    <h2>2. Grid Configuration</h2>
                    <p className="subtitle">Configure the grid layout for this workspace</p>
                    <div className="formTemplateCheckbox">
                        <label htmlFor="gridConfigEnable">Enable Grid</label>
                        <input
                            type="checkbox"
                            id="gridConfigEnable"
                            checked={gridConfigState.enabled}
                            onChange={handleGridEnabledChange}
                        />
                    </div>
                    <GridConfigPanel
                        gridEnabled={gridConfigState.enabled}
                        setGridForEachMonitor={gridConfigState.setGridForEachMonitor}
                        grids={gridConfigState.grids}
                        inSettingsPanel={false}
                        gridGlobalControlsHeaderClasses="formTemplateCheckbox workspaceGridEnabledField"
                        gridGlobalControlsInputWrapperClasses="formTemplateGridInput"
                        gridMonitorMapClasses="workspaceGridEnabledField"
                        gridDispatch={gridConfigDispatch}
                        setSetGridForEachMonitor={gridConfigActions.setUniqueGridForEachMonitor}
                        setAllGridColumns={gridConfigActions.setAllGridColumns}
                        setAllGridRows={gridConfigActions.setAllGridRows}
                        setGridColumns={gridConfigActions.setGridColumns}
                        setGridRows={gridConfigActions.setGridRows}
                    />
                </div>
                <div className={`workspaceFormStepSecondary ${currentWorkspaceFormStep >= 2 ? 'active' : ''}`}>
                    <h2>3. Workspace Configuration</h2>
                    <p className="subtitle">Configure the applications and websites for this workspace</p>
                    <div className="list">
                        {appConfigState.map((app) => {
                            const grid: Grid = gridConfigState.grids[app.gridPosition?.id - 1 || 0]
                            const gridBounds: GridBounds = grid?.bounds;
                            const aspectRatio: number = (gridBounds?.width / gridBounds?.height) || 16/9;
                            const maxWidth: number = 250;
                            const maxHeight: number = 150;
                            const widthFromHeight: number = maxHeight * aspectRatio * .85; //cqh of .displayGrid > div:first-child
                            const heightFromWidth: number = maxWidth / aspectRatio; 
                            const width: number = widthFromHeight <= maxWidth ? widthFromHeight : maxWidth;
                            const height: number = widthFromHeight <= maxWidth ? maxHeight : heightFromWidth;
                            const columns: number = grid?.columns || 0;
                            const rows: number = grid?.rows || 0;
                            const safeColumns: number = grid?.columns || 1;
                            const safeRows: number = grid?.rows || 1;
                            const isApplication: boolean = app.type === 'application'
                            const sharedFormTemplateProps = {
                                show: applicationEditFormActiveId === app.id,
                                closeForm: () => setApplicationEditFormActiveId(null),
                                insideWorkspaceForm: true,
                                formAction: "edit" as const,
                                gridConfig: gridConfigState,
                                initialName: app.name,
                                initialGridPosition: app.gridPosition,
                                formType: app.type,
                                title: `Edit ${isApplication ? 'Application' : 'Website'} in Workspace`,
                                subtitle: `Modify this ${app.type}'s configuration in this workspace`,
                            }
                            return (
                                <Fragment key={app.id}>
                                    <div 
                                        className={`listItem ${applicationEditFormActiveId === app.id ? 'hidden' : ''}`}
                                        style={{containerType: 'inline-size'}}
                                    >
                                        <button
                                            onClick={() => setApplicationEditFormActiveId(app.id)}
                                            className={`editBtn ${anyFormOpen ? 'hidden' : ''}`}
                                            disabled={anyFormOpen}
                                        >✎</button>
                                        <button onClick={() => appConfigDispatch(appConfigActions.deleteAppWithId(app.id))}>🗑</button>{/*add delete function handler*/}
                                        <div>
                                            <strong>{app.name}</strong>
                                            {app.type === 'application'
                                                ? <small>{app.path}</small>
                                                : <small>{app.url}</small>
                                            }
                                        </div>
                                        <div className="displayGrid" style={{width, height}}>
                                            <div
                                                style={{
                                                    gridTemplateColumns: `repeat(${safeColumns}, 1fr)`,
                                                    gridTemplateRows: `repeat(${safeRows}, 1fr)`,
                                                    aspectRatio,
                                                }}
                                            >
                                                {Array.from({ length: Math.round(columns * rows)}).map((_, idx) => {
                                                    const row: number = Math.floor(idx / safeColumns) + 1;
                                                    const column: number = (idx % safeColumns) + 1;
                                                    const isHighlighted: boolean = 
                                                        row >= (app.gridPosition.rowStart || 1) &&
                                                        row <= (app.gridPosition.rowEnd || 1) &&
                                                        column >= (app.gridPosition.columnStart || 1) &&
                                                        column <= (app.gridPosition.columnEnd || 1);
                                                    return (
                                                        <div 
                                                            key={idx} 
                                                            style={{backgroundColor: isHighlighted ? 'var(--accent)' : ''}}
                                                        ></div>
                                                    )
                                                })}
                                            </div>
                                            <div>
                                                <div>Monitor #{app.gridPosition.id}</div>
                                            </div>
                                        </div>
                                    </div>
                                    {app.type === 'application' ? (
                                        <FormTemplate<Omit<WorkspaceApplication, 'id'>>
                                            {...sharedFormTemplateProps}
                                            namePlaceholder={applicationNamePlaceholder}
                                            filePathPlaceholder={filePathPlaceholder}
                                            initialFilePath={app.path}
                                            formSubmitAction={(editedApplication) => appConfigDispatch(appConfigActions.editAppWithId(app.id, editedApplication))}
                                        />
                                    ) : (
                                        <FormTemplate<Omit<WorkspaceWebsite, 'id'>>
                                            {...sharedFormTemplateProps}
                                            namePlaceholder={websiteNamePlaceholder}
                                            websiteLinkPlaceholder={websiteLinkPlaceholder}
                                            initialWebsiteLink={app.url}
                                            formSubmitAction={(editedWebsite) => appConfigDispatch(appConfigActions.editAppWithId(app.id, editedWebsite))}  
                                        />
                                    )}
                                </Fragment>
                            )
                        })}
                    </div>
                    <FormTemplate<Omit<WorkspaceApplication, 'id'>>
                        show={showApplicationSubForm}
                        closeForm={() => setShowApplicationSubForm(false)}
                        formAction="add"
                        formType="application"
                        insideWorkspaceForm={true}
                        title="Add New Application to Workspace"
                        subtitle="Configure an application to be launched in this workspace"
                        namePlaceholder={applicationNamePlaceholder}
                        filePathPlaceholder={filePathPlaceholder}
                        gridConfig={gridConfigState}
                        formSubmitAction={(app) => appConfigDispatch(appConfigActions.addAppWithId(app))}
                    />
                    <FormTemplate<Omit<WorkspaceWebsite, 'id'>>
                        show={showWebsiteSubForm}
                        closeForm={() => setShowWebsiteSubForm(false)}
                        formAction="add"
                        formType="website"
                        insideWorkspaceForm={true}
                        title="Add New Website to Workspace"
                        subtitle="Configure a website to be launched in this workspace"
                        namePlaceholder={websiteNamePlaceholder}
                        websiteLinkPlaceholder={websiteLinkPlaceholder}
                        gridConfig={gridConfigState}
                        formSubmitAction={(app) => appConfigDispatch(appConfigActions.addAppWithId(app))}
                    />
                    {showWorkspaceEmptyError && <p style={{color: 'var(--danger)', marginBottom: '16px'}}>*Error: Workspace must have at least one application or website</p>}
                    <div className={`workspaceFormButtonGroup ${anyFormOpen ? 'hidden' : ''}`}>
                        <button 
                            className="primaryButtonStyle" 
                            style={{textAlign: 'center'}}
                            onClick={handleApplicationSubFormOpen}
                        >+ Add Application</button>
                        <h4>or</h4>
                        <button 
                            className="primaryButtonStyle" 
                            style={{textAlign: 'center'}}
                            onClick={handleWebsiteSubFormOpen}
                        >+ Add Website</button>
                    </div>
                </div>
                <hr className="workspacePanelSeparator" style={{background: 'var(--border)', width: '100%'}}/>
                <div className="formGroup">
                    <div className="progressBar">
                        <div className="progressStep">
                            <div className={`stepCircle ${currentWorkspaceFormStep >= 1 ? 'active' : ''} ${currentWorkspaceFormStep > 1 ? 'completed' : ''}`}>1</div>
                            <div className={`stepLine ${currentWorkspaceFormStep > 1 ? 'completed' : ''}`}></div>
                        </div>
                        <div className="progressStep">
                            <div className={`stepCircle ${currentWorkspaceFormStep >= 2 ? 'active' : ''} ${currentWorkspaceFormStep > 2 ? 'completed' : ''}`}>2</div>
                            <div className={`stepLine ${currentWorkspaceFormStep > 2 ? 'completed' : ''}`}></div>
                        </div>
                        <div className="progressStep">
                            <div className={`stepCircle ${currentWorkspaceFormStep >= 3 ? 'active' : ''}`}>✓</div>
                        </div>
                    </div>
                </div>
            </div>
        </FormTemplateWrapper>
    )
}
