import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';

const DisplayContext = createContext({ theme: 'dark', hidden: false });

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function DisplayProvider({ children }) {
  const [theme, setTheme] = useState(() => (read('bt.theme') === 'light' ? 'light' : 'dark'));
  const [hidden, setHidden] = useState(() => read('bt.hideAmounts') === 'true');

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.toggleAttribute('data-hide-amounts', hidden);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#F3F6F5' : '#0B0F0F');
    try {
      localStorage.setItem('bt.theme', theme);
      localStorage.setItem('bt.hideAmounts', String(hidden));
    } catch {
      // Preferences still work for this tab when storage is blocked.
    }
  }, [theme, hidden]);

  const value = useMemo(
    () => ({
      theme,
      hidden,
      toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
      toggleAmounts: () => setHidden((current) => !current),
    }),
    [theme, hidden]
  );
  return <DisplayContext.Provider value={value}>{children}</DisplayContext.Provider>;
}

export function useDisplay() {
  return useContext(DisplayContext);
}
