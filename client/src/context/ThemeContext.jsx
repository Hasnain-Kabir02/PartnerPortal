import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [darkMode, setDarkMode] = useState(true); // Default to dark mode for rich aesthetics

  useEffect(() => {
    // Sync class on document root
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = async (syncWithServer = false, apiCall = null) => {
    const nextMode = !darkMode;
    setDarkMode(nextMode);

    if (syncWithServer && apiCall) {
      try {
        await apiCall(nextMode);
      } catch (err) {
        console.error('Failed to sync dark mode preference with server', err);
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ darkMode, setDarkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
