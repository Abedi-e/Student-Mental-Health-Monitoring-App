import React, { useState, useEffect, useRef } from "react";
import { 
  View, 
  Text, 
  ActivityIndicator, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  Dimensions, 
  ScrollView 
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context"; // FIXED: Replaced deprecated RN import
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

// Formats seconds into MM:SS format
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

  // Initialize player with 500ms status update interval
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  // Fetch tracks from backend with reliable fallback testing URLs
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
        // FIXED: Replaced fallback empty URLs with reachable demo URLs so the audio player still runs in offline/dev-test mode
        setTracks([
          { 
            id: "1", 
            title: "Ocean Waves", 
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", 
            artist: "Natural relaxation" 
          },
          { 
            id: "2", 
            title: "Rain Sounds", 
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", 
            artist: "Natural relaxation" 
          },
          { 
            id: "3", 
            title: "Forest Ambiance", 
            url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", 
            artist: "Natural relaxation" 
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchMusic();
  }, []);

  const currentTrack = tracks[trackIndex];

  // Smooth track swapping + Autoplay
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

  // Session complete tracking
  useEffect(() => {
    if (status?.playing && currentTrack && !sessionCompletedRef.current[currentTrack.id]) {
      sessionCompletedRef.current[currentTrack.id] = true;
      if (onSessionComplete) {
        onSessionComplete();
      }
    }
  }, [status?.playing, currentTrack]);

  const handlePlayPause = () => {
    if (!player) return;
    try {
      const currentTime = status?.currentTime ?? 0;
      const duration = status?.duration ?? 0;
      
      const isFinished = duration > 0 && currentTime >= (duration - 0.5);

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

  // Interactive seek implementation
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
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading calming tracks...</Text>
      </View>
    );
  }

  const currentTime = status?.currentTime ?? 0;
  const duration = status?.duration ?? 0;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <View style={styles.container}>
      {/* FIXED: pointerEvents="none" makes sure background fills do not hijack touches on header elements */}
      <View style={styles.gradientTop} pointerEvents="none" />
      <View style={styles.gradientBottom} pointerEvents="none" />

      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <AppHeader 
          userName={user?.name || "User"} 
          onMenuPress={onOpenMenu} 
          onAvatarPress={() => onNavigate && onNavigate("profile" as Page)} 
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Take a moment</Text>
          <Text style={styles.subtitle}>Calming audio experience</Text>

          {currentTrack ? (
            <>
              {/* Central Album Artwork */}
              <View style={[
                styles.artContainer, 
                { backgroundColor: COLOR_PALETTES[trackIndex % COLOR_PALETTES.length][0] }
              ]}>
                <Ionicons name="musical-notes-sharp" size={100} color="#FFFFFF" />
              </View>

              {/* Title & Artist */}
              <Text style={styles.trackTitle}>{currentTrack.title}</Text>
              <Text style={styles.artistText}>{currentTrack.artist}</Text>

              {/* Custom Non-Crashing Interactive Seek Bar */}
              <View style={styles.progressContainer}>
                <TouchableOpacity 
                  activeOpacity={1} 
                  onPress={handleProgressBarPress}
                  style={styles.progressBarWrapper}
                >
                  <View ref={progressBarRef} style={styles.progressBarBackground}>
                    <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
                    <View style={[styles.progressBarThumb, { left: `${progressPercent}%` }]} />
                  </View>
                </TouchableOpacity>
                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
                  <Text style={styles.timeText}>{formatTime(duration)}</Text>
                </View>
              </View>

              {/* Navigation Media Controls */}
              <View style={styles.controlsRow}>
                <TouchableOpacity onPress={handlePrevious} style={styles.controlButton}>
                  <Ionicons name="play-back-sharp" size={28} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity onPress={handlePlayPause} style={styles.controlButton}>
                  <Ionicons name={status?.playing ? "pause-sharp" : "play-sharp"} size={32} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity onPress={handleNext} style={styles.controlButton}>
                  <Ionicons name="play-forward-sharp" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Bottom Quick-Select Grid */}
              <View style={styles.trackGrid}>
                {tracks.map((track, i) => (
                  <TouchableOpacity 
                    key={track.id} 
                    onPress={() => selectTrackDirectly(i)} 
                    activeOpacity={0.8} 
                    style={[
                      styles.trackTile, 
                      { backgroundColor: COLOR_PALETTES[i % COLOR_PALETTES.length][0] },
                      i === trackIndex && styles.trackTileSelected
                    ]}
                  >
                    <Text style={styles.trackTileText}>{track.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>No calming music tracks found.</Text>
          )}

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#93C5FD",
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    alignItems: "center",
  },
  gradientTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "55%",
    backgroundColor: "#93C5FD", 
    zIndex: -1,
  },
  gradientBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "45%",
    backgroundColor: "#A7F3D0", 
    zIndex: -1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#93C5FD",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#1E3A8A",
    fontWeight: "600",
  },
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 8,
    marginTop: 8,
  },
  backText: {
    color: "#1E3A8A",
    fontWeight: "500",
    fontSize: 14,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "600",
    color: "#1E3A8A",
    textAlign: "center",
    marginTop: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#4a5a6a",
    marginTop: 8,
    marginBottom: 28,
    textAlign: "center",
  },
  artContainer: {
    width: width * 0.55,
    height: width * 0.55,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 20,
  },
  trackTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1E293B",
    textAlign: "center",
  },
  artistText: {
    fontSize: 15,
    color: "#4a5a6a",
    marginTop: 8,
    marginBottom: 20,
  },
  progressContainer: {
    width: "100%",
    paddingHorizontal: 8,
    marginBottom: 24,
  },
  progressBarWrapper: {
    width: "100%",
    height: 30,
    justifyContent: "center",
  },
  progressBarBackground: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(30, 58, 138, 0.2)",
    borderRadius: 3,
    position: "relative",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#1E3A8A",
    borderRadius: 3,
  },
  progressBarThumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#1E3A8A",
    top: -4,
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  timeText: {
    fontSize: 12,
    color: "#4a5a6a",
    fontWeight: "500",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    marginBottom: 32,
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: "#6B7280",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#9CA3AF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  trackGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    width: "100%",
  },
  trackTile: {
    width: "48%",
    paddingVertical: 24,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  trackTileSelected: {
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  trackTileText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
    textAlign: "center",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    color: "#4a5a6a",
    fontSize: 16,
  },
});