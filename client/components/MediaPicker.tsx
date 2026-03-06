import React from "react";
import { View, StyleSheet, Image, Pressable, ActivityIndicator, ScrollView, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

interface MediaItem {
  uri: string;
  type: "image" | "video";
}

interface MediaPickerProps {
  media: MediaItem[];
  onMediaChange: (media: MediaItem[]) => void;
  maxItems?: number;
  isUploading?: boolean;
}

export function MediaPicker({ media, onMediaChange, maxItems = 5, isUploading = false }: MediaPickerProps) {
  const handlePickMedia = async () => {
    if (media.length >= maxItems) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      selectionLimit: maxItems - media.length,
      quality: 0.8,
    });

    if (result.canceled || !result.assets) return;

    const newMedia: MediaItem[] = result.assets.map((asset) => ({
      uri: asset.uri,
      type: asset.type === "video" ? "video" : "image",
    }));

    onMediaChange([...media, ...newMedia].slice(0, maxItems));
  };

  const handleRemove = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onMediaChange(media.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.container}>
      <ThemedText style={styles.label}>Photos & Videos</ThemedText>
      <ThemedText style={styles.subtitle}>
        Add up to {maxItems} photos or videos from the show
      </ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
        <View style={styles.mediaRow}>
          {media.map((item, index) => (
            <View key={`${item.uri}-${index}`} style={styles.mediaItem}>
              <Image source={{ uri: item.uri }} style={styles.mediaImage} />
              {item.type === "video" ? (
                <View style={styles.videoOverlay}>
                  <Feather name="play-circle" size={24} color="#FFFFFF" />
                </View>
              ) : null}
              <Pressable
                style={styles.removeButton}
                onPress={() => handleRemove(index)}
                hitSlop={8}
                testID={`button-remove-media-${index}`}
              >
                <Feather name="x" size={14} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
          {media.length < maxItems ? (
            <Pressable
              style={styles.addButton}
              onPress={handlePickMedia}
              disabled={isUploading}
              testID="button-add-media"
            >
              {isUploading ? (
                <ActivityIndicator size="small" color={Colors.dark.primary} />
              ) : (
                <>
                  <Feather name="camera" size={24} color={Colors.dark.primary} />
                  <ThemedText style={styles.addText}>Add</ThemedText>
                </>
              )}
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.md,
  },
  scrollView: {
    marginHorizontal: -Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  mediaRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  mediaItem: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  mediaImage: {
    width: "100%",
    height: "100%",
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  addButton: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderStyle: "dashed",
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addText: {
    fontSize: 13,
    color: Colors.dark.primary,
    fontWeight: "600",
  },
});
