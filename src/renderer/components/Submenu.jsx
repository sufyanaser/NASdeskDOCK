import React, { useState, useEffect } from 'react';

const Submenu = () => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      // Try to load via standard electron IPC if exposed
      if (window.api && window.api.loadConfig) {
        const config = await window.api.loadConfig('submenu-config.json');
        if (config && config.submenuItems) {
          setItems(config.submenuItems);
          return;
        }
      }

      // Fallback for nodeIntegration or direct fs access
      if (typeof window !== 'undefined' && window.require) {
        const fs = window.require('fs');
        const path = window.require('path');
        const appDataPath = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.local/share');
        const configPath = path.join(appDataPath, 'nas-deskdock', 'submenu-config.json');

        if (fs.existsSync(configPath)) {
          const data = fs.readFileSync(configPath, 'utf8');
          const config = JSON.parse(data);
          if (config.submenuItems) setItems(config.submenuItems);
        }
      }
    } catch (err) {
      console.error('Failed to load config:', err);
    }
  };

  const saveConfig = async (newItems) => {
    try {
      if (window.api && window.api.saveConfig) {
        await window.api.saveConfig('submenu-config.json', { submenuItems: newItems });
        return;
      }

      if (typeof window !== 'undefined' && window.require) {
        const fs = window.require('fs');
        const path = window.require('path');
        const appDataPath = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.local/share');
        const dirPath = path.join(appDataPath, 'nas-deskdock');
        const configPath = path.join(dirPath, 'submenu-config.json');

        if (!fs.existsSync(dirPath)) {
          fs.mkdirSync(dirPath, { recursive: true });
        }
        fs.writeFileSync(configPath, JSON.stringify({ submenuItems: newItems }, null, 2), 'utf8');
      }
    } catch (err) {
      console.error('Failed to save config:', err);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const files = Array.from(e.dataTransfer.files);

    // Filter for .exe and .lnk files
    const validFiles = files.filter(file => {
      const lowerName = file.name.toLowerCase();
      return lowerName.endsWith('.exe') || lowerName.endsWith('.lnk');
    });

    if (validFiles.length > 0) {
      const newItems = [...items];
      validFiles.forEach(file => {
        newItems.push({
          id: Date.now() + Math.random().toString(36).substr(2, 9),
          path: file.path,
          name: file.name
        });
      });
      setItems(newItems);
      saveConfig(newItems);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // Setting dropEffect to 'copy' indicates that the drop is allowed
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  return (
    <div
      className="flex flex-col items-center bg-gray-900 border-r border-gray-700 py-4 h-full overflow-y-auto overflow-x-hidden space-y-3"
      style={{ width: '72px', minWidth: '68px', maxWidth: '76px' }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="w-14 h-14 bg-gray-800 border border-gray-600 rounded-xl flex items-center justify-center hover:bg-gray-700 hover:border-gray-400 transition-colors cursor-pointer group relative shadow-sm"
          title={item.name}
        >
          {/* Display boxed app icons only (no text labels). */}
          <div className="text-gray-400 group-hover:text-white flex flex-col items-center justify-center w-full h-full p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-full h-full" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </div>
        </div>
      ))}

      {/* Permanent empty '+ Slot' button */}
      <button
        className="w-14 h-14 bg-transparent border-2 border-dashed border-gray-600 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:text-white hover:border-white transition-colors cursor-pointer flex-shrink-0"
        title="Add new shortcut"
      >
        <span className="text-xs font-medium leading-none">+ Slot</span>
      </button>
    </div>
  );
};

export default Submenu;
