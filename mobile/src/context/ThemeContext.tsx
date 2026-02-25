import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MD3DarkTheme,
  MD3LightTheme,
  adaptNavigationTheme,
} from 'react-native-paper';
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
} from '@react-navigation/native';

const lightColors = {
  primary: '#DC2626',
  primaryContainer: '#FEE2E2',
  secondary: '#B91C1C',
  secondaryContainer: '#FECACA',
  tertiary: '#F59E0B',
  tertiaryContainer: '#FEF3C7',
  surface: '#FFFFFF',
  surfaceVariant: '#F1F5F9',
  background: '#F8FAFC',
  error: '#EF4444',
  errorContainer: '#FEE2E2',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#7F1D1D',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#7F1D1D',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#78350F',
  onSurface: '#1E293B',
  onSurfaceVariant: '#64748B',
  onBackground: '#1E293B',
  onError: '#FFFFFF',
  outline: '#CBD5E1',
  outlineVariant: '#E2E8F0',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#1E293B',
  inverseOnSurface: '#F8FAFC',
  inversePrimary: '#FCA5A5',
  elevation: {
    level0: 'transparent',
    level1: '#FFFFFF',
    level2: '#F8FAFC',
    level3: '#F1F5F9',
    level4: '#E2E8F0',
    level5: '#CBD5E1',
  },
  surfaceDisabled: 'rgba(30, 41, 59, 0.12)',
  onSurfaceDisabled: 'rgba(30, 41, 59, 0.38)',
  backdrop: 'rgba(30, 41, 59, 0.4)',
  // Custom risk colors
  success: '#10B981',
  successContainer: '#D1FAE5',
  onSuccess: '#FFFFFF',
  warning: '#F59E0B',
  warningContainer: '#FEF3C7',
  onWarning: '#FFFFFF',
  caution: '#F97316',
  cautionContainer: '#FFEDD5',
  onCaution: '#FFFFFF',
  danger: '#EF4444',
  dangerContainer: '#FEE2E2',
  onDanger: '#FFFFFF',
  // Card and surface
  card: '#FFFFFF',
  cardElevated: '#FFFFFF',
};

const darkColors = {
  primary: '#F87171',
  primaryContainer: '#991B1B',
  secondary: '#FCA5A5',
  secondaryContainer: '#7F1D1D',
  tertiary: '#FBBF24',
  tertiaryContainer: '#92400E',
  surface: '#1E293B',
  surfaceVariant: '#334155',
  background: '#0F172A',
  error: '#F87171',
  errorContainer: '#7F1D1D',
  onPrimary: '#450A0A',
  onPrimaryContainer: '#FEE2E2',
  onSecondary: '#450A0A',
  onSecondaryContainer: '#FECACA',
  onTertiary: '#451A03',
  onTertiaryContainer: '#FEF3C7',
  onSurface: '#F1F5F9',
  onSurfaceVariant: '#94A3B8',
  onBackground: '#F1F5F9',
  onError: '#7F1D1D',
  outline: '#475569',
  outlineVariant: '#334155',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#F1F5F9',
  inverseOnSurface: '#1E293B',
  inversePrimary: '#DC2626',
  elevation: {
    level0: 'transparent',
    level1: '#1E293B',
    level2: '#273549',
    level3: '#334155',
    level4: '#3E4C63',
    level5: '#475569',
  },
  surfaceDisabled: 'rgba(241, 245, 249, 0.12)',
  onSurfaceDisabled: 'rgba(241, 245, 249, 0.38)',
  backdrop: 'rgba(15, 23, 42, 0.7)',
  // Custom risk colors
  success: '#34D399',
  successContainer: '#065F46',
  onSuccess: '#FFFFFF',
  warning: '#FBBF24',
  warningContainer: '#92400E',
  onWarning: '#000000',
  caution: '#FB923C',
  cautionContainer: '#9A3412',
  onCaution: '#FFFFFF',
  danger: '#F87171',
  dangerContainer: '#991B1B',
  onDanger: '#FFFFFF',
  // Card and surface
  card: '#1E293B',
  cardElevated: '#273549',
};

const customLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...lightColors,
  },
  roundness: 12,
};

const customDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...darkColors,
  },
  roundness: 12,
};

const { LightTheme: NavLight, DarkTheme: NavDark } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
  reactNavigationDark: NavigationDarkTheme,
});

export const CombinedLightTheme = {
  ...NavLight,
  ...customLightTheme,
  colors: {
    ...NavLight.colors,
    ...customLightTheme.colors,
  },
};

export const CombinedDarkTheme = {
  ...NavDark,
  ...customDarkTheme,
  colors: {
    ...NavDark.colors,
    ...customDarkTheme.colors,
  },
};

type ThemeType = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: typeof CombinedLightTheme | typeof CombinedDarkTheme;
  themeType: ThemeType;
  isDark: boolean;
  setThemeType: (type: ThemeType) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeType, setThemeTypeState] = useState<ThemeType>('system');

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const saved = await AsyncStorage.getItem('theme');
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        setThemeTypeState(saved as ThemeType);
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const setThemeType = async (type: ThemeType) => {
    setThemeTypeState(type);
    try {
      await AsyncStorage.setItem('theme', type);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const toggleTheme = () => {
    const newType = isDark ? 'light' : 'dark';
    setThemeType(newType);
  };

  const isDark =
    themeType === 'dark' || (themeType === 'system' && systemColorScheme === 'dark');

  const theme = isDark ? CombinedDarkTheme : CombinedLightTheme;

  return (
    <ThemeContext.Provider value={{ theme, themeType, isDark, setThemeType, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
