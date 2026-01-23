# ConcertCritic Design Guidelines

## 1. Brand Identity

**Purpose**: A social journal for live music lovers to track concerts, rate performances, and connect through shared musical experiences.

**Aesthetic Direction**: **Concert Venue Intimacy** - Dark, atmospheric spaces with pops of stage lighting. Think backstage pass meets vinyl record collection. High contrast, dramatic lighting effects, but refined and sophisticated - not aggressive.

**Memorable Element**: Glowing accent colors that pulse with musical energy, paired with rich blacks and deep purples that evoke a dimly-lit venue. Reviews feel like treasured setlists you've saved.

## 2. Navigation Architecture

**Root Navigation**: Tab Bar (3 tabs)
- **Feed** (Home icon) - Activity from all users or friends
- **Search** (Search icon) - Discover concerts and users  
- **Profile** (User icon) - Personal stats and reviews

**Authentication**: Required (Supabase Auth)
- Login/Signup screens before main app
- Apple Sign-In + Email/Password options

## 3. Screen-by-Screen Specifications

### Login/Signup Screen
**Layout**: 
- Full-screen gradient background (deep purple to black)
- Centered logo at top third
- Auth buttons in lower third
- Toggle between Login/Signup modes

**Components**: Logo, email/password inputs, "Sign in with Apple" button, toggle text button

### Feed Screen
**Header**: Transparent with segmented control (Global/Friends toggle) centered
**Layout**: 
- Scrollable list of ReviewCards
- Pull-to-refresh
- Safe area: top = headerHeight + 24, bottom = tabBarHeight + 24

**Empty State**: "No reviews yet" with concert hall illustration

**Components**: ReviewCard (user avatar, name, timestamp, artist/venue, rating stars, review text, photos grid, like/comment counts)

### Search Screen (2 Tabs)
**Header**: Search bar in navigation header, transparent background
**Layout**: 
- Tab selector: Concerts | Users
- Scrollable results list
- Safe area: top = headerHeight + 24, bottom = tabBarHeight + 24

**Empty State**: Different for each tab (microphone illustration for concerts, silhouettes for users)

**Components**: ConcertEventCard, UserSearchCard

### Review Creation Flow
**Navigation**: Modal stack from Feed (+ button)

**Step 1 - Search Concert**
- Header: "Log a Concert" title, Cancel button (left)
- Search bar
- Results list of concerts from Ticketmaster

**Step 2 - Write Review**
- Header: "New Review" title, Cancel (left), Post (right, bold accent color)
- Scrollable form with:
  - Concert details card (non-editable, artist/venue/date)
  - Star rating selector (1-5, large tappable)
  - Multi-line text input for review
  - Photo picker (horizontal scroll, max 4 photos)
- Safe area: top = 24, bottom = 24
- Submit/Cancel buttons in header

### User Profile Screen
**Header**: Transparent, Edit button (right) when viewing own profile, Back button (left) when viewing others
**Layout**:
- Large circular avatar (120pt diameter)
- Username and display name
- Bio text
- Stats bar: Concerts | Artists | Venues (numbers with labels)
- Scrollable grid of user's ReviewCards
- Safe area: top = headerHeight + 24, bottom = tabBarHeight + 24

**Empty State**: "No concerts logged yet" with ticket stub illustration

## 4. Color Palette

**Dark Mode Only**
- **Primary (Accent)**: #E84855 (Electric Rose - like stage lighting)
- **Secondary**: #9B4DFF (Deep Purple - venue ambiance)
- **Background**: #0A0A0F (Near Black)
- **Surface**: #1A1A24 (Elevated Dark)
- **Surface Variant**: #2A2A38 (Cards, inputs)
- **Text Primary**: #FFFFFF
- **Text Secondary**: #A8A8B8
- **Border/Divider**: #3A3A48
- **Success (Liked)**: #E84855
- **Star Rating**: #FFB84D (Warm Gold)

## 5. Typography

**Font**: SF Pro (System) - legible, professional
- **Large Title**: 34pt, Bold (Profile names, screen titles)
- **Title**: 20pt, Semibold (Artist names, section headers)
- **Body**: 16pt, Regular (Review text, bios)
- **Caption**: 13pt, Regular (Timestamps, metadata)
- **Button**: 16pt, Semibold

## 6. Visual Design

**Icons**: SF Symbols for all UI icons (star.fill, heart.fill, magnifyingglass, person.circle)

**Cards**: 
- Background: Surface Variant (#2A2A38)
- Corner radius: 16pt
- NO drop shadow on cards
- Inner padding: 16pt

**Buttons**:
- Primary: Filled with Primary color, white text, 12pt corner radius
- Secondary: Border (1pt) in Primary color, Primary text
- Text-only: Primary color text, no background

**Interactive States**:
- Tap: Reduce opacity to 0.7
- Stars: Unfilled stars are Border color, filled stars are #FFB84D

## 7. Assets to Generate

**Required Assets**:
1. **icon.png** - App icon: Concert ticket with ConcertCritic "CC" monogram, Electric Rose on deep purple gradient
2. **splash-icon.png** - Launch screen icon (same as app icon)
3. **empty-feed.png** - Concert hall stage with spotlight, minimal style. **WHERE USED**: Feed screen when no reviews exist
4. **empty-concerts.png** - Microphone on stand, minimal line art. **WHERE USED**: Search > Concerts tab when no results
5. **empty-users.png** - Silhouette of crowd with hands raised, minimal. **WHERE USED**: Search > Users tab when no results
6. **empty-profile.png** - Ticket stub with torn edge. **WHERE USED**: Profile screen when user has no reviews

**Style for all assets**: Minimalist line art or simple shapes, Electric Rose (#E84855) as primary color on dark backgrounds, NOT photorealistic