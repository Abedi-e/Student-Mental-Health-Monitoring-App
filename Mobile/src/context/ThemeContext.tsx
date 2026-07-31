import React, { createContext, useContext, useState, useEffect } from "react";
import { useColorScheme } from "nativewind";
import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

type ThemeMode = "light" | "dark" | "system";

interface ThemeContextType {
  colorScheme: "light" | "dark";
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");

  const applyTheme = (mode: ThemeMode) => {
    if (mode === "system") {
      const systemScheme = Appearance.getColorScheme();
      setColorScheme(systemScheme === "dark" ? "dark" : "light");
    } else {
      setColorScheme(mode);
    }
  };

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem("app_theme");
        if (savedTheme) {
          const mode = savedTheme as ThemeMode;
          setThemeModeState(mode);
          applyTheme(mode);
        } else {
          applyTheme("system");
        }
      } catch (e) {
        console.warn("Failed to load theme preference:", e);
      }
    };

    loadTheme();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    applyTheme(mode);
    try {
      await AsyncStorage.setItem("app_theme", mode);
    } catch (e) {
      console.warn("Failed to save theme preference:", e);
    }
  };

  const toggleTheme = () => {
    const nextTheme = colorScheme === "dark" ? "light" : "dark";
    setThemeMode(nextTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        colorScheme: colorScheme === "dark" ? "dark" : "light",
        themeMode,
        setThemeMode,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};