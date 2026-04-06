# ConcertCritic

## Overview
ConcertCritic is a mobile social journal for live music enthusiasts. Users can track and review concerts, share experiences, and connect with friends. The platform aims to be the go-to app for discovering new music events, venues, and connecting with a community of concert-goers. Key features include an activity feed, detailed concert logging, user profiles with stats and accomplishments, and venue discovery.

## User Preferences
- Dark mode only (strict)
- Blue accent color (#4AC3E0)
- Star rating in warm gold
- Graffiti-style logo

## System Architecture
ConcertCritic is built with a React Native (Expo) frontend, an Express.js backend, and a PostgreSQL database.

**Frontend (React Native with Expo)**
- **UI/UX**: Adheres to iOS 26+ liquid glass design principles, featuring a dark mode only theme with a primary accent color of `#4AC3E0` (Bright Blue) and warm gold for star ratings (`#FFB84D`). Typography includes large titles (34pt Bold), titles (20pt Semibold), body text (16pt Regular), and captions (13pt Regular). Components like cards and buttons have specific corner radii (16pt and 12pt respectively).
- **State Management**: Utilizes React Query for data fetching and caching, and React Context for global state like authentication.
- **Animations**: Implements UI animations using React Native Reanimated.
- **Authentication**: Supports email/password login and signup, with auth state persisted in AsyncStorage and protected routes via AuthContext.
- **Key Features**:
    - **Activity Feed**: Global and Friends feed, user search, pull-to-refresh, animated review cards, like/delete functionality.
    - **Concert Logging**: Search for concerts via setlist.fm, detailed 1-5 star ratings across multiple categories (performance, sound, venue, value), and review text submission.
    - **User Profiles**: Displays avatar, display name, username, follower/following counts, concert statistics (total concerts, unique artists/venues), accomplishment badges, and a list of user's reviews and a public wishlist.
    - **Discover Screen**: Features "Upcoming" tab (Ticketmaster API) with event details and filters, and "Venues" tab (Ticketmaster API) for searching music venues by city/name.
    - **News Screen**: Dedicated bottom tab showing live music industry news aggregated from RSS feeds (NME, Consequence, Rolling Stone). Articles open in the in-app browser. 10-minute server-side cache.
    - **Venue Discovery**: Accessible via Discover > Venues tab; search venues, view venue details including aggregated user ratings and reviews, and link to Ticketmaster.
    - **Event Details**: Dedicated screen for upcoming events with descriptions, "Get Tickets" button, and bookmark/wishlist functionality. Shows friends who have bookmarked the same event.
    - **Search**: Comprehensive search with debouncing for users, concerts, and venues, including fuzzy search for users.
    - **Photo Uploads**: Optional photo attachments for reviews.
    - **Notifications**: Push notifications for new followers and likes.
    - **Deep Linking**: Supports `concertcritic://review/:id` for shareable reviews.
    - **Badge System**: Automatic badge awarding for milestones (e.g., number of concerts, unique venues/artists, social interactions).

**Backend (Express.js)**
- Serves API routes and static Expo files.
- Handles user authentication, review management, user interactions (follow, like), and integration with external APIs.
- Implements fuzzy search for users using `pg_trgm` extension.
- Manages push notification tokens.

**Database (PostgreSQL with Drizzle ORM)**
- **Schema**: Includes tables for `users`, `reviews`, `venues`, `followers`, `likes`, `user_badges`, and `bookmarks`.
    - `reviews` table includes fields for `userId`, `artistName`, `venueName`, `date`, `rating`, `performanceRating`, `soundQualityRating`, `venueRating`, `valueRating`, `reviewText`, `setlistId`, and `photos` (JSONB text array).
    - `users` table includes `expo_push_token` for notifications.
    - `user_badges` tracks earned badges with `userId` and `badgeId`.

## External Dependencies
- **Ticketmaster Discovery API**: For fetching upcoming events and venue information.
- **setlist.fm API**: For searching past concerts and retrieving setlist details (used in concert logging, no longer in Discover screen).
- **RSS News Feeds**: Backend aggregates NME, Consequence, and Rolling Stone RSS feeds via `rss-parser` npm package for the News tab. Results cached 10 minutes server-side.
- **Supabase Storage**: Two separate buckets — `avatars` for user profile photos and `concert-photos` for review media. Upload endpoint `/api/upload?type=avatar` routes to the avatars bucket; default routes to concert-photos. Returns permanent public URLs. Configured via `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` env vars.
- **expo-notifications**: For push notification handling in the frontend.
- **expo-server-sdk**: For sending push notifications from the backend.