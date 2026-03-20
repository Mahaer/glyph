import { Fragment } from "react"
import { showShortendedBadge, handleKeyDown } from "../../../helpers/helpers"
import type { 
    PanelWrapperProps, 
    FieldWrapperProps, 
    SliderFieldProps, 
    SelectFieldProps, 
    ColorFieldProps, 
    CheckboxFieldProps, 
    gridInput, 
    MonitorGridUIProps,
    ConfigPanelProps,
    GridConfigPanelProps,
    SubscriptionTier,
    RadioFieldProps
} from "../../../../types/types"

export function PanelWrapper({ showPanel, title, subtitle, children }: PanelWrapperProps) {
    return (
        <div className={`panel ${showPanel ? 'active' : ''}`}>
            <h2>{title}</h2>
            <p className="subtitle">{subtitle}</p>
            {children}
        </div>
    )
}

function FieldWrapper({ label, children }: FieldWrapperProps) {
    return (
        <div className='field'>
            <label>{label}</label>
            {children}
        </div>
    )
}

function CheckBoxWrapper({ children }: { children: React.ReactNode }) {
    return (
        <div className="field">
            <label className="checkBoxLabel">
                {children}
            </label>
        </div>
    )
}

export function SliderField({ label, value, unit, min = 0, max = 100, step = 1, summary, onChange }: SliderFieldProps) {
    return (
        <FieldWrapper label={label}>
            <div className='slider'>
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    onChange={(e) => onChange(Number(e.target.value))}              
                />
                <span>{value}{unit}</span>
            </div>
            {summary && <small>{summary}</small>}
        </FieldWrapper>
    )
}

export function RadioField({ label, radioGroup, checked, onChange }: RadioFieldProps) {
    return (
        <CheckBoxWrapper>
            <input 
                type='radio'
                name={radioGroup}
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
            />
            <span className={checked ? '' : 'disableRadioBoxLabel'}>{label}</span>
        </CheckBoxWrapper>
    )
}

export function SelectField({ label, options, currentValue, onClick }: SelectFieldProps) {
    return (
        <FieldWrapper label={label}>
            <div className="buttonChoices">
                {options.map(option => (
                    <button 
                        key={option}
                        className={currentValue === option ? 'active' : ''}
                        onClick={() => onClick(option)}
                    >{option}</button>
                ))}
            </div>
        </FieldWrapper>
    )
}

export function ColorField({ label, value, quickColors, onChange }: ColorFieldProps) {
    return (
        <FieldWrapper label={label}>
            <div className="quickColors">
                {quickColors.map(color => (
                    <div 
                        key={color}
                        className={`colorSwatch ${value === color ? 'selected' : ''}`}
                        style={{ background: color }}
                        onClick={() => onChange(color)}
                        title={color}
                    />
                ))}
            </div>
        </FieldWrapper>
    )
}

export function CheckboxField({ label, checked, onChange }: CheckboxFieldProps) {
    return (
        <CheckBoxWrapper>
            <input 
                type='checkbox'
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
            />
            {label}
        </CheckBoxWrapper>
    )
}

export function GridInput({ label, divClasses, min = 1, max = 10, value, onChange, onBlur, onFocus, helperText }: gridInput) {
    return (<>
        <div className={divClasses ?? ''}>
            <label>{label}</label>
            <input 
                type="number" 
                min={min} 
                max={max}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                onFocus={onFocus}
                onKeyDown={handleKeyDown}
            />
        </div>
        {helperText && <div className="helperText">{helperText}</div>}
    </>)
}

export function MonitorGridUI({ addHighlight, grid, minHeight, gridPosition }: MonitorGridUIProps) {
    const rows = grid?.rows || 0;
    const columns = grid?.columns || 0;
    const aspectRatio = (grid?.bounds.width || 16) / (grid?.bounds.height || 9);
    return (
        <div className="monitorGridWrapper">
            <div style={{
                aspectRatio: aspectRatio,
                gridTemplateColumns: `repeat(${columns}, 1fr)`,
                gridTemplateRows: `repeat(${rows}, 1fr)`,
                height: `min(${minHeight}px, calc(100cqw / ${aspectRatio}))`
            }}>
                {Array.from({ length: Math.round(columns * rows) }).map((_, idx) => {
                    if(!addHighlight) return <div key={idx}></div>;
                    const row = Math.floor(idx / columns) + 1;
                    const col = (idx % columns) + 1;
                    const isHighlighted = 
                        row >= (gridPosition?.rowStart || 1) &&
                        row <= (gridPosition?.rowEnd || rows) &&
                        col >= (gridPosition?.columnStart || 1) &&
                        col <= (gridPosition?.columnEnd || columns);
                    return <div key={idx} style={{backgroundColor: !isHighlighted ? '' : 'var(--accent)', transition: 'none'}}></div>;
                })}
            </div>
        </div>
    )
}

export function ConfigPanel<T extends { id: number; name: string; key: string[] }>({
    type, configs, showForm, setShowForm, activeFormId, 
    setActiveFormId, deleteConfig, smallText, editForm, addForm
}: ConfigPanelProps<T>) {
    return (
        <div className="list">
            {configs.map((config) => (
                <Fragment key={config.id}>
                    <div className={`listItem ${activeFormId === config.id ? 'hidden' : ''}`}>
                        <span className="badge" style={config.key.length > 2 ? {paddingLeft: '6px', justifyContent: 'start'} : {}}>
                            {showShortendedBadge(config.key)}
                            {config.key.length > 2 && <span className='fullBadge'>{config.key.join('/')}</span>}
                        </span>
                        <span className="arrow">→</span>
                        <div>
                            <strong>{config.name}</strong>
                            <small>{smallText(config)}</small>
                        </div>
                        <button
                            className={`editBtn ${activeFormId || showForm ? 'hidden' : ''}`}
                            onClick={() => setActiveFormId(config.id)}
                            disabled={activeFormId || showForm ? true : false}
                        >✎</button>
                        <button onClick={() => deleteConfig(config.id)}>🗑</button>
                    </div>
                    {editForm(config)}
                </Fragment>
            ))}
            {addForm}
            <button 
                className={`primaryButtonStyle openFormBtn ${showForm || activeFormId ? 'hidden' : ''}`}
                onClick={() => setShowForm(true)}
            >+ Add {type}</button>
        </div>
    )
}

export function GridConfigPanel(props: GridConfigPanelProps) {
    const handleSetGridForEachMonitorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if(props.inSettingsPanel) {
            props.setSetGridForEachMonitor(e.target.checked);
            if(e.target.checked) return;
            props.setAllGridSize(props.grids[0].rows, props.grids[0].columns);
        } else {
            props.gridDispatch(props.setSetGridForEachMonitor(e.target.checked))
            props.gridDispatch(props.setAllGridColumns(props.grids[0].columns))
            props.gridDispatch(props.setAllGridRows(props.grids[0].rows))
        }
    }
    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        setGridValue: 
            | ((value: number | '') => void | {type: string, payload?: any})
            | ((monitorId: number, value: number | '') => void | {type: string, payload?: any}),
        monitorId?: number
    ) => {
        const value = e.target.value;
        const executeSet = (val: number | '') => {
            let result;
            if(monitorId !== undefined) {
                result = (setGridValue as (monitorId: number, value: number | '') => any)(monitorId, val);
            } else {
                result = (setGridValue as (value: number | '') => any)(val);
            }
            
            if(!props.inSettingsPanel && result !== undefined) {
                props.gridDispatch(result as {type: string, payload?: any});
            }
        };
        if(value === '') {
            executeSet('');
            return;
        }
        let numericValue: number = Number(value);
        if (numericValue > 10) numericValue = 10;
        if (numericValue < 1) {
            executeSet('');
            return;
        }
        executeSet(numericValue);
    }
    const handleBlur = (
        e: React.FocusEvent<HTMLInputElement>,
        setGridValue: 
            | ((value: number | '') => void | {type: string, payload?: any})
            | ((monitorId: number, value: number | '') => void | {type: string, payload?: any}),
        monitorId?: number
    ) => {
        if(e.target.value === '') {
            let result;
            if(monitorId !== undefined) {
                result = (setGridValue as (monitorId: number, value: number | '') => any)(monitorId, 1);
            } else {
                result = (setGridValue as (value: number | '') => any)(1);
            }
            
            if(!props.inSettingsPanel && result !== undefined) {
                props.gridDispatch(result as {type: string, payload?: any});
            }
        }
    }
    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
        if(!props.setGridForEachMonitor){
            e.target.blur();
        }
    }

    return (
        <>
            <div className={`${props.gridGlobalControlsHeaderClasses} ${props.gridEnabled ? 'active' : ''}`}>
                <div className={props.gridGlobalControlsInputWrapperClasses}>
                    {props.inSettingsPanel 
                        ? <label className="checkboxLabel">
                            <input 
                                type="checkbox"
                                checked={props.setGridForEachMonitor}
                                onChange={handleSetGridForEachMonitorChange}
                            />
                            Set Unique Grid For Each Monitor
                        </label>
                        : <>
                            <label htmlFor="setUniqueGridForEachMonitor">Set Unique Grid For Each Monitor</label>
                            <input 
                                type="checkbox"
                                id="setUniqueGridForEachMonitor"
                                checked={props.setGridForEachMonitor}
                                onChange={handleSetGridForEachMonitorChange}
                            />
                        </>
                    }
                    <GridInput
                        label="Columns: "
                        divClasses={`gridHiddenInput ${props.setGridForEachMonitor ? 'hidden' : ''}`}
                        value={props.grids[0]?.columns || ''}
                        onChange={(e) => handleChange(e, props.setAllGridColumns)}
                        onBlur={(e) => handleBlur(e, props.setAllGridColumns)}
                    />
                    <GridInput
                        label="Rows: "
                        divClasses={`gridHiddenInput ${props.setGridForEachMonitor ? 'hidden' : ''}`}
                        value={props.grids[0]?.rows || ''}
                        onChange={(e) => handleChange(e, props.setAllGridRows)}
                        onBlur={(e) => handleBlur(e, props.setAllGridRows)}
                    />
                </div>
            </div>
            <div className={`${props.gridMonitorMapClasses} ${props.gridEnabled ? 'active' : ''}`}>
                {props.grids.map((grid, idx) => (
                    <div className="monitorGridConfig" key={idx}>
                        <div>
                            <h3>Monitor {grid.id}</h3>
                            <p className="subtitle">({grid.bounds.width}x{grid.bounds.height})</p>
                            <div className={`gridInputs ${!props.setGridForEachMonitor ? 'hidden' : ''}`}>
                                <GridInput
                                    label="Columns: "
                                    value={grid.columns}
                                    onChange={(e) => (handleChange(e, props.setGridColumns, grid.monitorId))}
                                    onBlur={(e) => (handleBlur(e, props.setGridColumns, grid.monitorId))}
                                    onFocus={handleFocus}
                                    helperText="Choose up to 10 Columns"
                                />
                                <GridInput
                                    label="Rows: "
                                    value={grid.rows}
                                    onChange={(e) => (handleChange(e, props.setGridRows, grid.monitorId))}
                                    onBlur={(e) => (handleBlur(e, props.setGridRows, grid.monitorId))}
                                    onFocus={handleFocus}
                                    helperText="Choose up to 10 Rows"
                                />
                            </div>
                        </div>
                        <MonitorGridUI addHighlight={false} grid={grid} minHeight={300}/>
                    </div>
                ))}
            </div>
        </>
    )
}

export function SubscriptionPerks({ currentTier, subscriptionData }: SubscriptionTier) {
    const subscriptionDataName = subscriptionData.name.toLowerCase();
    return <div className={`tier ${currentTier === subscriptionDataName ? 'current' : ''} ${subscriptionDataName === 'lifetime' ? 'highlight' : ''}`}>
        <div>
            <h3>{subscriptionData.name}</h3>
            <span>{subscriptionData.price}</span>
        </div>
        <ul>{subscriptionData.perks.map(perk => (
            <li key={perk.name}>{perk.allowed ? '✓' : '✗'} {perk.name}</li>
        ))}</ul>
        {currentTier === subscriptionDataName
            ? <button className="secondaryButtonStyle" disabled style={{pointerEvents: 'none'}}>Current Plan</button>
            : currentTier === 'free' 
                ? <button className="primaryButtonStyle">Upgrade Now</button>
                : <button className="secondaryButtonStyle">Downgrade Plans</button>
        }
    </div>
    // this still needs the logic to handle the actual subscription changes
}
