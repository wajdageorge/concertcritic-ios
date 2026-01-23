import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import CreateReviewScreen from "@/screens/CreateReviewScreen";
import EditProfileScreen from "@/screens/EditProfileScreen";
import UserProfileScreen from "@/screens/UserProfileScreen";
import ReviewDetailScreen from "@/screens/ReviewDetailScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import type { ConcertEvent, User, Review } from "@/types";

export type RootStackParamList = {
  MainTabs: undefined;
  CreateReview: { concert?: ConcertEvent } | undefined;
  EditProfile: undefined;
  UserProfile: { user: User };
  ReviewDetail: { review: Review };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="MainTabs"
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
        options={{
          headerTitle: "Profile",
        }}
      />
      <Stack.Screen
        name="ReviewDetail"
        component={ReviewDetailScreen}
        options={{
          headerTitle: "Review",
        }}
      />
    </Stack.Navigator>
  );
}
