import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppHeader from "./AppHeader";
import { UserProfile, Page } from "./types";

const { width } = Dimensions.get("window");

interface Track {
  id: string;
  title: string;
  url: string;
  artist?: string;
}

interface CalmingMusicScreenProps {
  user?: UserProfile;
  onOpenMenu: () => void;
  onNavigate?: (target: Page, assessmentTitleParam?: "PSS-10" | "DASS-21") => void;
  onBack?: () => void;
  onSessionComplete?: () => void;
}

const COLOR_PALETTES: [string, string][] = [
  ["#22a6d6", "#0f5e80"],
  ["#a347ba", "#5b2482"],
  ["#3f7d3f", "#1f4d1f"],
  ["#e0a82e", "#c0392b"],
];

const formatTrackUrl = (url: string): string => {
  if (!url) return "";
  if (url.includes("127.0.0.1:8000") || url.includes("localhost:8000")) {
    return url.replace("127.0.0.1:8000", "10.0.2.2:8000").replace("localhost:8000", "10.0.2.2:8000");
  }
  return url;
};

const formatTime = (secondsTotal: number): string => {
  if (!secondsTotal || isNaN(secondsTotal) || secondsTotal <= 0) return "00:00";
  const roundedSeconds = Math.floor(secondsTotal);
  const minutes = Math.floor(roundedSeconds / 60);
  const seconds = roundedSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

export default function CalmingMusicScreen({
  user,
  onOpenMenu,
  onNavigate,
  onBack,
  onSessionComplete,
}: CalmingMusicScreenProps) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const sessionCompletedRef = useRef<Record<string, boolean>>({});
  const progressBarRef = useRef<View>(null);

  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    const fetchMusic = async () => {
      try {
        const token = await AsyncStorage.getItem("userToken");
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await axios.get<any[]>("http://10.0.2.2:8000/api/wellness/music/", { headers });

        const formattedTracks: Track[] = response.data.map((item) => ({
          id: String(item.id),
          title: item.title,
          url: item.audio_file || item.audio_url || item.url || "",
          artist: item.artist || "Natural relaxation",
        }));

        setTracks(formattedTracks);
      } catch (err: any) {
        console.warn("Backend fetch failed. Connection Details:", err.response?.data || err.message);
        setTracks([
          {
            id: "1",
            title: "Ocean Waves",
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
            artist: "Natural relaxation",
          },
          {
            id: "2",
            title: "Rain Sounds",
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
            artist: "Natural relaxation",
          },
          {
            id: "3",
            title: "Forest Ambiance",
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
            artist: "Natural relaxation",
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchMusic();
  }, []);

  const currentTrack = tracks[trackIndex];

  useEffect(() => {
    if (player && currentTrack?.url) {
      try {
        const formattedUrl = formatTrackUrl(currentTrack.url);
        player.replace({ uri: formattedUrl });
        player.play();
      } catch (err) {
        console.warn("Failed to switch track source:", err);
      }
    }
  }, [trackIndex, currentTrack?.url, player]);

  useEffect(() => {
    if (status?.playing && currentTrack && !sessionCompletedRef.current[currentTrack.id]) {
      sessionCompletedRef.current[currentTrack.id] = true;
      if (onSessionComplete) {
        onSessionComplete();
      }
    }
  }, [status?.playing, currentTrack, onSessionComplete]);

  const handlePlayPause = () => {
    if (!player) return;
    try {
      const currentTime = status?.currentTime ?? 0;
      const duration = status?.duration ?? 0;

      const isFinished = duration > 0 && currentTime >= duration - 0.5;

      if (isFinished) {
        player.seekTo(0);
        player.play();
      } else if (status?.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch (err) {
      Alert.alert("Playback Error", "Failed to toggle audio playback.");
    }
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    setTrackIndex((prev) => (prev < tracks.length - 1 ? prev + 1 : 0));
  };

  const handlePrevious = () => {
    if (tracks.length === 0) return;
    setTrackIndex((prev) => (prev > 0 ? prev - 1 : tracks.length - 1));
  };

  const selectTrackDirectly = (index: number) => {
    setTrackIndex(index);
  };

  const handleProgressBarPress = (event: any) => {
    const duration = status?.duration ?? 0;
    if (!player || duration <= 0) return;

    const touchX = event.nativeEvent.locationX;

    progressBarRef.current?.measure((x, y, widthMeasured) => {
      if (widthMeasured > 0) {
        const percentage = touchX / widthMeasured;
        const targetTime = Math.max(0, Math.min(percentage * duration, duration));
        player.seekTo(targetTime);
      }
    });
  };

  if (loading && tracks.length === 0) {
    return (
      <View className="flex-1 justify-center items-center bg-blue-300 dark:bg-slate-900">
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text className="mt-2.5 text-base text-blue-900 dark:text-sky-300 font-semibold">
          Loading calming tracks...
        </Text>
      </View>
    );
  }

  const currentTime = status?.currentTime ?? 0;
  const duration = status?.duration ?? 0;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <View className="flex-1 bg-blue-300 dark:bg-slate-900">
      {/* Dynamic Theme Gradients */}
      <View
        pointerEvents="none"
        className="absolute top-0 left-0 right-0 h-[55%] bg-blue-300 dark:bg-slate-900 -z-10"
      />
      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 h-[45%] bg-emerald-200 dark:bg-slate-800 -z-10"
      />

      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <AppHeader
          userName={user?.name || "User"}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate && onNavigate("profile" as Page)}
        />

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48, alignItems: "center" }}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} className="self-start my-2">
            <Text className="text-blue-900 dark:text-sky-300 font-medium text-sm">← Back</Text>
          </TouchableOpacity>

          <Text className="text-3xl font-semibold text-blue-900 dark:text-sky-100 text-center mt-2">
            Take a moment
          </Text>
          <Text className="text-base text-slate-600 dark:text-slate-300 mt-2 mb-7 text-center">
            Calming audio experience
          </Text>

          {currentTrack ? (
            <>
              {/* Central Album Artwork */}
              <View
                className="rounded-3xl justify-center items-center shadow-lg mb-5"
                style={{
                  width: width * 0.55,
                  height: width * 0.55,
                  backgroundColor: COLOR_PALETTES[trackIndex % COLOR_PALETTES.length][0],
                }}
              >
                <Ionicons name="musical-notes-sharp" size={100} color="#FFFFFF" />
              </View>

              {/* Title & Artist */}
              <Text className="text-2xl font-bold text-slate-800 dark:text-slate-100 text-center">
                {currentTrack.title}
              </Text>
              <Text className="text-sm text-slate-600 dark:text-slate-300 mt-2 mb-5">
                {currentTrack.artist}
              </Text>

              {/* Interactive Seek Bar */}
              <View className="w-full px-2 mb-6">
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={handleProgressBarPress}
                  className="w-full h-8 justify-center"
                >
                  <View
                    ref={progressBarRef}
                    className="w-full h-1.5 bg-blue-900/20 dark:bg-sky-200/20 rounded-full relative"
                  >
                    <View
                      className="h-full bg-blue-900 dark:bg-sky-400 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                    <View
                      className="absolute w-3.5 h-3.5 rounded-full bg-blue-900 dark:bg-sky-400 -top-1 -ml-1.5"
                      style={{ left: `${progressPercent}%` }}
                    />
                  </View>
                </TouchableOpacity>

                <View className="flex-row justify-between mt-1">
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {formatTime(currentTime)}
                  </Text>
                  <Text className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {formatTime(duration)}
                  </Text>
                </View>
              </View>

              {/* Navigation Media Controls */}
              <View className="flex-row items-center justify-center gap-6 mb-8">
                <TouchableOpacity
                  onPress={handlePrevious}
                  activeOpacity={0.8}
                  className="w-15 h-15 rounded-xl bg-gray-500 dark:bg-slate-700 justify-center items-center border border-gray-400 dark:border-slate-600 shadow-md"
                >
                  <Ionicons name="play-back-sharp" size={28} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handlePlayPause}
                  activeOpacity={0.8}
                  className="w-15 h-15 rounded-xl bg-gray-500 dark:bg-slate-700 justify-center items-center border border-gray-400 dark:border-slate-600 shadow-md"
                >
                  <Ionicons
                    name={status?.playing ? "pause-sharp" : "play-sharp"}
                    size={32}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNext}
                  activeOpacity={0.8}
                  className="w-15 h-15 rounded-xl bg-gray-500 dark:bg-slate-700 justify-center items-center border border-gray-400 dark:border-slate-600 shadow-md"
                >
                  <Ionicons name="play-forward-sharp" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Bottom Quick-Select Grid */}
              <View className="flex-row flex-wrap justify-between w-full">
                {tracks.map((track, i) => {
                  const isSelected = i === trackIndex;
                  return (
                    <TouchableOpacity
                      key={track.id}
                      onPress={() => selectTrackDirectly(i)}
                      activeOpacity={0.8}
                      className={`w-[48%] py-6 px-3 rounded-2xl mb-4 items-center justify-center elevation-3 ${
                        isSelected ? "border-2 border-white" : ""
                      }`}
                      style={{
                        backgroundColor: COLOR_PALETTES[i % COLOR_PALETTES.length][0],
                      }}
                    >
                      <Text className="text-white font-semibold text-sm text-center">
                        {track.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <Text className="text-center mt-10 text-slate-600 dark:text-slate-300 text-base">
              No calming music tracks found.
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}