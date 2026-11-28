import React from 'react';
import { Moon, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'sai-sri-theme';

function getInitialTheme() {
  const activeTheme = document.documentElement.dataset.theme;
  if (activeTheme === 'light' || activeTheme === 'dark') return activeTheme;

  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  } catch (error) {
    console.error('Unable to read the saved theme preference.', error);
  }

  return 'light';
}

export default function ThemeToggle() {
  const [theme, setTheme] = React.useState(getInitialTheme);

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    setTheme(nextTheme);

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error('Unable to save the theme preference.', error);
    }
  }

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={label}
      aria-pressed={theme === 'dark'}
      title={label}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      <span className="theme-toggle-label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
