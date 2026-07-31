import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  Pressable,
} from "react-native";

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

export default function FloatingActionMenu({
  onBack,
  onMoodCheck,
  onTalkToCounsellor,
  onWellnessTools,
}: FloatingActionMenuProps) {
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

  const rotateDeg = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "135deg"],
  });

  return (
    <>
      {/* Semi-transparent backdrop when menu is open */}
      {expanded && (
        <Pressable
          className="absolute inset-0 bg-black/30 dark:bg-black/50 z-10"
          onPress={toggleMenu}
        />
      )}

      {/* Floating Menu Container */}
      <View
        className="absolute bottom-7 right-6 items-end z-20"
        pointerEvents="box-none"
      >
        {ACTIONS.map((action, i) => {
          const translateY = itemAnims[i].interpolate({
            inputRange: [0, 1],
            outputRange: [0, -(ITEM_SPACING * (i + 1))],
          });
          const scale = itemAnims[i].interpolate({
            inputRange: [0, 1],
            outputRange: [0.4, 1],
          });

          return (
            <Animated.View
              key={action.key}
              pointerEvents={expanded ? "auto" : "none"}
              className="absolute bottom-0 right-[7px] flex-row items-center gap-2.5"
              style={{
                opacity: itemAnims[i],
                transform: [{ translateY }, { scale }],
              }}
            >
              {/* Text Label Pill */}
              <View className="bg-sky-950 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-transparent dark:border-slate-700/60 shadow-sm">
                <Text className="text-white dark:text-sky-100 text-xs font-semibold">
                  {action.label}
                </Text>
              </View>

              {/* Individual Action Floating Button */}
              <TouchableOpacity
                onPress={() => handleActionPress(action)}
                activeOpacity={0.85}
                className={`items-center justify-center shadow-md ${
                  action.emphasized
                    ? "w-12 h-12 rounded-full bg-sky-950 dark:bg-sky-600"
                    : "w-11 h-11 rounded-full bg-sky-400 dark:bg-slate-700"
                }`}
              >
                <Text className="text-lg">{action.icon}</Text>
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* Main Floating Trigger Button */}
        <TouchableOpacity
          onPress={toggleMenu}
          activeOpacity={0.85}
          className="w-[58px] h-[58px] rounded-full bg-sky-950 dark:bg-sky-600 items-center justify-center shadow-lg border border-transparent dark:border-sky-400/30"
        >
          <Animated.Text
            className="text-white text-3xl font-light leading-7"
            style={{ transform: [{ rotate: rotateDeg }] }}
          >
            +
          </Animated.Text>
        </TouchableOpacity>
      </View>
    </>
  );
}