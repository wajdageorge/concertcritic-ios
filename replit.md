# ConcertCritic

A social journal for live music. Users can track concerts they attend, rate performances, share photos, and follow friends' activity in a dedicated feed.

## Project Overview

ConcertCritic is a React Native (Expo) mobile app with an Express.js backend and PostgreSQL database. It features:
- **Activity Feed**: Global and Friends feed showing concert reviews with user search
- **Concert Logging**: Search and log concerts with detailed ratings and reviews
- **User Profiles**: Stats tracking (concerts, artists, venues), accomplishments, and followers/following
- **Venue Discovery**: Browse venues with city filtering and view venue details with aggregated reviews
- **Search & Discovery**: Find concerts, venues, and users

## Tech Stack

- **Frontend**: React Native with Expo (iOS 26+ liquid glass design principles)
- **Backend**: Express.js serving API routes and static Expo files
- **Database**: PostgreSQL with Drizzle ORM
- **State Management**: React Query, React Context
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
│   ├── FilterModal.tsx      # Reusable filter modal (city/date/venue)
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
│   ├── ActivityScreen.tsx      # Feed with user search
│   ├── CreateReviewScreen.tsx  # Log concerts with search
│   ├── DiscoverScreen.tsx      # Upcoming/Past tabs with filters
│   ├── EditProfileScreen.tsx
│   ├── LoginScreen.tsx
│   ├── ProfileScreen.tsx       # Stats, accomplishments, followers
│   ├── ReviewDetailScreen.tsx
│   ├── UserProfileScreen.tsx
│   ├── VenueDetailScreen.tsx   # Venue info with aggregated reviews
│   └── VenuesScreen.tsx        # Venue list with city search
└── types/
    └── index.ts         # TypeScript types

server/
├── db.ts                # Database connection
├── index.ts             # Express server setup
├── routes.ts            # API routes
└── storage.ts           # DatabaseStorage class

shared/
└── schema.ts            # Drizzle ORM schema (users, reviews, venues, followers, likes)
```

## Database Schema

### Tables
- **users**: id, email, username, displayName, avatarUrl, bio, location, passwordHash, createdAt
- **reviews**: id, userId, artistName, venueName, venueId, date, rating, performanceRating, soundQualityRating, venueRating, valueRating, reviewText, setlistId, createdAt
- **venues**: id, name, city, state, country, address, capacity, imageUrl, ticketmasterId, createdAt
- **followers**: id, followerId, followingId, createdAt
- **likes**: id, userId, reviewId, createdAt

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
3. **Database**: PostgreSQL via Drizzle ORM

## Key Features

### Authentication
- Email/password login and signup
- Auth state persisted in AsyncStorage
- Protected routes using AuthContext

### Activity Screen
- Global and Friends feed tabs
- User search functionality with real-time results
- Pull-to-refresh
- Animated review cards with staggered entry
- Like and delete functionality

### Create Review Flow
1. Search for a concert (uses setlist.fm API)
2. Select concert (pre-fills artist, venue, date)
3. Rate 1-5 stars across 4 categories
4. Write review text
5. Submit to API

### Profile Screen
- Avatar, display name, username
- Followers and following counts
- Stats: Total concerts, unique artists, unique venues
- Accomplishments section with achievement badges
- User's reviews list
- Edit profile and sign out

### Discover Screen
- **Upcoming Tab**: Fetches real events from Ticketmaster API
  - Shows artist, venue, date, city, price range
  - Event images from Ticketmaster
  - City/date filter support
  - Tap to log a review
- **Past Tab**: Searches setlist.fm for past concerts
  - Shows historical concerts with setlist data
  - Artist search functionality

### Venues Screen
- City search for filtering venues
- Venue list from Ticketmaster API
- Tap to view venue details

### Venue Detail Screen
- Venue name, city, address, capacity
- Average rating from user reviews (or N/A)
- List of reviews for the venue
- Link to Ticketmaster

## API Endpoints

### Reviews
- `GET /api/reviews` - Get all reviews (with optional userId filter)
- `POST /api/reviews` - Create a new review
- `DELETE /api/reviews/:id` - Delete a review
- `POST /api/reviews/:id/like` - Like a review
- `DELETE /api/reviews/:id/like` - Unlike a review

### Users
- `GET /api/users/:id` - Get user with stats and follow counts
- `GET /api/users/search?q=` - Search users by username
- `POST /api/users/:id/follow` - Follow a user
- `DELETE /api/users/:id/follow` - Unfollow a user

### Venues
- `GET /api/venues` - Search venues
- `GET /api/venues/:id` - Get venue details with reviews

### External APIs
- `GET /api/ticketmaster/events` - Upcoming events (city/date filters)
- `GET /api/ticketmaster/venues` - Search venues
- `GET /api/setlist/search` - Search past concerts
- `GET /api/setlist/:id` - Get setlist details

## API Keys Required

- `TICKETMASTER_API_KEY` - Ticketmaster Discovery API
- `TICKETMASTER_SECRET` - Ticketmaster API secret
- `SETLIST_FM_API_KEY` - setlist.fm API key
- `SESSION_SECRET` - Session encryption key

## Recent Changes

- January 2026: PostgreSQL Database Integration
  - Migrated from AsyncStorage to PostgreSQL with Drizzle ORM
  - Added reviews, venues, followers, and likes tables
  - All screens now use API endpoints for data

- January 2026: Social Features
  - Added followers/following system
  - User search on Activity screen
  - Follow/unfollow functionality

- January 2026: Profile Enhancements
  - Added accomplishments/badges system
  - Followers/following counts display
  - Enhanced stats display

- January 2026: Venue Features
  - VenueDetailScreen with address, capacity, aggregated reviews
  - VenuesScreen with city search filtering
  - Integration with Ticketmaster Venues API

- January 2026: Filtering
  - FilterModal component for reusable city/date/venue filters
  - Discover screen city/date filtering
  - Venues screen city filtering

- January 2026: Ticketmaster Integration
  - Added Ticketmaster API for upcoming events
  - Updated Discover screen with Upcoming/Past tabs
  - Real event data with images and pricing

- January 2026: Media Attachments
  - Photo/video attachments for reviews (up to 5 per review)
  - File upload endpoints using multer for handling media
  - Media stored in uploads/ directory and served as static files
  - Profile photos removed (simplified to icon placeholders)

- January 2026: Review Improvements
  - Only past concerts can be reviewed (upcoming concerts link to tickets)
  - Setlist.fm integration for searching past concerts
  - Enhanced venue city filter functionality

- January 2026: Comments & Social
  - Added comments system for reviews (comments table with CRUD operations)
  - Share review functionality using React Native Share API
  - Edit review functionality for review owners
  - Half-star ratings preserved correctly (Math.round(avg * 2) / 2)
  - Fixed photo uploads by removing manual Content-Type header

- January 2026: Bug Fixes (v4.0.4)
  - Added PUT /api/reviews/:id endpoint for edit functionality
  - Fixed action bar layout to prevent buttons from being cut off
  - Updated photo uploads to use FileSystem.File for better Expo compatibility
  - Replaced HeaderButton with Pressable for correct header alignment

- January 2026: Code Review & Data Mapping Fixes (v4.0.5)
  - Fixed ratings breakdown not showing in ReviewDetailScreen (was showing average for all categories)
  - Updated ActivityScreen, ProfileScreen, UserProfileScreen to properly map ratings from API
  - UserProfileScreen now fetches real data from API instead of using mock data
  - Added venueId field to Review type and all review mappings
  - Fixed VenueDetailScreen ReviewWithUser interface to include ratings
  - Fixed MainTabNavigator typing issues with bottom tab navigator
  - Removed unused imports and fixed type compatibility

- January 2026: Photo Upload Fix (v4.0.6)
  - Fixed photo uploads by using correct React Native FormData format
  - Changed from FileSystem.File (incorrect) to { uri, type, name } object format
  - Added console logging for upload success/failure debugging

- January 2026: Photo Feature Removed (v4.0.7)
  - Temporarily removed photo attachment feature due to upload issues
  - Removed photo UI from CreateReviewScreen and ReviewDetailScreen
  - Feature can be re-enabled once upload issues are resolved

- January 2026: User Profile Follow Feature (v4.0.8)
  - Added followers/following counts to UserProfileScreen
  - Added Follow/Unfollow button when viewing other users' profiles
  - Real-time follow status checking via API
  - Centered create review button in tab bar

- January 2026: Social Navigation Features (v4.0.9)
  - Clickable user profiles from activity tab review cards
  - Clickable followers/following counts on profile screens
  - New FollowListScreen showing followers or following users
  - Friends tab now shows reviews from users you follow (not just your own)
  - API endpoint for fetching reviews from followed users

- January 2026: Event Details & Wishlist (v4.1.0)
  - EventDetailScreen for upcoming concerts with full details
  - Event descriptions with auto-generated fallback text
  - "Get Tickets" button linking to Ticketmaster
  - Bookmark/wishlist functionality for upcoming concerts only
  - Bookmarks table in database with unique user-event constraint
  - Bookmark API endpoints (create, delete, list, check status)
  - Wishlist section on ProfileScreen showing up to 3 bookmarked events
  - Tap wishlist item to view event details

- January 2026: Comprehensive Search Improvements (v4.1.1)
  - All search inputs now use 400ms debounce for auto-search
  - VenuesScreen: Keyword search for city OR venue name, clear button, 50 results
  - CreateReviewScreen: Artist search with additional city filter input
  - DiscoverScreen: Auto-search on typing for both upcoming and past concerts
  - Backend API improvements: Ticketmaster radius/geo-location support, setlist.fm cityName/venueName filters
  - Default result size increased to 50 for all search endpoints

- February 2026: Bug Fixes & Refinements (v4.1.2)
  - Profile photo upload reverted (simplified to gray placeholder)
  - SearchScreen wired to real API data (removed mock data), users search via /api/users/search, concerts via /api/setlist/search
  - Fuzzy search with pg_trgm extension: user search now tolerates typos (similarity > 0.2) and ranks by relevance
  - Activity tab Friends/Global already implemented (confirmed working)
  - Venue ratings aggregation already implemented (confirmed working)

- February 2026: Social & Discovery Features (v4.2.0)
  - Public Wishlist: Other users' wishlists now visible on UserProfileScreen
  - Friends Going: EventDetailScreen shows which friends have bookmarked the same event
  - Location-Based Discover: Auto-injects user's profile location into Ticketmaster queries when no search active
  - Shareable Reviews: Share button added to ReviewCard with deep link (concertcritic://review/:id)
  - Deep Linking: App configured to handle concertcritic:// scheme for review links
  - Push Notifications: expo-notifications registration on login, expo-server-sdk on backend
    - Notifications triggered on new follower and new like events
    - expo_push_token column added to users table
  - New API endpoints: GET /api/users/:id/wishlist, GET /api/events/:eventId/friends-going, POST /api/push-token

- March 2026: Photo Uploads & Search Refinements (v4.2.1)
  - Re-enabled photo uploads: PUT /api/reviews/:id now accepts optional photos array
  - POST /api/upload/multiple returns full URL, filename, and file type (image/video)
  - Concert search accuracy: date parameter (dd-MM-yyyy) passed to setlist.fm when selectedDate present
  - Overall rating correctly calculated as half-star rounded average of sub-ratings
  - Removed MOCK_CONCERTS fallback from CreateReviewScreen (real API only)
  - Schema already has photos column (JSONB text array) in reviews table

## User Preferences

- Dark mode only (strict)
- Blue accent color (#4AC3E0)
- Star rating in warm gold
- Graffiti-style logo
