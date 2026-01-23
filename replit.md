# ConcertCritic

A social journal for live music. Users can track concerts they attend, rate performances, share photos, and follow friends' activity in a dedicated feed.

## Project Overview

ConcertCritic is a React Native (Expo) mobile app with an Express.js backend. It features:
- **Activity Feed**: Global and Friends feed showing concert reviews
- **Concert Logging**: Search and log concerts with ratings and reviews
- **User Profiles**: Stats tracking (concerts, artists, venues) and profile management
- **Search & Discovery**: Find concerts and users

## Tech Stack

- **Frontend**: React Native with Expo (iOS 26+ liquid glass design principles)
- **Backend**: Express.js serving API routes and static Expo files
- **State Management**: React Query, React Context
- **Local Storage**: AsyncStorage for user data and reviews
- **UI Components**: Custom components with React Native Reanimated animations

## Project Structure

```
client/
├── App.tsx              # Root component with providers
├── components/          # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── ConcertEventCard.tsx
│   ├── EmptyState.tsx
│   ├── ErrorBoundary.tsx
│   ├── ErrorFallback.tsx
│   ├── HeaderTitle.tsx
│   ├── Input.tsx
│   ├── RatingStars.tsx
│   ├── ReviewCard.tsx
│   ├── SegmentedControl.tsx
│   ├── SkeletonLoader.tsx
│   └── UserSearchCard.tsx
├── constants/
│   └── theme.ts         # Colors, spacing, typography
├── context/
│   └── AuthContext.tsx  # Authentication state
├── hooks/               # Custom hooks
├── lib/
│   ├── query-client.ts  # React Query setup
│   └── storage.ts       # AsyncStorage utilities
├── navigation/
│   ├── MainTabNavigator.tsx
│   └── RootStackNavigator.tsx
├── screens/
│   ├── CreateReviewScreen.tsx
│   ├── EditProfileScreen.tsx
│   ├── FeedScreen.tsx
│   ├── LoginScreen.tsx
│   ├── ProfileScreen.tsx
│   ├── SearchScreen.tsx
│   └── UserProfileScreen.tsx
└── types/
    └── index.ts         # TypeScript types

server/
├── index.ts             # Express server setup
├── routes.ts            # API routes
└── storage.ts           # Server-side storage
```

## Design System

### Colors (Dark Mode Only)
- **Primary (Accent)**: #4AC3E0 (Bright Blue - matches logo)
- **Star Rating**: #FFB84D (Warm Gold)
- **Error/Delete**: #E84855 (Red)
- **Background Root**: #0A0A0F
- **Background Secondary**: #2A2A38
- **Text Primary**: #FFFFFF
- **Text Secondary**: #A8A8B8

### Typography
- Large Title: 34pt Bold
- Title: 20pt Semibold
- Body: 16pt Regular
- Caption: 13pt Regular

### Components
- Cards: 16pt corner radius, no shadows
- Buttons: 12pt corner radius, filled primary color
- Inputs: 12pt corner radius with border

## Running the App

1. **Backend**: `npm run server:dev` (runs on port 5000)
2. **Frontend**: `npm run expo:dev` (runs on port 8081)

## Key Features

### Authentication
- Email/password login and signup
- Auth state persisted in AsyncStorage
- Protected routes using AuthContext

### Feed Screen
- Global and Friends feed tabs
- Pull-to-refresh
- Animated review cards with staggered entry
- Floating action button to create reviews
- Like and delete functionality

### Create Review Flow
1. Search for a concert
2. Select concert (pre-fills artist, venue, date)
3. Rate 1-5 stars
4. Write review text
5. Submit

### Profile Screen
- Avatar, display name, username
- Stats: Total concerts, unique artists, unique venues
- User's reviews list
- Edit profile and sign out

### Search Screen
- Concerts tab: Search mock concert data
- Users tab: Search sample users
- Tap concert to log review
- Tap user to view profile

## Recent Changes

- January 2026: Initial MVP implementation
  - Authentication system
  - Feed with sample reviews
  - Concert search and logging
  - Profile management
  - Dark theme with blue accent (matching logo)

## User Preferences

- Dark mode only (strict)
- Blue accent color (#4AC3E0)
- Star rating in warm gold
- Graffiti-style logo
