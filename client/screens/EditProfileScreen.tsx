import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, Pressable, Platform } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { Image } from "expo-image";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Input } from "@/components/Input";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export default function EditProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [location, setLocation] = useState(user?.location || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <ThemedText style={styles.cancelButton}>Cancel</ThemedText>
        </Pressable>
      ),
      headerRight: () => (
        <Pressable onPress={handleSave} disabled={isSaving} hitSlop={8}>
          {isSaving ? (
            <ActivityIndicator color={Colors.dark.primary} size="small" />
          ) : (
            <ThemedText style={styles.saveButton}>Save</ThemedText>
          )}
        </Pressable>
      ),
    });
  }, [navigation, isSaving, displayName, bio, location]);

  const handlePickPhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    setIsUploading(true);
    try {
      const asset = result.assets[0];

      if (Platform.OS === "web") {
        const formData = new FormData();
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        formData.append("file", blob, "avatar.jpg");

        const uploadResponse = await fetch(`${getApiUrl()}/api/upload`, {
          method: "POST",
          body: formData,
        });

        if (!uploadResponse.ok) throw new Error("Upload failed");
        const data = await uploadResponse.json();
        setAvatarUrl(data.url);
      } else {
        const uploadResult = await FileSystem.uploadAsync(
          `${getApiUrl()}/api/upload`,
          asset.uri,
          {
            uploadType: FileSystem.FileSystemUploadType.MULTIPART,
            fieldName: "file",
            mimeType: asset.mimeType || "image/jpeg",
          }
        );

        if (uploadResult.status < 200 || uploadResult.status >= 300) {
          throw new Error("Upload failed");
        }
        const data = JSON.parse(uploadResult.body);
        setAvatarUrl(data.url);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to upload photo:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await updateUser({
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
        avatarUrl: avatarUrl || undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to update profile:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <View style={styles.avatarSection}>
        <Pressable onPress={handlePickPhoto} disabled={isUploading} testID="button-change-photo">
          {avatarUrl ? (
            <View style={styles.avatarContainer}>
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
              <View style={styles.avatarOverlay}>
                {isUploading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Feather name="camera" size={20} color="#FFFFFF" />
                )}
              </View>
            </View>
          ) : (
            <View style={styles.avatarPlaceholder}>
              {isUploading ? (
                <ActivityIndicator color={Colors.dark.textSecondary} size="small" />
              ) : (
                <Feather name="camera" size={32} color={Colors.dark.textSecondary} />
              )}
            </View>
          )}
        </Pressable>
        <Pressable onPress={handlePickPhoto} disabled={isUploading} hitSlop={8}>
          <ThemedText style={styles.changePhotoText}>
            {isUploading ? "Uploading..." : "Change Photo"}
          </ThemedText>
        </Pressable>
      </View>

      <Input
        label="Display Name"
        placeholder="Your display name"
        value={displayName}
        onChangeText={setDisplayName}
        leftIcon="user"
        testID="input-display-name"
      />

      <Input
        label="Bio"
        placeholder="Tell us about yourself"
        value={bio}
        onChangeText={setBio}
        multiline
        numberOfLines={3}
        leftIcon="file-text"
        testID="input-bio"
      />

      <Input
        label="Location"
        placeholder="Your city or location"
        value={location}
        onChangeText={setLocation}
        leftIcon="map-pin"
        testID="input-location"
      />
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    overflow: "hidden",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 32,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  changePhotoText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.primary,
    marginTop: Spacing.sm,
  },
  cancelButton: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
  },
  saveButton: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.primary,
  },
});
