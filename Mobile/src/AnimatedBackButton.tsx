import React, { useEffect, useRef } from "react";
import { Animated, TouchableOpacity, Easing, StyleSheet } from "react-native";
// SWAPPED: Changed ArrowLeft to ChevronLeft for a cleaner, rounder aesthetic
import { ChevronLeft as ChevronLeftIcon } from "lucide-react-native";

const ChevronLeft = ChevronLeftIcon as any;

interface AnimatedBackButtonProps {
  onPress: () => void;
}

export default function AnimatedBackButton({ onPress }: AnimatedBackButtonProps) {
  const pressScale = useRef(new Animated.Value(1)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(pressScale, { toValue: 0.88, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const entranceScale = entrance.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const entranceOpacity = entrance;

  return (
    <Animated.View style={{ opacity: entranceOpacity, transform: [{ scale: entranceScale }] }}>
      <TouchableOpacity onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} style={styles.floatingBackButton} activeOpacity={1}>
        <Animated.View style={[styles.backButtonInner, { transform: [{ scale: pressScale }] }]}>
          {/* UPDATED: Using ChevronLeft with bumped up size to perfectly complement the circle */}
          <ChevronLeft size={22} color="#17496E" style={styles.iconStyle} />
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  floatingBackButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#D9E8F5",
    shadowColor: "#17496E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  // ADDED: Minor visual centering tweak for the chevron icon geometry
  iconStyle: {
    marginRight: 2, 
  },
});