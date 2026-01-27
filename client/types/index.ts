export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio: string;
  location: string;
  createdAt: string;
}

export interface RatingBreakdown {
  overall: number;
  performance: number;
  soundQuality: number;
  venue: number;
  valueForMoney: number;
}

export interface Review {
  id: string;
  userId: string;
  artistName: string;
  venueName: string;
  venueId?: string;
  concertDate: string;
  rating: number;
  ratings?: RatingBreakdown;
  content: string;
  photos: string[];
  createdAt: string;
  user?: User;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  setlistId?: string;
}

export interface Comment {
  id: string;
  reviewId: string;
  userId: string;
  content: string;
  createdAt: string;
  user?: User;
}

export interface ConcertEvent {
  id: string;
  artistName: string;
  venueName: string;
  venueId?: string;
  date: string;
  imageUrl?: string;
  city?: string;
  setlistId?: string;
  tourName?: string;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  imageUrl?: string;
  concertCount?: number;
}

export interface SetlistSong {
  name: string;
  info?: string;
  tape?: boolean;
}

export interface Setlist {
  id: string;
  artistName: string;
  venueName: string;
  city: string;
  date: string;
  tourName?: string;
  songs: SetlistSong[];
}

export interface UserStats {
  totalConcerts: number;
  uniqueArtists: number;
  uniqueVenues: number;
}

export interface UpcomingEvent {
  id: string;
  artistName: string;
  venueName: string;
  venueId?: string;
  date: string;
  time?: string;
  city: string;
  imageUrl?: string;
  priceRange?: string;
  ticketUrl?: string;
  description?: string;
  isUpcoming: boolean;
}

export interface Bookmark {
  id: string;
  userId: string;
  eventId: string;
  artistName: string;
  venueName: string;
  venueId?: string;
  eventDate: string;
  eventTime?: string;
  city?: string;
  imageUrl?: string;
  priceRange?: string;
  ticketUrl?: string;
  description?: string;
  createdAt: string;
}
