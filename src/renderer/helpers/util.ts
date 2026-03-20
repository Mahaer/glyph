import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Grid, OS, Shortcut, ShortcutModifiers } from "../../types/types";

function getDefaultValue<T>(key: string): T {
  const defaults = window.electron.store.defaults;
  const keys = key.split('.');
  let value: any = defaults;
  
  for (const k of keys) {
    value = value?.[k];
  }
  
  return value as T;
}

export function useStoredValue<T>(key: string): [T, (value: T) => Promise<void>] {
  // Automatically get default from store config
  const defaultValue = getDefaultValue<T>(key);
  
  const [value, setValue] = useState<T>(defaultValue);

  useEffect(() => {
    window.electron.store.get(key).then((stored) => {
      if (stored !== undefined && stored !== null) {
        setValue(stored as T);
      }
    });
  }, [key]);

  const updateValue = async (newValue: T) => {
    setValue(newValue);
    await window.electron.store.set(key, newValue);
  };

  return [value, updateValue];
}

export function useStoredArray<T extends { id: string | number, key: Array<string> }>(
  key: string 
): [
  T[],
  {
    addItem: (item: T) => void;
    addItemWithId: (item: Omit<T, 'id'>) => void;
    editItem: (id: string | number, updates: Partial<T>) => void;
    deleteItem: (id: string | number) => void;
    setArray: (newArray: T[]) => void;
  }
] {
  const defaultValue = getDefaultValue<T[]>(key);
  
  const [array, setArray] = useState<T[]>(defaultValue);

  useEffect(() => {
    window.electron.store.get(key).then((stored) => {
      if (stored !== undefined && stored !== null) {
        setArray(stored as T[]);
      }
    });
  }, [key]);

  const updateStore = (newArray: T[]) => {
    setArray(newArray);
    window.electron.store.set(key, newArray); // Fire and forget, no await
  };

  const addItem = (item: T) => {
    const newArray = [...array, item];
    updateStore(newArray);
  };

  const addItemWithId = (item: Omit<T, 'id'>) => {
    const newId = array.length > 0 
      ? Math.max(...array.map(i => typeof i.id === 'number' ? i.id : 0)) + 1 
      : 1;
    const newItem = { id: newId, ...item } as T;
    const newArray = [...array, newItem];
    updateStore(newArray);
  };

  const editItem = (id: string | number, updates: Partial<T>) => {
    const newArray = array.map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );
    updateStore(newArray);
  };

  const deleteItem = (id: string | number) => {
    const newArray = array.filter((item) => item.id !== id);
    updateStore(newArray);
  };

  const setArrayDirectly = (newArray: T[]) => {
    updateStore(newArray);
  };

  return [
    array,
    {
      addItem,
      addItemWithId,
      editItem,
      deleteItem,
      setArray: setArrayDirectly,
    },
  ];
}

export function useStoredGrids(key: string = 'grid'): [
  Grid[], 
{
    setGridRows: (monitorId: number, rows: number | '') => void;
    setGridColumns: (monitorId: number, columns: number | '') => void;
    setAllGridRows: (rows: number | '') => void;
    setAllGridColumns: (columns: number | '') => void;
    setAllGridSize: (rows: number | '', columns: number | '') => void;
}] {
  const defaultValue = getDefaultValue<{ grids: Grid[] }>(key);
  
  const [gridData, setGridData] = useState<{ grids: Grid[] }>(defaultValue);

  useEffect(() => {
    window.electron.store.get(key).then((stored) => {
      if (stored !== undefined && stored !== null) {
        setGridData(stored as { grids: Grid[] });
      }
    });
  }, [key]);

  const updateStore = (newGridData: { grids: Grid[] }) => {
    setGridData(newGridData);
    window.electron.store.set(key, newGridData);
  };

  const setGridRows = (monitorId: number, rows: number | '') => {
    const newGrids = gridData.grids.map((grid) =>
      grid.monitorId === monitorId ? { ...grid, rows } : grid
    );
    updateStore({ ...gridData, grids: newGrids });
  };

  const setGridColumns = (monitorId: number, columns: number | '') => {
    const newGrids = gridData.grids.map((grid) =>
      grid.monitorId === monitorId ? { ...grid, columns } : grid
    );
    updateStore({ ...gridData, grids: newGrids });
  };

  const setAllGridRows = (rows: number | '') => {
    const newGrids = gridData.grids.map((grid) => ({ ...grid, rows }));
    updateStore({ ...gridData, grids: newGrids });
  };

  const setAllGridColumns = (columns: number | '') => {
    const newGrids = gridData.grids.map((grid) => ({ ...grid, columns }));
    updateStore({ ...gridData, grids: newGrids });
  };

  const setAllGridSize = (rows: number | '', columns: number | '') => {
    const newGrids = gridData.grids.map((grid) => ({ ...grid, rows, columns }));
    updateStore({ ...gridData, grids: newGrids });
  };

  return [
    gridData.grids,
    {
      setGridRows,
      setGridColumns,
      setAllGridRows,
      setAllGridColumns,
      setAllGridSize,
    },
  ];
}

export function useStoredShortcutArray(key: string): [ Shortcut[], (action: string, newKey: string) => void ] {
  const defaultValue = getDefaultValue<Shortcut[]>(key);

  const [shortcuts, setShortcuts] = useState<Shortcut[]>(defaultValue ?? []);

  useEffect(() => {
    window.electron.store.get(key).then((stored) => {
      if (stored !== undefined && stored !== null) {
        setShortcuts(stored as Shortcut[]);
      }
    });
  }, [key]);

  const updateStore = (newArray: Shortcut[]) => {
    setShortcuts(newArray);
    window.electron.store.set(key, newArray);
  };

  const editShortcutKey = (action: string, newKey: string) => {
    const newArray = shortcuts.map((shortcut) =>
      shortcut.action === action
        ? { ...shortcut, key: newKey }
        : shortcut
    );

    updateStore(newArray);
  };

  return [shortcuts, editShortcutKey];
}

export function useKeyboardShortcut(
  key: string,
  callback: (e: KeyboardEvent) => void,
  modifiers: ShortcutModifiers = {},
  os: OS = 'Windows',
  enabled: boolean = true
) {
  const callbackRef = useRef(callback);
  useLayoutEffect(() => { callbackRef.current = callback; });

  const { mod, ctrl, meta, shift, alt } = modifiers;

  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {

      const modMatch = !mod || (os === 'Mac' ? e.metaKey : e.ctrlKey);
      if (
        e.key === key &&
        modMatch &&
        (!ctrl || e.ctrlKey) &&
        (!meta || e.metaKey) &&
        (!shift || e.shiftKey) &&
        (!alt || e.altKey)
      ) {
        e.preventDefault();
        callbackRef.current(e);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [key, mod, ctrl, meta, shift, alt, os, enabled]);
}