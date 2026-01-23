import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, Image, Pressable, Alert, Platform } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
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
  const [avatarUri, setAvatarUri] = useState<string | undefined>(user?.avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <HeaderButton onPress={() => navigation.goBack()}>
          <ThemedText style={styles.cancelButton}>Cancel</ThemedText>
        </HeaderButton>
      ),
      headerRight: () => (
        <HeaderButton onPress={handleSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator color={Colors.dark.primary} size="small" />
          ) : (
            <ThemedText style={styles.saveButton}>Save</ThemedText>
          )}
        </HeaderButton>
      ),
    });
  }, [navigation, isSaving, displayName, bio, location]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== "granted") {
      if (Platform.OS !== "web") {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photo library to change your profile photo.",
          [{ text: "OK" }]
        );
      }
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setAvatarUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== "granted") {
      if (Platform.OS !== "web") {
        Alert.alert(
          "Permission Required",
          "Please allow camera access to take a profile photo.",
          [{ text: "OK" }]
        );
      }
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleAvatarPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (Platform.OS === "web") {
      pickImage();
      return;
    }

    Alert.alert(
      "Change Profile Photo",
      "Choose how you'd like to update your photo",
      [
        { text: "Take Photo", onPress: takePhoto },
        { text: "Choose from Library", onPress: pickImage },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    try {
      setIsUploadingImage(true);
      
      const formData = new FormData();
      
      if (Platform.OS === "web") {
        if (uri.startsWith("blob:") || uri.startsWith("data:")) {
          const response = await fetch(uri);
          const blob = await response.blob();
          const file = new File([blob], "avatar.jpg", { type: blob.type || "image/jpeg" });
          formData.append("file", file);
        } else {
          const response = await fetch(uri);
          const blob = await response.blob();
          formData.append("file", blob, "avatar.jpg");
        }
      } else {
        const filename = uri.split("/").pop() || "avatar.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";
        
        formData.append("file", {
          uri,
          name: filename,
          type,
        } as any);
      }

      const uploadResponse = await fetch(`${getApiUrl()}/api/upload`, {
        method: "POST",
        body: formData,
      });

      if (uploadResponse.ok) {
        const data = await uploadResponse.json();
        return data.url;
      }
      console.error("Upload failed:", await uploadResponse.text());
      return null;
    } catch (error) {
      console.error("Failed to upload image:", error);
      return null;
    } finally {
      setIsUploadingImage(false);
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
      let finalAvatarUrl = avatarUri;
      
      const needsUpload = avatarUri && 
        avatarUri !== user?.avatarUrl && 
        (avatarUri.startsWith("file://") || avatarUri.startsWith("blob:") || avatarUri.startsWith("data:"));
      
      if (needsUpload) {
        const uploadedUrl = await uploadImage(avatarUri);
        if (uploadedUrl) {
          finalAvatarUrl = uploadedUrl;
        }
      }

      await updateUser({
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
        avatarUrl: finalAvatarUrl,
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
        <Pressable onPress={handleAvatarPress} style={styles.avatarContainer} testID="button-change-avatar">
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Feather name="user" size={40} color={Colors.dark.textSecondary} />
            </View>
          )}
          <View style={styles.avatarEditBadge}>
            {isUploadingImage ? (
              <ActivityIndicator color={Colors.dark.text} size="small" />
            ) : (
              <Feather name="camera" size={14} color={Colors.dark.text} />
            )}
          </View>
        </Pressable>
        <ThemedText style={styles.changePhotoText}>Tap to change photo</ThemedText>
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
        leftIcon="file-text"
        testID="input-bio"
      />

      <Input
        label="Location"
        placeholder="Where are you based?"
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
    marginBottom: Spacing["2xl"],
  },
  avatarContainer: {
    position: "relative",
  },
  avatar: {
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
  avatarEditBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.dark.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: Colors.dark.backgroundRoot,
  },
  changePhotoText: {
    fontSize: 14,
    color: Colors.dark.primary,
    marginTop: Spacing.sm,
    fontWeight: "500",
  },
  cancelButton: {
    fontSize: 16,
    color: Colors.dark.text,
  },
  saveButton: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.primary,
  },
});
