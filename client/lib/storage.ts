import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User, Review, ConcertEvent } from "@/types";

const KEYS = {
  USER: "concertcritic_user",
  REVIEWS: "concertcritic_reviews",
  AUTH: "concertcritic_auth",
};

export const storage = {
  async getUser(): Promise<User | null> {
    try {
      const data = await AsyncStorage.getItem(KEYS.USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: User): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  },

  async clearUser(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.USER);
    await AsyncStorage.removeItem(KEYS.AUTH);
  },

  async getReviews(): Promise<Review[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.REVIEWS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async setReviews(reviews: Review[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.REVIEWS, JSON.stringify(reviews));
  },

  async addReview(review: Review): Promise<void> {
    const reviews = await this.getReviews();
    reviews.unshift(review);
    await this.setReviews(reviews);
  },

  async deleteReview(reviewId: string): Promise<void> {
    const reviews = await this.getReviews();
    const filtered = reviews.filter((r) => r.id !== reviewId);
    await this.setReviews(filtered);
  },

  async toggleLike(reviewId: string): Promise<void> {
    const reviews = await this.getReviews();
    const updated = reviews.map((r) => {
      if (r.id === reviewId) {
        return {
          ...r,
          isLiked: !r.isLiked,
          likesCount: r.isLiked ? r.likesCount - 1 : r.likesCount + 1,
        };
      }
      return r;
    });
    await this.setReviews(updated);
  },

  async isAuthenticated(): Promise<boolean> {
    const auth = await AsyncStorage.getItem(KEYS.AUTH);
    return auth === "true";
  },

  async setAuthenticated(value: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.AUTH, value.toString());
  },
};

export const MOCK_CONCERTS: ConcertEvent[] = [
  {
    id: "1",
    artistName: "Taylor Swift",
    venueName: "SoFi Stadium",
    date: "2024-08-15",
    city: "Los Angeles, CA",
  },
  {
    id: "2",
    artistName: "The Weeknd",
    venueName: "Madison Square Garden",
    date: "2024-07-22",
    city: "New York, NY",
  },
  {
    id: "3",
    artistName: "Beyonce",
    venueName: "NRG Stadium",
    date: "2024-09-10",
    city: "Houston, TX",
  },
  {
    id: "4",
    artistName: "Ed Sheeran",
    venueName: "Wembley Stadium",
    date: "2024-06-28",
    city: "London, UK",
  },
  {
    id: "5",
    artistName: "Coldplay",
    venueName: "Rose Bowl",
    date: "2024-10-05",
    city: "Pasadena, CA",
  },
  {
    id: "6",
    artistName: "Drake",
    venueName: "Scotiabank Arena",
    date: "2024-08-30",
    city: "Toronto, ON",
  },
  {
    id: "7",
    artistName: "Billie Eilish",
    venueName: "The Forum",
    date: "2024-11-15",
    city: "Inglewood, CA",
  },
  {
    id: "8",
    artistName: "Harry Styles",
    venueName: "O2 Arena",
    date: "2024-07-08",
    city: "London, UK",
  },
];

export const SAMPLE_REVIEWS: Review[] = [
  {
    id: "r1",
    userId: "u1",
    artistName: "Taylor Swift",
    venueName: "SoFi Stadium",
    concertDate: "2024-08-15",
    rating: 5,
    content:
      "Absolutely incredible show! The production value was off the charts. Every song was perfectly executed and the crowd energy was electric. Best concert of my life!",
    photos: [],
    createdAt: "2024-08-16T10:30:00Z",
    user: {
      id: "u1",
      username: "musiclover23",
      displayName: "Sarah M.",
      bio: "Live music enthusiast",
      location: "Los Angeles, CA",
      createdAt: "2024-01-01T00:00:00Z",
    },
    likesCount: 42,
    commentsCount: 8,
    isLiked: false,
  },
  {
    id: "r2",
    userId: "u2",
    artistName: "The Weeknd",
    venueName: "Madison Square Garden",
    concertDate: "2024-07-22",
    rating: 4,
    content:
      "Great performance with amazing visuals. The stage design was next level. Only minor issue was the sound quality in my section.",
    photos: [],
    createdAt: "2024-07-23T14:20:00Z",
    user: {
      id: "u2",
      username: "concertgoer",
      displayName: "Mike R.",
      bio: "Seen 200+ shows",
      location: "New York, NY",
      createdAt: "2024-02-15T00:00:00Z",
    },
    likesCount: 28,
    commentsCount: 5,
    isLiked: true,
  },
  {
    id: "r3",
    userId: "u3",
    artistName: "Coldplay",
    venueName: "Rose Bowl",
    concertDate: "2024-10-05",
    rating: 5,
    content:
      "The wristbands lighting up in sync with the music created such a magical atmosphere. Chris Martin has such incredible stage presence!",
    photos: [],
    createdAt: "2024-10-06T09:15:00Z",
    user: {
      id: "u3",
      username: "stagelights",
      displayName: "Emma K.",
      bio: "Chasing live music everywhere",
      location: "San Diego, CA",
      createdAt: "2024-03-20T00:00:00Z",
    },
    likesCount: 56,
    commentsCount: 12,
    isLiked: false,
  },
];
