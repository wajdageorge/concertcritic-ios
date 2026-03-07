import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, Pressable, Image, Platform } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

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
  const { user, updateUser, refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [location, setLocation] = useState(user?.location || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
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
  }, [navigation, isSaving, displayName, bio, location, avatarUrl]);

  const handlePickPhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      if (!permission.canAskAgain && Platform.OS !== "web") {
        try {
          const { default: { openSettings } } = await import("expo-linking");
          openSettings();
        } catch {}
      }
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    setIsUploadingPhoto(true);
    try {
      const asset = result.assets[0];
      const fileName = `avatar_${Date.now()}.jpg`;
      const formData = new FormData();
      if (Platform.OS === "web") {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        formData.append("file", blob, fileName);
      } else {
        formData.append("file", {
          uri: asset.uri,
          name: fileName,
          type: "image/jpeg",
        } as any);
      }

      const uploadRes = await fetch(`${getApiUrl()}/api/upload?type=avatar`, {
        method: "POST",
        body: formData,
      });

      if (uploadRes.ok) {
        const data = await uploadRes.json();
        setAvatarUrl(data.url);
        await updateUser({ avatarUrl: data.url });
        await refreshUser();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("Failed to upload photo:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsUploadingPhoto(false);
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
      const updates: Record<string, any> = {
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
      };
      if (avatarUrl !== (user?.avatarUrl || "")) {
        updates.avatarUrl = avatarUrl || null;
      }
      await updateUser(updates);
      await refreshUser();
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
        <Pressable onPress={handlePickPhoto} disabled={isUploadingPhoto} testID="button-change-photo">
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} resizeMode="cover" />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Feather name="user" size={32} color={Colors.dark.textSecondary} />
            </View>
          )}
          <View style={styles.cameraOverlay}>
            {isUploadingPhoto ? (
              <ActivityIndicator size="small" color={Colors.dark.text} />
            ) : (
              <Feather name="camera" size={16} color={Colors.dark.text} />
            )}
          </View>
        </Pressable>
        <Pressable onPress={handlePickPhoto} disabled={isUploadingPhoto}>
          <ThemedText style={styles.changePhotoText}>Change Photo</ThemedText>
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
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraOverlay: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.dark.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  changePhotoText: {
    fontSize: 14,
    color: Colors.dark.primary,
    marginTop: Spacing.sm,
    fontWeight: "600",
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
