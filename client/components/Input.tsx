import React, { forwardRef } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TextInputProps,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightIcon?: keyof typeof Feather.glyphMap;
  onRightIconPress?: () => void;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    { label, error, leftIcon, rightIcon, onRightIconPress, style, ...props },
    ref
  ) => {
    return (
      <View style={styles.container}>
        {label ? <ThemedText style={styles.label}>{label}</ThemedText> : null}
        <View
          style={[
            styles.inputContainer,
            error ? styles.inputError : null,
            props.editable === false ? styles.inputDisabled : null,
          ]}
        >
          {leftIcon ? (
            <Feather
              name={leftIcon}
              size={20}
              color={Colors.dark.textSecondary}
              style={styles.leftIcon}
            />
          ) : null}
          <TextInput
            ref={ref}
            style={[styles.input, style]}
            placeholderTextColor={Colors.dark.textSecondary}
            selectionColor={Colors.dark.primary}
            {...props}
          />
          {rightIcon ? (
            <Pressable
              onPress={onRightIconPress}
              style={styles.rightIcon}
              hitSlop={8}
            >
              <Feather
                name={rightIcon}
                size={20}
                color={Colors.dark.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
      </View>
    );
  }
);

Input.displayName = "Input";

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
  },
  inputError: {
    borderColor: Colors.dark.primary,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  leftIcon: {
    marginRight: Spacing.sm,
  },
  rightIcon: {
    marginLeft: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
    height: "100%",
  },
  error: {
    fontSize: 13,
    color: Colors.dark.primary,
    marginTop: Spacing.xs,
  },
});
