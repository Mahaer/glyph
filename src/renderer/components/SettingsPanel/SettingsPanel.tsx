import './SettingsPanel.css'
import { NAV_ITEMS, BRUSH_SHAPES, BRUSH_QUICK_COLORS, CURSOR_STYLES, THEME_QUICK_COLORS, THEME_MODES, SUPSCRIPTION_DATA, VERSION_INFO, APP_NAME, APPLICATION_FILE_PATH_PLACEHOLDER, WEBSITE_LINK_PLACEHOLDER, APPLICATION_NAME_PLACEHOLDER, WEBSITE_NAME_PLACEHOLDER, SYSTEM_FUNCTION_NAME_PLACEHOLDER, WORKSPACE_NAME_PLACEHOLDER } from '../../../constants/layout';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStoredShortcutArray, useStoredArray, useStoredGrids, useStoredValue } from '../../helpers/util';
import { CheckboxField, ColorField, PanelWrapper, SelectField, SliderField, ConfigPanel, GridConfigPanel, SubscriptionPerks, RadioField } from './ui/UIComponents';
import { subtractArrays } from '../../helpers/helpers';
import type { Application, Website, SystemFunction, Workspace, WorkSpaceApps, Shortcut, SubscriptionTiers, OS } from "../../../types/types";
import { FormTemplate, WorkspaceFormTemplate } from './ui/FormTemplates';

export default function SettingsPanel({ handleClose, OS }: { handleClose: () => Promise<void>, OS: OS }) {
    const [activeTab, setActiveTab] = useState<string>('Brush');
    const [brushSize, setBrushSize] = useStoredValue<number>('brush.size');
    const [brushShape, setBrushShape] = useStoredValue<string>('brush.shape');
    const [brushColor, setBrushColor] = useStoredValue<string>('brush.color');
    const [brushShowPreview, setBrushShowPreview] = useStoredValue<boolean>('brush.showPreview');
    const [cursorStyle, setCursorStyle] = useStoredValue<string>('cursor.style');
    const [cursorShowCoordinates, setCursorShowCoordinates] = useStoredValue<boolean>('cursor.showCoordinates');
    const [themeMode, setThemeMode] = useStoredValue<string>('theme.mode');
    const [themeAccentColor, setThemeAccentColor] = useStoredValue<string>('theme.accentColor');
    const [themeOverlayOpacity, setThemeOverlayOpacity] = useStoredValue<number>('theme.overlay.opacity');
    const [apps, appsActions] = useStoredArray<Application>('gestures.apps');
    const [showAppForm, setShowAppForm] = useState<boolean>(false);
    const [activeAppFormId, setActiveAppFormId] = useState<number | null>(null);
    const [websites, websitesActions] = useStoredArray<Website>('gestures.websites');
    const [showWebsiteForm, setShowWebsiteForm] = useState<boolean>(false);
    const [activeWebsiteFormId, setActiveWebsiteFormId] = useState<number | null>(null);
    const [functions, functionsActions] = useStoredArray<SystemFunction>('gestures.functions');
    const [showFunctionForm, setShowFunctionForm] = useState<boolean>(false);
    const [activeFunctionFormId, setActiveFunctionFormId] = useState<number | null>(null);
    const [workspaces, workspacesActions] = useStoredArray<Workspace>('gestures.workspaces');
    const [showWorkspaceForm, setShowWorkspaceForm] = useState<boolean>(false);
    const [activeWorkspaceFormId, setActiveWorkspaceFormId] = useState<number | null>(null);

    const usedAppCharacters = useMemo(() => {
        const appKeys = apps.map(app => app.key).flat();
        const websiteKeys = websites.map(website => website.key).flat();
        const functionKeys = functions.map(func => func.key).flat();
        const workspaceKeys = workspaces.map(workspace => workspace.key).flat();
        return [...appKeys, ...websiteKeys, ...functionKeys, ...workspaceKeys];
    }, [apps, websites, functions, workspaces]);
    const getUsedSystemFunctions = useCallback((initialSystemFunction?: string) => {
        const allUsed = functions.map(func => func.function.split(' – ')[0]);
        return initialSystemFunction 
            ? subtractArrays(allUsed, [initialSystemFunction.split(' – ')[0]])
            : allUsed;
    }, [functions]);
    const countWorkspaceAppTypes = (apps: WorkSpaceApps) => {
        const counts = { applications: 0, websites: 0 };
        apps.forEach(app => {
            if (app?.type === 'application') counts.applications++;
            else if (app?.type === 'website') counts.websites++;
        });

        return (
            <>{counts.applications === 0 && counts.websites === 0 
                ? <>No Apps Configured</>
                : <>
                    {counts.applications !== 0 && <>{counts.applications} Application{counts.applications !== 1 ? 's' : ''}</> }
                    {counts.applications !== 0 && counts.websites !== 0 && <>&nbsp;&nbsp;●&nbsp;&nbsp;</> }
                    {counts.websites !== 0 && <>{counts.websites} Website{counts.websites !== 1 ? 's' : ''}</> }
                </>
            }</>
        ) 
    }

    const [executionDelay, setExecutionDelay] = useStoredValue<number>('execution.delayBeforeAction');
    const [minConfidenceThreshold, setMinConfidenceThreshold] = useStoredValue<number>('execution.minConfidenceThreshold');
    const [showExecutionPopup, setShowExecutionPopup] = useStoredValue<boolean>('execution.showPopupOnPrediction');
    const [showCharacterPrediction, setShowCharacterPrediction] = useStoredValue<boolean>('execution.visiblePredictionData.showCharacterPrediction');
    const [showModelConfidenceLevel, setShowModelConfidenceLevel] = useStoredValue<boolean>('execution.visiblePredictionData.showModelConfidenceLevel');
    const [showActionPrediction, setShowActionPrediction] = useStoredValue<boolean>('execution.visiblePredictionData.showActionPrediction');
    const [askForConfirmation, setAskForConfirmation] = useStoredValue<boolean>('execution.askForConfirmation');
    const [popupDuration, setPopupDuration] = useStoredValue<number>('execution.popupDuration');
    const [shortcuts, editShortcutKey] = useStoredShortcutArray('shortcuts');
    const [openShortcutKeysIndex, setOpenShortcutKeysIndex] = useState<number | null>(null);
    const kbdDropdownRefs = useRef<Array<HTMLDivElement | null>>([]);

    const shortcutKeys = useMemo(() => {
        const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i)); 
        const numbers = Array.from({ length: 10 }, (_, i) => i.toString());
        const otherKeys = Array.from({ length: 12 }, (_, i) => `F${i + 1}`)
        return { 
            letters, 
            numbers, 
            "other keys" : otherKeys,
        };
    }, []);
    const usedShortcutKeys = useMemo(() => shortcuts.map(shortcut => shortcut.key), [shortcuts]);
    const handleShortcutKeyClick = ({ action, key }: Shortcut) => {
        if(usedShortcutKeys.includes(key)) return;
        editShortcutKey(action, key);
        requestAnimationFrame(() => setOpenShortcutKeysIndex(null));
    } 

    const [gridEnabled, setGridEnabled] = useStoredValue<boolean>('grid.enabled');
    const [setGridForEachMonitor, setSetGridForEachMonitor] = useStoredValue<boolean>('grid.setGridForEachMonitor');
    const [grids, { setGridRows, setGridColumns, setAllGridRows, setAllGridColumns, setAllGridSize }] = useStoredGrids('grid');

    const currentSubscriptionTier: SubscriptionTiers = 'free'; // to be replaced with real subscription data
    const usageStats = useMemo(() => {
        const appsCount = apps.length;
        const websitesCount = websites.length;
        const functionsCount = functions.length;
        const workspacesCount = workspaces.length;
        const totalCount = appsCount + websitesCount + functionsCount + workspacesCount;
        return {
            'Applications': `${appsCount} / ${currentSubscriptionTier === 'free' ? 2 : '∞'}`,
            'Websites': `${websitesCount} / ${currentSubscriptionTier === 'free' ? 2 : '∞'}`,
            'System Functions': `${functionsCount} / ${currentSubscriptionTier === 'free' ? 0 : '∞'}`,
            'Workspaces': `${workspacesCount} / ${currentSubscriptionTier === 'free' ? 1 : '∞'}`,
            'Total': `${totalCount} / ${currentSubscriptionTier === 'free' ? 5 : '∞'}`,
        };
    }, [
        apps.length,
        websites.length,
        functions.length,
        workspaces.length,
    ]);

    const switchSidebarPanel = (item: string) => {
        setActiveTab(item);
        if(item !== 'Applications'){
            if(showAppForm) setShowAppForm(false);
            if(activeAppFormId) setActiveAppFormId(null);
        }
        if (item !== 'Websites'){
            if(showWebsiteForm) setShowWebsiteForm(false);
            if(activeWebsiteFormId) setActiveWebsiteFormId(null);
        }
        if (item !== 'System Functions'){
            if(showFunctionForm) setShowFunctionForm(false);
            if(activeFunctionFormId) setActiveFunctionFormId(null);
        }
        if (item !== 'Workspaces'){
            if(showWorkspaceForm) setShowWorkspaceForm(false);
            if(activeWorkspaceFormId) setActiveWorkspaceFormId(null);
        }
    }

    const [legalDocsDropdownId, setLegalDocsDropdownId] = useState<number | null>(null);
    const legalDocs = [
        { id: 1, title: 'Terms of Service', content: 'Terms of Service body will go here...' },
        { id: 2, title: 'Privacy Policy', content: 'Privacy Policy body will go here...' },
        { id: 3, title: 'MIT License', content: 'MIT License body will go here...' },
        { id: 4, title: 'Third-Party Licenses', content: 'Third-Party Licenses body will go here...' },
        { id: 5, title: 'Data Usage Policy', content: 'Data Usage Policy body will go here...' },
        { id: 6, title: 'EMNIST Dataset Citation', content: 'EMNIST Dataset Citation will go here...' },
        { id: 7, title: 'NPM Package Privacy Policies', content: 'NPM Package Privacy Policies body will go here...' },
        { id: 8, title: 'Project Changelogs', content: 'Project Changelogs body will go here...' },
    ]
    //include a ToS and maybe the MIT policy for the boilerplate in the about section?
    //Also include the license policies for every single npm package and other third party stuff (required)
    //Also include a privacy policy that states that no user data is collected and all processing is done locally on the user's machine (also required)
    //also remember to cite the EMNIST dataset in the about section


    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const clickedOutside = kbdDropdownRefs.current.every(ref => ref && !ref.contains(event.target as Node));
            if (clickedOutside) setOpenShortcutKeysIndex(null);
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        }
    })

    //add useEffect similar to the above one for legalDocsDropdownId if you want to close the legal docs dropdown when clicking outside of it

    return (
        <>
            <header>
                <h1>{APP_NAME} Settings</h1>
                <button onClick={handleClose}>&times;</button>
            </header>
            <div className='main'>
                <aside className="sidebar">
                    <nav>
                        {Object.entries(NAV_ITEMS).map(([section, items]) => (
                            <div key={section}>
                                <h2>{section}</h2>
                                <ul>
                                    {items.map(item => (
                                        <li 
                                            key={item}
                                            className={activeTab === item ? 'active' : ''}
                                            onClick={() => switchSidebarPanel(item)}
                                        >{item}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </nav> 
                </aside>
                <div className="content">
                    <PanelWrapper 
                        showPanel={activeTab === 'Brush'} 
                        title="Brush Settings" 
                        subtitle="Customize your brush"
                    >
                        <SliderField
                            label='Brush Size'
                            value={brushSize}
                            unit='px'
                            min={1}
                            onChange={(value) => setBrushSize(value)}
                        />
                        <SelectField
                            label='Brush Shape'
                            options={BRUSH_SHAPES}
                            currentValue={brushShape}
                            onClick={(value) => setBrushShape(value)}
                        />
                        <ColorField
                            label='Brush Color'
                            value={brushColor}
                            quickColors={BRUSH_QUICK_COLORS}
                            onChange={(value) => setBrushColor(value)}
                        />
                        <CheckboxField
                            label='Show Brush Preview'
                            checked={brushShowPreview}
                            onChange={(checked) => setBrushShowPreview(checked)}
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'Cursor'} 
                        title="Cursor Settings"
                        subtitle="Configure cursor appearance"
                    >
                        <SelectField
                            label='Cursor Style'
                            options={CURSOR_STYLES}
                            currentValue={cursorStyle}
                            onClick={(value) => setCursorStyle(value)}
                        />
                        <CheckboxField
                            label='Show Coordinates'
                            checked={cursorShowCoordinates}
                            onChange={(checked) => setCursorShowCoordinates(checked)}
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'Theme'} 
                        title="Theme Settings"
                        subtitle="Personalize your theme"
                    >
                        <SelectField
                            label='Theme Mode'
                            options={THEME_MODES}
                            currentValue={themeMode}
                            onClick={(value) => setThemeMode(value)}
                        />
                        <ColorField
                            label='Accent Color'
                            value={themeAccentColor}
                            quickColors={THEME_QUICK_COLORS}
                            onChange={(value) => setThemeAccentColor(value)}
                        />
                        <SliderField
                            label='Overlay Opacity'
                            value={themeOverlayOpacity}
                            unit='%'
                            min={20}
                            onChange={(value) => setThemeOverlayOpacity(value)}
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'Applications'} 
                        title="Application Settings"
                        subtitle='Map characters to launch applications'
                    >
                        <ConfigPanel
                            type='Application'
                            configs={apps}
                            showForm={showAppForm}
                            setShowForm={setShowAppForm}
                            activeFormId={activeAppFormId}
                            setActiveFormId={setActiveAppFormId}
                            deleteConfig={appsActions.deleteItem}
                            smallText={(app) => app.path}
                            editForm={(app) => (
                                <FormTemplate<Omit<Application, 'id'>>
                                    show={activeAppFormId === app.id}
                                    closeForm={() => setActiveAppFormId(null)}
                                    formAction="edit" //add or edit
                                    formType="application" //application, website, system function, workspace
                                    title="Edit Application"
                                    subtitle="Modify this app configuration"
                                    namePlaceholder={APPLICATION_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} 
                                    filePathPlaceholder={APPLICATION_FILE_PATH_PLACEHOLDER(OS)}
                                    //edit specific props
                                    initialName={app.name}
                                    initialKeys={app.key}
                                    initialFilePath={app.path}
                                    formSubmitAction={(application) => appsActions.editItem(app.id, application)}
                                />
                            )}
                            addForm={
                                <FormTemplate<Omit<Application, 'id'>>
                                    show={showAppForm}
                                    closeForm={() => setShowAppForm(false)}
                                    formAction="add" //add or edit
                                    formType="application" //application, website, system function, workspace
                                    title="Add New Application"
                                    subtitle="Configure a new application mapping"
                                    namePlaceholder={APPLICATION_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} //update this to usedAppCharacters
                                    filePathPlaceholder={APPLICATION_FILE_PATH_PLACEHOLDER(OS)}
                                    formSubmitAction={appsActions.addItemWithId}
                                />
                            }
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'Websites'} 
                        title="Websites"
                        subtitle='Map characters to open websites'
                    >
                        <ConfigPanel
                            type='Website'
                            configs={websites}
                            showForm={showWebsiteForm}
                            setShowForm={setShowWebsiteForm}
                            activeFormId={activeWebsiteFormId}
                            setActiveFormId={setActiveWebsiteFormId}
                            deleteConfig={websitesActions.deleteItem}
                            smallText={(website) => website.url}
                            editForm={(website) => (
                                <FormTemplate<Omit<Website, 'id'>>
                                    show={activeWebsiteFormId === website.id}
                                    closeForm={() => setActiveWebsiteFormId(null)}
                                    formAction="edit" //add or edit
                                    formType="website" //application, website, system function, workspace
                                    title="Edit Website"
                                    subtitle="Modify this website configuration"
                                    namePlaceholder={WEBSITE_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} 
                                    websiteLinkPlaceholder={WEBSITE_LINK_PLACEHOLDER}
                                    // //edit specific props
                                    initialName={website.name}
                                    initialKeys={website.key}
                                    initialWebsiteLink={website.url}
                                    formSubmitAction={(websiteData) => websitesActions.editItem(website.id, websiteData)}
                                />
                            )}
                            addForm={
                                <FormTemplate<Omit<Website, 'id'>>
                                    show={showWebsiteForm}
                                    closeForm={() => setShowWebsiteForm(false)}
                                    formAction="add" //add or edit
                                    formType="website" //application, website, system function, workspace
                                    title="Add New Website"
                                    subtitle="Configure a new website mapping"
                                    namePlaceholder={WEBSITE_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} 
                                    websiteLinkPlaceholder={WEBSITE_LINK_PLACEHOLDER}
                                    formSubmitAction={websitesActions.addItemWithId}
                                />
                            }
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'System Functions'} 
                        title="System Functions"
                        subtitle='Map characters to system functions'
                    >
                        <ConfigPanel
                            type='System Function'
                            configs={functions}
                            showForm={showFunctionForm}
                            setShowForm={setShowFunctionForm}
                            activeFormId={activeFunctionFormId}
                            setActiveFormId={setActiveFunctionFormId}
                            deleteConfig={functionsActions.deleteItem}
                            smallText={(functionItem) => {
                                return `${functionItem.function} (${functionItem.closeOverlayAfterFunction ? 'closes' : 'doesn\'t close'} overlay after execution)`
                            }}
                            editForm={(functionItem) => (
                                <FormTemplate<Omit<SystemFunction, 'id'>>
                                    show={activeFunctionFormId === functionItem.id}
                                    closeForm={() => setActiveFunctionFormId(null)}
                                    formAction="edit" //add or edit
                                    formType="systemFunction" //application, website, system function, workspace
                                    title="Edit System Function"
                                    subtitle="Modify this system function configuration"
                                    namePlaceholder={SYSTEM_FUNCTION_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} 
                                    //edit specific props
                                    initialName={functionItem.name}
                                    initialKeys={functionItem.key}
                                    initialSystemFunction={functionItem.function}
                                    initialCloseOverlayAfterFunction={functionItem.closeOverlayAfterFunction}
                                    getUsedSystemFunctions={getUsedSystemFunctions}
                                    formSubmitAction={(functionData) => functionsActions.editItem(functionItem.id, functionData)}
                                />
                            )}
                            addForm={
                                <FormTemplate<Omit<SystemFunction, 'id'>>
                                    show={showFunctionForm}
                                    closeForm={() => setShowFunctionForm(false)}
                                    formAction="add" //add or edit
                                    formType="systemFunction" //application, website, system function, workspace
                                    title="Add New System Function"
                                    subtitle="Configure a new system function mapping"
                                    namePlaceholder={SYSTEM_FUNCTION_NAME_PLACEHOLDER}
                                    usedChars={usedAppCharacters} 
                                    getUsedSystemFunctions={getUsedSystemFunctions}
                                    formSubmitAction={functionsActions.addItemWithId}
                                />
                            }
                        />
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'Workspaces'}
                        title="Workspaces"
                        subtitle='Launch multiple apps in a custom layout'
                    >
                        <ConfigPanel
                            type='Workspace'
                            configs={workspaces}
                            showForm={showWorkspaceForm}
                            setShowForm={setShowWorkspaceForm}
                            activeFormId={activeWorkspaceFormId}
                            setActiveFormId={setActiveWorkspaceFormId}
                            deleteConfig={workspacesActions.deleteItem}
                            smallText={(workspace) => countWorkspaceAppTypes(workspace.apps)}
                            addForm={
                                <WorkspaceFormTemplate
                                    show={showWorkspaceForm}
                                    closeForm={() => setShowWorkspaceForm(false)}
                                    formAction="add"
                                    title="Add New Workspace"
                                    subtitle="Configure a new workspace mapping"
                                    namePlaceholder={WORKSPACE_NAME_PLACEHOLDER}
                                    applicationNamePlaceholder={APPLICATION_NAME_PLACEHOLDER}
                                    websiteNamePlaceholder={WEBSITE_NAME_PLACEHOLDER}
                                    filePathPlaceholder={APPLICATION_FILE_PATH_PLACEHOLDER(OS)}
                                    websiteLinkPlaceholder={WEBSITE_LINK_PLACEHOLDER}
                                    usedChars={usedAppCharacters}
                                    grids={grids}
                                    formSubmitAction={workspacesActions.addItemWithId}
                                />
                            }
                            editForm={(workspace) => (
                                <WorkspaceFormTemplate
                                    show={activeWorkspaceFormId === workspace.id}
                                    closeForm={() => setActiveWorkspaceFormId(null)}
                                    formAction="edit" // add or edit
                                    title="Edit Workspace"
                                    subtitle="Modify this workspace configuration"
                                    namePlaceholder={WORKSPACE_NAME_PLACEHOLDER}
                                    applicationNamePlaceholder={APPLICATION_NAME_PLACEHOLDER}
                                    websiteNamePlaceholder={WEBSITE_NAME_PLACEHOLDER}
                                    filePathPlaceholder={APPLICATION_FILE_PATH_PLACEHOLDER(OS)}
                                    websiteLinkPlaceholder={WEBSITE_LINK_PLACEHOLDER}
                                    usedChars={usedAppCharacters}
                                    grids={grids}
                                    // edit specific props
                                    initialName={workspace.name}
                                    initialKeys={workspace.key}
                                    initialAppsConfig={workspace.apps}
                                    initialGridConfig={workspace.gridConfig}
                                    formSubmitAction={(workspaceData) => workspacesActions.editItem(workspace.id, workspaceData)}
                                />
                            )}
                        />
                    </PanelWrapper>
                    <PanelWrapper 
                        showPanel={activeTab === 'Execution'} 
                        title="Execution Settings"
                        subtitle="Control how gestures are recognized and executed"
                    >
                        <SliderField
                            label='Delay Before Action'
                            value={executionDelay}
                            unit='ms'
                            max={3000}
                            step={20}
                            onChange={(value) => setExecutionDelay(value)}
                            summary='Wait time after drawing before predicting the action and clearing the canvas'
                        />
                        <SliderField
                            label='Minimum Confidence Threshold'
                            value={minConfidenceThreshold}
                            unit='%'
                            min={25}
                            max={95}
                            onChange={(value) => setMinConfidenceThreshold(value)}
                            summary='Minimum confidence required for a gesture to be recognized'
                        />
                        <CheckboxField
                            label='Show Popup on Prediction'
                            checked={showExecutionPopup}
                            onChange={(checked) => setShowExecutionPopup(checked)}
                        />
                        <div className={`enabledField ${showExecutionPopup ? 'active' : ''}`}>
                            <h4>Popup Display Options</h4>
                            <p className='helperText' style={{marginBottom: '20px'}}>Choose what information appears in the popup</p>
                            <CheckboxField
                                label='Show Recognized Character'
                                checked={showCharacterPrediction}
                                onChange={(checked) => setShowCharacterPrediction(checked)}
                            />
                            <CheckboxField
                                label='Show Confidence Score'
                                checked={showModelConfidenceLevel}
                                onChange={(checked) => setShowModelConfidenceLevel(checked)}
                            />
                            <CheckboxField
                                label='Show What Will Be Executed'
                                checked={showActionPrediction}
                                onChange={(checked) => setShowActionPrediction(checked)}
                            />
                            <h4>Popup Behavior</h4>
                            <p className='helperText' style={{marginBottom: '20px'}}>Choose how the popup behaves after a prediction</p>
                            <RadioField
                                label='Ask For Confirmation Before Executing Action'
                                radioGroup='popupBehavior'
                                checked={askForConfirmation}
                                onChange={(checked) => setAskForConfirmation(checked)}
                            />
                            <RadioField
                                label='Automatically Close Popup And Execute Action After a Timer'
                                radioGroup='popupBehavior'
                                checked={!askForConfirmation}
                                onChange={(checked) => setAskForConfirmation(!checked)}
                            />
                            <div className={`enabledField ${!askForConfirmation ? 'active' : ''}`}>
                                <SliderField
                                    label=''
                                    value={popupDuration}
                                    unit='ms'
                                    min={100}
                                    max={5000}
                                    step={20}
                                    onChange={(value) => setPopupDuration(value)}
                                />
                            </div>
                        </div>
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'Shortcuts'}
                        title='Keyboard Shortcuts'
                        subtitle='Set custom keyboard shortcuts that work only while the app is active'
                    >
                        <div className="shortcutsList">
                            {shortcuts.map((shortcut, index) => (
                                <div key={shortcut.action} className="shortcutsListItem">
                                    <div>
                                        <div>{shortcut.action}</div>
                                        <span className="arrow">→</span>
                                    </div>
                                    <div>
                                        <kbd>Ctrl</kbd>
                                        <span>+</span>
                                        <div 
                                            className="kbd"
                                            ref={el => {kbdDropdownRefs.current[index] = el}}
                                            onClick={() => setOpenShortcutKeysIndex(index)}
                                        >
                                            <div>
                                                <p>{shortcut.key}</p>
                                                <span style={{
                                                    transform: openShortcutKeysIndex === index
                                                        ? 'rotate(0deg) scale(0.8)' 
                                                        : 'rotate(-90deg) scale(0.8)'
                                                }}>▼</span>
                                            </div>
                                            {openShortcutKeysIndex === index && <div className='kbdDropdown'>
                                                {Object.entries(shortcutKeys).map(([category, keys]) => (
                                                    <div key={category}>
                                                        <h3>{category}</h3>
                                                        <div>{keys.map(key => (
                                                            <kbd
                                                                key={key}
                                                                onClick={() => handleShortcutKeyClick({action: shortcut.action, key})}
                                                                className={usedShortcutKeys.includes(key) ? 'dimmed' : ''}
                                                            >{key}</kbd>
                                                        ))}</div>
                                                    </div>
                                                ))}
                                            </div>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {/* maybe add the general shortcuts here that are not user choosable*/}
                        </div>
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'Grid Layout'}
                        title="Grid Layout"
                        subtitle="Configure window positioning grid"
                    >
                        <CheckboxField
                            label='Enable Grid Layout'
                            checked={gridEnabled}
                            onChange={(checked) => setGridEnabled(checked)}
                        />
                        <GridConfigPanel
                            gridEnabled={gridEnabled}
                            setGridForEachMonitor={setGridForEachMonitor}
                            grids={grids}
                            inSettingsPanel={true}
                            gridGlobalControlsHeaderClasses='field gridEnabledField'
                            gridGlobalControlsInputWrapperClasses='setGridPerMonitorContainer'
                            gridMonitorMapClasses='field gridEnabledField'
                            setSetGridForEachMonitor={setSetGridForEachMonitor}
                            setAllGridSize={setAllGridSize}
                            setAllGridColumns={setAllGridColumns}
                            setAllGridRows={setAllGridRows}
                            setGridColumns={setGridColumns}
                            setGridRows={setGridRows}
                        />
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'Subscription'}
                        title="Subscription"
                        subtitle={`Unlock all features with ${APP_NAME} Pro`}
                    >
                        <SubscriptionPerks
                            currentTier={currentSubscriptionTier}
                            subscriptionData={SUPSCRIPTION_DATA.free}
                        />
                        <SubscriptionPerks
                            currentTier={currentSubscriptionTier}
                            subscriptionData={SUPSCRIPTION_DATA.lifetime}
                        />
                        <div className="usage">
                            <h3>Your Usage</h3>
                            {Object.entries(usageStats).map(([feature, usage], idx) => (
                                <div key={idx}>
                                    <span>{feature}</span>
                                    <span>{usage}</span>
                                </div>
                            ))}
                        </div>
                        <div className="field">
                            <label htmlFor="licenseKey" className='licenseKeyLabel'>Have a license key?</label>
                            <div className="licenseKeyInput">
                                <input 
                                    type="text" 
                                    id="licenseKey"
                                    placeholder='XXXXXX-XXXXXX-XXXXXX-XXXXXX'
                                />
                                <button className="primaryButtonStyle" style={{width: 'fit-content'}}>Activate</button>
                            </div>
                        </div>
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'About'}
                        title={`About ${APP_NAME}`}
                        subtitle="AI-powered gesture recognition software"
                    >
                        <div className="aboutCard">
                            <h3>Version {VERSION_INFO.currentVersion}</h3>
                            <div>
                                <div>
                                    <span>Training Data</span>
                                    <span>{VERSION_INFO.versions[VERSION_INFO.currentVersion].trainingData}</span>
                                </div>
                                <div>
                                    <span>Average Accuracy</span>
                                    <span>{VERSION_INFO.versions[VERSION_INFO.currentVersion].accuracy}</span>
                                </div>
                                <div>
                                    <span>Classes</span>
                                    <span>{VERSION_INFO.versions[VERSION_INFO.currentVersion].classes}</span>
                                </div>
                            </div>
                        </div>
                        <div className="aboutButtons">
                            <button className="primaryButtonStyle">Check for Updates</button>
                            <button className="secondaryButtonStyle">View Documentation</button>
                            <button className="secondaryButtonStyle">Report Issue</button>
                        </div>
                        <div className="legalDocs">
                            {legalDocs.map(doc => ( 
                                <div key={doc.id}>
                                    <div className="legalDocHeader" onClick={() => setLegalDocsDropdownId(legalDocsDropdownId === doc.id ? null : doc.id)}>
                                        <h4>{doc.title}</h4>
                                        <span style={{
                                            transform: legalDocsDropdownId === doc.id 
                                                ? 'rotate(0deg) scale(0.8)' 
                                                : 'rotate(-90deg) scale(0.8)',
                                        }}>▼</span>
                                    </div>
                                    {legalDocsDropdownId === doc.id && <div className='legalDocBody'>{doc.content}</div>}
                                </div>
                            ))}
                        </div>
                    </PanelWrapper>
                    <PanelWrapper
                        showPanel={activeTab === 'Help'}
                        title="Help"
                        subtitle={`Learn how to use ${APP_NAME}`}
                    >
                        <button className="primaryButtonStyle" style={{width: 'fit-content'}}>View Guide</button>
                        <p className="note">Note: this will take you to an external website</p>
                    </PanelWrapper>
                </div>
            </div>
        </>
    );
}  
// subscription panel needs to add license verification
