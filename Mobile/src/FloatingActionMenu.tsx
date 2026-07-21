import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity, Animated, Easing, Pressable, StyleSheet } from "react-native";

interface FloatingActionMenuProps {
  onBack: () => void;
  onMoodCheck: () => void;
  onTalkToCounsellor: () => void;
  onWellnessTools: () => void;
}

interface ActionItem {
  key: string;
  icon: string;
  label: string;
  onPress: () => void;
  emphasized?: boolean;
}

const ITEM_SPACING = 62;

export default function FloatingActionMenu({ onBack, onMoodCheck, onTalkToCounsellor, onWellnessTools }: FloatingActionMenuProps) {
  const [expanded, setExpanded] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const ACTIONS: ActionItem[] = [
    { key: "back", icon: "↩", label: "Back", onPress: onBack, emphasized: true },
    { key: "mood", icon: "😊", label: "Mood Check", onPress: onMoodCheck },
    { key: "chat", icon: "💬", label: "Counsellor", onPress: onTalkToCounsellor },
    { key: "tools", icon: "🌿", label: "Wellness Tools", onPress: onWellnessTools },
  ];

  const itemAnims = useRef(ACTIONS.map(() => new Animated.Value(0))).current;

  const toggleMenu = () => {
    const next = !expanded;
    setExpanded(next);

    Animated.timing(rotateAnim, {
      toValue: next ? 1 : 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    if (next) {
      // Expanding: pop each item in with a staggered, slightly bouncy entrance.
      Animated.stagger(
        65,
        itemAnims.map((val) =>
          Animated.timing(val, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.back(1.4)),
            useNativeDriver: true,
          })
        )
      ).start();
    } else {
      // Collapsing: pull everything back in together, a bit snappier.
      Animated.parallel(
        itemAnims.map((val) =>
          Animated.timing(val, {
            toValue: 0,
            duration: 160,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          })
        )
      ).start();
    }
  };

  const handleActionPress = (action: ActionItem) => {
    toggleMenu();
    action.onPress();
  };

  const rotateDeg = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "135deg"] });

  return (
    <>
      {expanded && <Pressable style={styles.backdrop} onPress={toggleMenu} />}

      <View style={styles.container} pointerEvents="box-none">
        {ACTIONS.map((action, i) => {
          const translateY = itemAnims[i].interpolate({
            inputRange: [0, 1],
            outputRange: [0, -(ITEM_SPACING * (i + 1))],
          });
          const scale = itemAnims[i].interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });

          return (
            <Animated.View
              key={action.key}
              pointerEvents={expanded ? "auto" : "none"}
              style={[
                styles.actionRow,
                { opacity: itemAnims[i], transform: [{ translateY }, { scale }] },
              ]}
            >
              <View style={styles.labelPill}>
                <Text style={styles.labelText}>{action.label}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleActionPress(action)}
                activeOpacity={0.85}
                style={[styles.actionButton, action.emphasized && styles.actionButtonEmphasized]}
              >
                <Text style={styles.actionIcon}>{action.icon}</Text>
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        <TouchableOpacity onPress={toggleMenu} activeOpacity={0.85} style={styles.mainButton}>
          <Animated.Text style={[styles.mainIcon, { transform: [{ rotate: rotateDeg }] }]}>+</Animated.Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.25)",
    zIndex: 10,
  },
  container: {
    position: "absolute",
    bottom: 28,
    right: 24,
    alignItems: "flex-end",
    zIndex: 20,
  },
  mainButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#1b4965",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  mainIcon: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "300",
    lineHeight: 30,
  },
  actionRow: {
    position: "absolute",
    bottom: 0,
    right: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#5dade2",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 6,
  },
  actionButtonEmphasized: {
    backgroundColor: "#1b4965",
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  actionIcon: {
    fontSize: 18,
  },
  labelPill: {
    backgroundColor: "#1b4965",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  labelText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
});