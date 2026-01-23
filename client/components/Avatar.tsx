import React from "react";
import { View, StyleSheet, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/constants/theme";

interface AvatarProps {
  uri: string | null | undefined;
  size: number;
  iconSize?: number;
}

export function Avatar({ uri, size, iconSize }: AvatarProps) {
  const effectiveIconSize = iconSize || size * 0.5;
  
  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: Colors.dark.backgroundTertiary,
    overflow: "hidden" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };

  if (!uri) {
    return (
      <View style={containerStyle}>
        <Feather name="user" size={effectiveIconSize} color={Colors.dark.textSecondary} />
      </View>
    );
  }

  if (Platform.OS === "web") {
    return (
      <View style={containerStyle}>
        <img
          src={uri}
          alt="Avatar"
          style={{
            width: size,
            height: size,
            objectFit: "cover",
          }}
          onError={(e) => {
            console.log("Avatar image failed to load:", uri);
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </View>
    );
  }

  const { Image } = require("react-native");
  return (
    <View style={containerStyle}>
      <Image
        source={{ uri }}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    </View>
  );
}
