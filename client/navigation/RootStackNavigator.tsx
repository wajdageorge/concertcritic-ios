import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import LoginScreen from "@/screens/LoginScreen";
import CreateReviewScreen from "@/screens/CreateReviewScreen";
import EditReviewScreen from "@/screens/EditReviewScreen";
import EditProfileScreen from "@/screens/EditProfileScreen";
import UserProfileScreen from "@/screens/UserProfileScreen";
import ReviewDetailScreen from "@/screens/ReviewDetailScreen";
import VenueDetailScreen from "@/screens/VenueDetailScreen";
import FollowListScreen from "@/screens/FollowListScreen";
import EventDetailScreen from "@/screens/EventDetailScreen";
import { useAuth } from "@/context/AuthContext";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { LogoLoader } from "@/components/LogoLoader";
import { Colors } from "@/constants/theme";
import type { ConcertEvent, User, Review, UpcomingEvent } from "@/types";

export type RootStackParamList = {
  Login: undefined;
  MainTabs: undefined;
  CreateReview: { concert?: ConcertEvent } | undefined;
  EditReview: { review: Review };
  EditProfile: undefined;
  UserProfile: { user: User; username?: string };
  ReviewDetail: { review: Review; reviewId?: string };
  VenueDetail: { venueId: string; venueName: string };
  FollowList: { userId: string; type: "followers" | "following" };
  EventDetail: { event: UpcomingEvent };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LogoLoader fullScreen />;
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {!isAuthenticated ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      ) : (
        <>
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
              headerTransparent: false,
              headerStyle: { backgroundColor: Colors.dark.backgroundRoot },
            }}
          />
          <Stack.Screen
            name="EditReview"
            component={EditReviewScreen}
            options={{
              presentation: "modal",
              headerTitle: "Edit Review",
              headerTransparent: false,
              headerStyle: { backgroundColor: Colors.dark.backgroundRoot },
            }}
          />
          <Stack.Screen
            name="EditProfile"
            component={EditProfileScreen}
            options={{
              presentation: "modal",
              headerTitle: "Edit Profile",
              headerTransparent: false,
              headerStyle: { backgroundColor: Colors.dark.backgroundRoot },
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
          <Stack.Screen
            name="VenueDetail"
            component={VenueDetailScreen}
            options={{
              headerTitle: "Venue",
            }}
          />
          <Stack.Screen
            name="FollowList"
            component={FollowListScreen}
            options={({ route }) => ({
              headerTitle: route.params.type === "followers" ? "Followers" : "Following",
            })}
          />
          <Stack.Screen
            name="EventDetail"
            component={EventDetailScreen}
            options={{
              headerTitle: "Event Details",
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

