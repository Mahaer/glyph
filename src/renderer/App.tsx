import { MemoryRouter as Router, Routes, Route } from 'react-router-dom';
import TrayMenu from './components/TrayMenu/TrayMenu';
import SettingsPanel from './components/SettingsPanel/SettingsPanel';
import OverlayWindow from './components/OverlayWindow/OverlayWindow';
import { OS, OverlayProps } from '../types/types';
import './App.css';
import { useKeyboardShortcut, useStoredShortcutArray } from './helpers/util';

export default function App() {
  const OS = window.electron.platform;
  const params = new URLSearchParams(window.location.search);
  const windowType = params.get('window');

  const [shortcuts] = useStoredShortcutArray('shortcuts');

  const handleClose = async () => {
    try {
      const result = await window.electron.closeWindow();
      if(!result.success) {
        console.error('Failed to close tray window:', result.error);
      }
    } catch (error) {
      console.error('Error closing window:', error);
    }
  }

  let routeProps: { handleClose: () => Promise<void>, OS: OS } & Partial<OverlayProps> = { handleClose, OS }

  let initialRoute = '/';
  if (windowType === 'settings') {
    initialRoute = '/settings';
  } else if (windowType === 'overlay') {
    initialRoute = '/overlay';
    routeProps['monitorId'] = params.get('monitorId')
    routeProps['drawingCancelShortcutKey'] = shortcuts[1].key
  }

  useKeyboardShortcut(shortcuts[0].key, handleClose, { mod: true }, OS)
 
  return (
    <Router initialEntries={[initialRoute]}>
      <Routes>
        <Route path="/" element={<TrayMenu {...routeProps} />} />
        <Route path="/settings" element={<SettingsPanel {...routeProps} />} />
        <Route path="/overlay" element={<OverlayWindow {...(routeProps as OverlayProps)} />} />
      </Routes>
    </Router>
  );
}