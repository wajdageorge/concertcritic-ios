import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import LoginScreen from "@/screens/LoginScreen";
import CreateReviewScreen from "@/screens/CreateReviewScreen";
import EditProfileScreen from "@/screens/EditProfileScreen";
import UserProfileScreen from "@/screens/UserProfileScreen";
import { useAuth } from "@/context/AuthContext";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import type { ConcertEvent, User } from "@/types";

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  CreateReview: { concert?: ConcertEvent } | undefined;
  EditProfile: undefined;
  UserProfile: { user: User };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="CreateReview"
            component={CreateReviewScreen}
            options={{
              presentation: "modal",
              headerTitle: "Log a Concert",
            }}
          />
          <Stack.Screen
            name="EditProfile"
            component={EditProfileScreen}
            options={{
              presentation: "modal",
              headerTitle: "Edit Profile",
            }}
          />
          <Stack.Screen
            name="UserProfile"
            component={UserProfileScreen}
            options={({ route }) => ({
              headerTitle: route.params.user.displayName,
            })}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}
