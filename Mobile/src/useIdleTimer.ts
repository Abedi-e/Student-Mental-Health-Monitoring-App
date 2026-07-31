import { useEffect, useRef } from "react";
import { AppState, AppStateStatus, PanResponder } from "react-native";

const IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes in milliseconds

interface UseIdleTimerProps {
  onTimeout: () => void;
  enabled?: boolean;
}

export function useIdleTimer({ onTimeout, enabled = true }: UseIdleTimerProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // Reset the 10-minute timer whenever the user interacts
  const resetTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (enabled) {
      timerRef.current = setTimeout(() => {
        onTimeout();
      }, IDLE_TIMEOUT_MS);
    }
  };

  // Listen for active screen touches
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        resetTimer();
        return false; // Don't block touch events from reaching child buttons/inputs
      },
      onMoveShouldSetPanResponderCapture: () => {
        resetTimer();
        return false;
      },
    })
  ).current;

  useEffect(() => {
    resetTimer();

    // Reset or handle timer when user backgrounds/foregrounds the app
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        resetTimer();
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      subscription.remove();
    };
  }, [enabled]);

  return { panHandlers: panResponder.panHandlers, resetTimer };
}