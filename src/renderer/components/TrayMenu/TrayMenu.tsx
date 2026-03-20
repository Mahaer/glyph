import './TrayMenu.css';

export default function TrayMenu({ handleClose }: { handleClose: () => Promise<void> }) {
  const handleOpenSettings = async () => {
    try {
      const result = await window.electron.openSettings();
      if(!result.success) {
        console.error('Failed to open settings window:', result.error);
      }
    } catch (error) {
      console.error('Error opening settings window:', error);
    }
  }

  const handleOpenOverlay = async () => {
    try {
      const result = await window.electron.openOverlay();
      if(!result.success) {
        console.error('Failed to open overlay window:', result.error);
      }
    } catch (error) {
      console.error('Error opening overlay window:', error);
    }
  }

  return (
    <main>
      <button onClick={handleOpenSettings}>Settings</button>
      <button onClick={handleOpenOverlay}>Draw</button>
      <hr/>
      <button onClick={handleClose}>Close</button>
    </main>
  );
}