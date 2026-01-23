import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderButton } from "@react-navigation/elements";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Input } from "@/components/Input";
import { useAuth } from "@/context/AuthContext";
import { Colors, Spacing } from "@/constants/theme";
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
  const [isSaving, setIsSaving] = useState(false);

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
