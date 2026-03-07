import { type User, type InsertUser, type Review, type InsertReview, type Venue, type Comment, type InsertComment, type Bookmark, type InsertBookmark, type UserBadge, users, reviews, venues, followers, likes, comments, bookmarks, userBadges } from "@shared/schema";
import { db } from "./db";
import { eq, and, or, sql, ilike, desc, count, countDistinct } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  searchUsers(query: string): Promise<User[]>;
  
  createReview(review: InsertReview): Promise<Review>;
  getReview(id: string): Promise<Review | undefined>;
  getReviewsByUser(userId: string): Promise<Review[]>;
  getReviewsByVenue(venueId: string, venueName?: string): Promise<Review[]>;
  getAllReviews(limit?: number): Promise<Review[]>;
  getReviewsByFollowing(userId: string): Promise<Review[]>;
  getVenueAverageRating(venueId: string, venueName?: string): Promise<{ avgRating: number; reviewCount: number } | null>;
  deleteReview(id: string): Promise<void>;
  
  getUserStats(userId: string): Promise<{ concerts: number; artists: number; venues: number }>;
  
  getOrCreateVenue(venue: Partial<Venue> & { id: string; name: string }): Promise<Venue>;
  getVenue(id: string): Promise<Venue | undefined>;
  getVenuesByCity(city: string): Promise<Venue[]>;
  
  followUser(followerId: string, followingId: string): Promise<void>;
  unfollowUser(followerId: string, followingId: string): Promise<void>;
  getFollowers(userId: string): Promise<User[]>;
  getFollowing(userId: string): Promise<User[]>;
  getFollowCounts(userId: string): Promise<{ followers: number; following: number }>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;
  
  likeReview(userId: string, reviewId: string): Promise<void>;
  unlikeReview(userId: string, reviewId: string): Promise<void>;
  isLiked(userId: string, reviewId: string): Promise<boolean>;
  
  updateReview(id: string, data: Partial<Review>): Promise<Review | undefined>;
  
  createComment(comment: InsertComment): Promise<Comment>;
  getCommentsByReview(reviewId: string): Promise<Comment[]>;
  getCommentsCount(reviewId: string): Promise<number>;
  deleteComment(id: string): Promise<void>;
  
  createBookmark(bookmark: InsertBookmark): Promise<Bookmark>;
  deleteBookmarkByEventId(userId: string, eventId: string): Promise<void>;
  getBookmarksByUser(userId: string): Promise<Bookmark[]>;
  isBookmarked(userId: string, eventId: string): Promise<boolean>;
  getFriendsGoingToEvent(userId: string, eventId: string): Promise<User[]>;
  updatePushToken(userId: string, token: string): Promise<void>;
  getUserBadges(userId: string): Promise<UserBadge[]>;
  checkAndAwardBadges(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        displayName: insertUser.displayName || insertUser.username,
      })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    console.log("Saving to DB (updateUser):", JSON.stringify(data));
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async searchUsers(query: string): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(
        sql`${users.username} ILIKE ${'%' + query + '%'} OR ${users.displayName} ILIKE ${'%' + query + '%'} OR similarity(${users.username}, ${query}) > 0.2 OR similarity(${users.displayName}, ${query}) > 0.2 OR word_similarity(${query}, ${users.username}) > 0.3 OR word_similarity(${query}, ${users.displayName}) > 0.3`
      )
      .orderBy(
        sql`CASE WHEN lower(${users.username}) = lower(${query}) THEN 0 WHEN lower(${users.displayName}) = lower(${query}) THEN 1 ELSE 2 END`,
        sql`GREATEST(similarity(${users.username}, ${query}), similarity(${users.displayName}, ${query}), word_similarity(${query}, ${users.username}), word_similarity(${query}, ${users.displayName})) DESC`
      )
      .limit(20);
  }

  async createReview(review: InsertReview): Promise<Review> {
    console.log("Saving to DB (createReview):", JSON.stringify(review));
    const [newReview] = await db
      .insert(reviews)
      .values(review)
      .returning();
    return newReview;
  }

  async getReview(id: string): Promise<Review | undefined> {
    const [review] = await db.select().from(reviews).where(eq(reviews.id, id));
    return review || undefined;
  }

  async getReviewsByUser(userId: string): Promise<Review[]> {
    return db
      .select()
      .from(reviews)
      .where(eq(reviews.userId, userId))
      .orderBy(desc(reviews.createdAt));
  }

  async getReviewsByVenue(venueId: string, venueName?: string): Promise<Review[]> {
    const conditions = venueName
      ? or(eq(reviews.venueId, venueId), ilike(reviews.venueName, venueName))
      : eq(reviews.venueId, venueId);
    return db
      .select()
      .from(reviews)
      .where(conditions)
      .orderBy(desc(reviews.createdAt));
  }

  async getAllReviews(limit: number = 50): Promise<Review[]> {
    return db
      .select()
      .from(reviews)
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
  }

  async getReviewsByFollowing(userId: string): Promise<Review[]> {
    // Get all user IDs that this user follows
    const followingIds = await db
      .select({ followingId: followers.followingId })
      .from(followers)
      .where(eq(followers.followerId, userId));
    
    if (followingIds.length === 0) {
      return [];
    }
    
    const ids = followingIds.map(f => f.followingId);
    
    // Get reviews from followed users
    return db
      .select()
      .from(reviews)
      .where(sql`${reviews.userId} IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`)
      .orderBy(desc(reviews.createdAt))
      .limit(50);
  }

  async getVenueAverageRating(venueId: string, venueName?: string): Promise<{ avgRating: number; reviewCount: number } | null> {
    const conditions = venueName
      ? or(eq(reviews.venueId, venueId), ilike(reviews.venueName, venueName))
      : eq(reviews.venueId, venueId);
    const result = await db
      .select({
        avgRating: sql<number>`AVG(${reviews.rating})`,
        reviewCount: count(),
      })
      .from(reviews)
      .where(conditions);
    
    if (result[0] && result[0].reviewCount > 0) {
      return {
        avgRating: Math.round(result[0].avgRating * 10) / 10,
        reviewCount: result[0].reviewCount,
      };
    }
    return null;
  }

  async deleteReview(id: string): Promise<void> {
    await db.delete(reviews).where(eq(reviews.id, id));
  }

  async getUserStats(userId: string): Promise<{ concerts: number; artists: number; venues: number }> {
    const [stats] = await db
      .select({
        concerts: count(),
        artists: countDistinct(reviews.artistName),
        venues: countDistinct(reviews.venueName),
      })
      .from(reviews)
      .where(eq(reviews.userId, userId));
    
    return {
      concerts: stats?.concerts || 0,
      artists: stats?.artists || 0,
      venues: stats?.venues || 0,
    };
  }

  async getOrCreateVenue(venue: Partial<Venue> & { id: string; name: string }): Promise<Venue> {
    const existing = await this.getVenue(venue.id);
    if (existing) {
      const [updated] = await db
        .update(venues)
        .set({ ...venue, updatedAt: new Date() })
        .where(eq(venues.id, venue.id))
        .returning();
      return updated;
    }
    
    const [newVenue] = await db
      .insert(venues)
      .values(venue as any)
      .returning();
    return newVenue;
  }

  async getVenue(id: string): Promise<Venue | undefined> {
    const [venue] = await db.select().from(venues).where(eq(venues.id, id));
    return venue || undefined;
  }

  async getVenuesByCity(city: string): Promise<Venue[]> {
    return db
      .select()
      .from(venues)
      .where(ilike(venues.city, `%${city}%`))
      .orderBy(venues.name);
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    await db
      .insert(followers)
      .values({ followerId, followingId })
      .onConflictDoNothing();
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    await db
      .delete(followers)
      .where(
        and(
          eq(followers.followerId, followerId),
          eq(followers.followingId, followingId)
        )
      );
  }

  async getFollowers(userId: string): Promise<User[]> {
    const result = await db
      .select({ user: users })
      .from(followers)
      .innerJoin(users, eq(followers.followerId, users.id))
      .where(eq(followers.followingId, userId));
    return result.map(r => r.user);
  }

  async getFollowing(userId: string): Promise<User[]> {
    const result = await db
      .select({ user: users })
      .from(followers)
      .innerJoin(users, eq(followers.followingId, users.id))
      .where(eq(followers.followerId, userId));
    return result.map(r => r.user);
  }

  async getFollowCounts(userId: string): Promise<{ followers: number; following: number }> {
    const [followerCount] = await db
      .select({ count: count() })
      .from(followers)
      .where(eq(followers.followingId, userId));
    
    const [followingCount] = await db
      .select({ count: count() })
      .from(followers)
      .where(eq(followers.followerId, userId));
    
    return {
      followers: followerCount?.count || 0,
      following: followingCount?.count || 0,
    };
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(followers)
      .where(
        and(
          eq(followers.followerId, followerId),
          eq(followers.followingId, followingId)
        )
      );
    return !!result;
  }

  async likeReview(userId: string, reviewId: string): Promise<void> {
    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(likes)
        .values({ userId, reviewId })
        .onConflictDoNothing()
        .returning();
      
      if (inserted.length > 0) {
        await tx
          .update(reviews)
          .set({ likesCount: sql`${reviews.likesCount} + 1` })
          .where(eq(reviews.id, reviewId));
      }
    });
  }

  async unlikeReview(userId: string, reviewId: string): Promise<void> {
    await db.transaction(async (tx) => {
      const deleted = await tx
        .delete(likes)
        .where(
          and(
            eq(likes.userId, userId),
            eq(likes.reviewId, reviewId)
          )
        )
        .returning();
      
      if (deleted.length > 0) {
        await tx
          .update(reviews)
          .set({ likesCount: sql`GREATEST(${reviews.likesCount} - 1, 0)` })
          .where(eq(reviews.id, reviewId));
      }
    });
  }

  async isLiked(userId: string, reviewId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(likes)
      .where(
        and(
          eq(likes.userId, userId),
          eq(likes.reviewId, reviewId)
        )
      );
    return !!result;
  }

  async updateReview(id: string, data: Partial<Review>): Promise<Review | undefined> {
    const [updated] = await db
      .update(reviews)
      .set(data)
      .where(eq(reviews.id, id))
      .returning();
    return updated || undefined;
  }

  async createComment(comment: InsertComment): Promise<Comment> {
    const [newComment] = await db
      .insert(comments)
      .values(comment)
      .returning();
    return newComment;
  }

  async getCommentsByReview(reviewId: string): Promise<Comment[]> {
    return db
      .select()
      .from(comments)
      .where(eq(comments.reviewId, reviewId))
      .orderBy(desc(comments.createdAt));
  }

  async getCommentsCount(reviewId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(comments)
      .where(eq(comments.reviewId, reviewId));
    return result?.count || 0;
  }

  async deleteComment(id: string): Promise<void> {
    await db.delete(comments).where(eq(comments.id, id));
  }

  async createBookmark(bookmark: InsertBookmark): Promise<Bookmark> {
    const [newBookmark] = await db
      .insert(bookmarks)
      .values(bookmark)
      .onConflictDoNothing()
      .returning();
    return newBookmark;
  }

  async deleteBookmarkByEventId(userId: string, eventId: string): Promise<void> {
    await db
      .delete(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, userId),
          eq(bookmarks.eventId, eventId)
        )
      );
  }

  async getBookmarksByUser(userId: string): Promise<Bookmark[]> {
    return db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, userId))
      .orderBy(desc(bookmarks.createdAt));
  }

  async isBookmarked(userId: string, eventId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, userId),
          eq(bookmarks.eventId, eventId)
        )
      );
    return !!result;
  }

  async getFriendsGoingToEvent(userId: string, eventId: string): Promise<User[]> {
    const result = await db
      .select({ user: users })
      .from(bookmarks)
      .innerJoin(followers, and(
        eq(followers.followerId, userId),
        eq(followers.followingId, bookmarks.userId)
      ))
      .innerJoin(users, eq(users.id, bookmarks.userId))
      .where(eq(bookmarks.eventId, eventId));
    return result.map(r => r.user);
  }

  async updatePushToken(userId: string, token: string): Promise<void> {
    await db
      .update(users)
      .set({ expoPushToken: token })
      .where(eq(users.id, userId));
  }

  async getUserBadges(userId: string): Promise<UserBadge[]> {
    return db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userId))
      .orderBy(desc(userBadges.earnedAt));
  }

  async checkAndAwardBadges(userId: string): Promise<void> {
    const existingBadges = await this.getUserBadges(userId);
    const earnedIds = new Set(existingBadges.map(b => b.badgeId));

    const stats = await this.getUserStats(userId);
    const followCounts = await this.getFollowCounts(userId);

    const badgesToAward: string[] = [];

    if (!earnedIds.has("the_debut") && stats.concerts >= 1) {
      badgesToAward.push("the_debut");
    }
    if (!earnedIds.has("concert_fan") && stats.concerts >= 5) {
      badgesToAward.push("concert_fan");
    }
    if (!earnedIds.has("concert_enthusiast") && stats.concerts >= 10) {
      badgesToAward.push("concert_enthusiast");
    }
    if (!earnedIds.has("super_fan") && stats.concerts >= 25) {
      badgesToAward.push("super_fan");
    }
    if (!earnedIds.has("venue_vanguard") && stats.venues >= 5) {
      badgesToAward.push("venue_vanguard");
    }
    if (!earnedIds.has("variety_seeker") && stats.artists >= 5) {
      badgesToAward.push("variety_seeker");
    }
    if (!earnedIds.has("social_butterfly") && followCounts.following >= 10) {
      badgesToAward.push("social_butterfly");
    }

    for (const badgeId of badgesToAward) {
      try {
        await db.insert(userBadges).values({ userId, badgeId }).onConflictDoNothing();
      } catch (error) {
        console.error(`Failed to award badge ${badgeId}:`, error);
      }
    }
  }
}

export const storage = new DatabaseStorage();
