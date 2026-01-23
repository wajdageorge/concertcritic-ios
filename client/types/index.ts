export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio: string;
  location: string;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  artistName: string;
  venueName: string;
  concertDate: string;
  rating: number;
  content: string;
  photos: string[];
  createdAt: string;
  user?: User;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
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
  date: string;
  imageUrl?: string;
  city?: string;
}

export interface UserStats {
  totalConcerts: number;
  uniqueArtists: number;
  uniqueVenues: number;
}
