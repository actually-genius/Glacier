export type DeviceThemeId = 'purple' | 'blue' | 'green' | 'grey' | 'white';

export interface ThemeMeta {
  id: DeviceThemeId;
  name: string;
  subtitle: string;
  isLight?: boolean;
  swatches: {
    bg: string;
    surface: string;
    accent: string;
    highlight: string;
    text: string;
    border: string;
  };
}

export const DEVICE_THEMES: ThemeMeta[] = [
  {
    id: 'purple',
    name: 'Dark Purple',
    subtitle: 'Default studio violet',
    swatches: {
      bg: '#0c0914',
      surface: '#161124',
      accent: '#8b5cf6',
      highlight: '#c084fc',
      text: '#f5f3ff',
      border: '#322652',
    },
  },
  {
    id: 'blue',
    name: 'Blue',
    subtitle: 'Cobalt studio dark',
    swatches: {
      bg: '#090d16',
      surface: '#111827',
      accent: '#2563eb',
      highlight: '#38bdf8',
      text: '#f0f6ff',
      border: '#253552',
    },
  },
  {
    id: 'green',
    name: 'Green',
    subtitle: 'Forest emerald dark',
    swatches: {
      bg: '#07100c',
      surface: '#0e1d16',
      accent: '#10b981',
      highlight: '#34d399',
      text: '#ecfdf5',
      border: '#204032',
    },
  },
  {
    id: 'grey',
    name: 'Normie Grey',
    subtitle: 'Neutral grey-dark mode',
    swatches: {
      bg: '#121316',
      surface: '#1b1d22',
      accent: '#71717a',
      highlight: '#d4d4d8',
      text: '#f4f4f5',
      border: '#32353e',
    },
  },
  {
    id: 'white',
    name: 'Grandparent White',
    subtitle: 'Crisp bright light mode',
    isLight: true,
    swatches: {
      bg: '#ffffff',
      surface: '#f8fafc',
      accent: '#a1a1aa',
      highlight: '#71717a',
      text: '#0f172a',
      border: '#cbd5e1',
    },
  },
];

const THEME_STORAGE_KEY = 'glacier_device_theme';
const THEME_CHOSEN_KEY = 'glacier_device_theme_chosen';

export function isValidTheme(val: unknown): val is DeviceThemeId {
  return DEVICE_THEMES.some((t) => t.id === val);
}

export function getSavedDeviceTheme(): DeviceThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidTheme(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'purple';
}

export function hasChosenDeviceTheme(): boolean {
  try {
    return localStorage.getItem(THEME_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveDeviceTheme(theme: DeviceThemeId, markChosen = true): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    if (markChosen) {
      localStorage.setItem(THEME_CHOSEN_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
  applyDeviceTheme(theme);
}

export function applyDeviceTheme(theme: DeviceThemeId): void {
  document.documentElement.setAttribute('data-theme', theme);
}

export function getThemeToastStyle(themeId: DeviceThemeId): React.CSSProperties {
  const meta = DEVICE_THEMES.find((t) => t.id === themeId) || DEVICE_THEMES[0];
  return {
    background: meta.swatches.surface,
    color: meta.swatches.text,
    border: `1px solid ${meta.swatches.accent}`,
    borderRadius: '10px',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: 600,
    boxShadow: meta.isLight
      ? '0 10px 28px rgba(15, 23, 42, 0.14)'
      : '0 10px 28px rgba(0, 0, 0, 0.5)',
  };
}
