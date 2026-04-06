import type { Express } from "express";
import { createServer, type Server } from "node:http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { Expo, type ExpoPushMessage } from "expo-server-sdk";
import { createClient } from "@supabase/supabase-js";
import RSSParser from "rss-parser";
import { storage } from "./storage";
import { pool } from "./db";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — photo uploads will fail");
}
const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

const expo = new Expo();

async function sendPushNotification(targetUserId: string, title: string, body: string) {
  try {
    const targetUser = await storage.getUser(targetUserId);
    if (!targetUser?.expoPushToken || !Expo.isExpoPushToken(targetUser.expoPushToken)) return;

    const messages: ExpoPushMessage[] = [{
      to: targetUser.expoPushToken,
      sound: "default",
      title,
      body,
    }];

    await expo.sendPushNotificationsAsync(messages);
  } catch (error) {
    console.error("Push notification error:", error);
  }
}

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const BUCKET_REVIEWS = "concert-photos";
const BUCKET_AVATARS = "avatars";

const readyBuckets = new Set<string>();

async function ensureSupabaseBucket(bucket: string) {
  if (!supabase) return;
  if (readyBuckets.has(bucket)) return;
  const { data } = await supabase.storage.getBucket(bucket);
  if (data) {
    readyBuckets.add(bucket);
    console.log("Supabase bucket ready:", bucket);
    return;
  }
  const { error: createError } = await supabase.storage.createBucket(bucket, { public: true });
  if (createError) {
    console.error(`Failed to create Supabase bucket '${bucket}':`, createError.message);
    return;
  }
  readyBuckets.add(bucket);
  console.log("Supabase bucket created:", bucket);
}
Promise.all([
  ensureSupabaseBucket(BUCKET_REVIEWS),
  ensureSupabaseBucket(BUCKET_AVATARS),
]).catch(err => console.error("Supabase bucket init error:", err));

async function uploadToSupabase(file: Express.Multer.File, bucket: string = BUCKET_REVIEWS): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }
  if (!readyBuckets.has(bucket)) {
    await ensureSupabaseBucket(bucket);
    if (!readyBuckets.has(bucket)) {
      throw new Error(`Supabase bucket '${bucket}' is not available`);
    }
  }

  const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
  const ext = path.extname(file.originalname) || ".jpg";
  const filePath = `${uniqueSuffix}${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "image/heif", "video/mp4", "video/quicktime", "video/mov", "application/octet-stream"];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      console.error("Rejected file upload - mimetype:", file.mimetype, "originalname:", file.originalname);
      cb(new Error(`Invalid file type: ${file.mimetype}`));
    }
  },
});

const SETLIST_FM_API_KEY = process.env.SETLIST_FM_API_KEY;
const SETLIST_FM_BASE_URL = "https://api.setlist.fm/rest/1.0";

const TICKETMASTER_API_KEY = process.env.TICKETMASTER_API_KEY;
const TICKETMASTER_BASE_URL = "https://app.ticketmaster.com/discovery/v2";

interface TicketmasterEvent {
  id: string;
  name: string;
  dates: {
    start: {
      localDate: string;
      localTime?: string;
    };
  };
  _embedded?: {
    venues?: Array<{
      name: string;
      city?: {
        name: string;
      };
      state?: {
        name: string;
      };
      country?: {
        name: string;
      };
    }>;
    attractions?: Array<{
      name: string;
      id: string;
    }>;
  };
  images?: Array<{
    url: string;
    width: number;
    height: number;
    ratio?: string;
  }>;
  priceRanges?: Array<{
    min: number;
    max: number;
    currency: string;
  }>;
  url?: string;
}

interface TicketmasterSearchResponse {
  _embedded?: {
    events: TicketmasterEvent[];
  };
  page: {
    size: number;
    totalElements: number;
    totalPages: number;
    number: number;
  };
}

function transformTicketmasterEvent(event: TicketmasterEvent) {
  const venue = event._embedded?.venues?.[0];
  const attraction = event._embedded?.attractions?.[0];
  const image = event.images?.find(img => img.ratio === "16_9" && img.width > 500) 
    || event.images?.[0];
  
  let city = "";
  if (venue?.city?.name) {
    city = venue.city.name;
    if (venue.state?.name) {
      city += `, ${venue.state.name}`;
    } else if (venue.country?.name) {
      city += `, ${venue.country.name}`;
    }
  }

  return {
    id: event.id,
    artistName: attraction?.name || event.name,
    venueName: venue?.name || "Venue TBA",
    date: event.dates.start.localDate,
    time: event.dates.start.localTime,
    city,
    imageUrl: image?.url,
    priceRange: event.priceRanges?.[0] 
      ? `$${event.priceRanges[0].min} - $${event.priceRanges[0].max}`
      : undefined,
    ticketUrl: event.url,
    isUpcoming: true,
  };
}

interface SetlistFmSetlist {
  id: string;
  eventDate: string;
  artist: {
    name: string;
    mbid: string;
  };
  venue: {
    name: string;
    city: {
      name: string;
      country: {
        name: string;
      };
    };
  };
  tour?: {
    name: string;
  };
  sets?: {
    set: Array<{
      song: Array<{
        name: string;
        info?: string;
        tape?: boolean;
      }>;
    }>;
  };
}

interface SetlistFmSearchResponse {
  setlist: SetlistFmSetlist[];
  total: number;
  page: number;
  itemsPerPage: number;
}

function parseSetlistDate(dateString: string): string {
  const parts = dateString.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateString;
}

function transformSetlist(setlist: SetlistFmSetlist) {
  return {
    id: setlist.id,
    setlistId: setlist.id,
    artistName: setlist.artist.name,
    venueName: setlist.venue.name,
    date: parseSetlistDate(setlist.eventDate),
    city: `${setlist.venue.city.name}, ${setlist.venue.city.country.name}`,
    tourName: setlist.tour?.name,
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  pool.query("CREATE EXTENSION IF NOT EXISTS pg_trgm").catch((err) => {
    console.warn("Could not enable pg_trgm extension:", err.message);
  });

  app.get("/api/setlist/search", async (req, res) => {
    const { artistName, venueName, cityName, page = "1", year, date, stateCode, countryCode } = req.query;

    if (!artistName || typeof artistName !== "string") {
      return res.status(400).json({ error: "Artist name is required" });
    }

    if (!SETLIST_FM_API_KEY) {
      console.error("SETLIST_FM_API_KEY not configured");
      return res.status(500).json({ error: "API not configured" });
    }

    try {
      const url = new URL(`${SETLIST_FM_BASE_URL}/search/setlists`);
      url.searchParams.set("artistName", artistName);
      url.searchParams.set("p", String(page));
      url.searchParams.set("sort", "eventDate");
      
      if (date && typeof date === "string") {
        url.searchParams.set("date", date);
      } else if (year && typeof year === "string") {
        url.searchParams.set("year", year);
      }
      if (venueName && typeof venueName === "string") {
        url.searchParams.set("venueName", venueName);
      }
      if (cityName && typeof cityName === "string") {
        url.searchParams.set("cityName", cityName);
      }
      if (stateCode && typeof stateCode === "string") {
        url.searchParams.set("stateCode", stateCode);
      }
      if (countryCode && typeof countryCode === "string") {
        url.searchParams.set("countryCode", countryCode);
      }

      const response = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
          "x-api-key": SETLIST_FM_API_KEY,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return res.json({ setlists: [], total: 0 });
        }
        throw new Error(`Setlist.fm API error: ${response.status}`);
      }

      const data: SetlistFmSearchResponse = await response.json();
      const setlists = data.setlist?.map(transformSetlist) || [];

      return res.json({
        setlists,
        total: data.total,
        page: data.page,
        itemsPerPage: data.itemsPerPage,
      });
    } catch (error) {
      console.error("Setlist.fm search error:", error);
      return res.status(500).json({ error: "Failed to search setlists" });
    }
  });

  app.get("/api/setlist/:id", async (req, res) => {
    const { id } = req.params;

    if (!SETLIST_FM_API_KEY) {
      return res.status(500).json({ error: "API not configured" });
    }

    try {
      const response = await fetch(`${SETLIST_FM_BASE_URL}/setlist/${id}`, {
        headers: {
          Accept: "application/json",
          "x-api-key": SETLIST_FM_API_KEY,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return res.status(404).json({ error: "Setlist not found" });
        }
        throw new Error(`Setlist.fm API error: ${response.status}`);
      }

      const setlist: SetlistFmSetlist = await response.json();

      const songs: Array<{ name: string; info?: string; tape?: boolean }> = [];
      if (setlist.sets?.set) {
        for (const set of setlist.sets.set) {
          if (set.song) {
            songs.push(...set.song);
          }
        }
      }

      return res.json({
        ...transformSetlist(setlist),
        songs,
      });
    } catch (error) {
      console.error("Setlist.fm get error:", error);
      return res.status(500).json({ error: "Failed to get setlist" });
    }
  });

  app.get("/api/artist/search", async (req, res) => {
    const { name } = req.query;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Artist name is required" });
    }

    if (!SETLIST_FM_API_KEY) {
      return res.status(500).json({ error: "API not configured" });
    }

    try {
      const url = new URL(`${SETLIST_FM_BASE_URL}/search/artists`);
      url.searchParams.set("artistName", name);
      url.searchParams.set("sort", "relevance");

      const response = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
          "x-api-key": SETLIST_FM_API_KEY,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return res.json({ artists: [] });
        }
        throw new Error(`Setlist.fm API error: ${response.status}`);
      }

      const data = await response.json();
      const artists =
        data.artist?.map((a: any) => ({
          mbid: a.mbid,
          name: a.name,
          disambiguation: a.disambiguation,
        })) || [];

      return res.json({ artists });
    } catch (error) {
      console.error("Artist search error:", error);
      return res.status(500).json({ error: "Failed to search artists" });
    }
  });

  app.get("/api/ticketmaster/events", async (req, res) => {
    const { keyword, city, venueId, startDate, endDate, stateCode, countryCode, radius, page = "0", size = "50" } = req.query;

    if (!TICKETMASTER_API_KEY) {
      console.error("TICKETMASTER_API_KEY not configured");
      return res.status(500).json({ error: "Ticketmaster API not configured" });
    }

    try {
      const url = new URL(`${TICKETMASTER_BASE_URL}/events.json`);
      url.searchParams.set("apikey", TICKETMASTER_API_KEY);
      url.searchParams.set("classificationName", "music");
      url.searchParams.set("size", String(size));
      url.searchParams.set("page", String(page));
      url.searchParams.set("sort", "date,asc");
      
      if (keyword && typeof keyword === "string") {
        url.searchParams.set("keyword", keyword);
      }
      
      if (city && typeof city === "string") {
        url.searchParams.set("city", city);
      }

      if (venueId && typeof venueId === "string") {
        url.searchParams.set("venueId", venueId);
      }

      if (stateCode && typeof stateCode === "string") {
        url.searchParams.set("stateCode", stateCode);
      }

      if (countryCode && typeof countryCode === "string") {
        url.searchParams.set("countryCode", countryCode);
      }

      if (radius && typeof radius === "string") {
        url.searchParams.set("radius", radius);
        url.searchParams.set("unit", "miles");
      }

      if (startDate && typeof startDate === "string") {
        url.searchParams.set("startDateTime", `${startDate}T00:00:00Z`);
      }

      if (endDate && typeof endDate === "string") {
        url.searchParams.set("endDateTime", `${endDate}T23:59:59Z`);
      }

      const response = await fetch(url.toString());

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Ticketmaster API error:", response.status, errorText);
        throw new Error(`Ticketmaster API error: ${response.status}`);
      }

      const data: TicketmasterSearchResponse = await response.json();
      const events = data._embedded?.events?.map(transformTicketmasterEvent) || [];

      return res.json({
        events,
        page: {
          size: data.page.size,
          totalElements: data.page.totalElements,
          totalPages: data.page.totalPages,
          number: data.page.number,
        },
      });
    } catch (error) {
      console.error("Ticketmaster search error:", error);
      return res.status(500).json({ error: "Failed to search upcoming events" });
    }
  });

  app.get("/api/ticketmaster/featured", async (req, res) => {
    if (!TICKETMASTER_API_KEY) {
      console.error("TICKETMASTER_API_KEY not configured");
      return res.status(500).json({ error: "Ticketmaster API not configured" });
    }

    try {
      const url = new URL(`${TICKETMASTER_BASE_URL}/events.json`);
      url.searchParams.set("apikey", TICKETMASTER_API_KEY);
      url.searchParams.set("classificationName", "music");
      url.searchParams.set("size", "10");
      url.searchParams.set("sort", "relevance,desc");

      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error(`Ticketmaster API error: ${response.status}`);
      }

      const data: TicketmasterSearchResponse = await response.json();
      const events = data._embedded?.events?.map(transformTicketmasterEvent) || [];

      return res.json({ events });
    } catch (error) {
      console.error("Ticketmaster featured error:", error);
      return res.status(500).json({ error: "Failed to get featured events" });
    }
  });

  app.get("/api/ticketmaster/venues", async (req, res) => {
    const { city, keyword, stateCode, countryCode = "US", page = "0", size = "50" } = req.query;

    if (!TICKETMASTER_API_KEY) {
      return res.status(500).json({ error: "Ticketmaster API not configured" });
    }

    try {
      const url = new URL(`${TICKETMASTER_BASE_URL}/venues.json`);
      url.searchParams.set("apikey", TICKETMASTER_API_KEY);
      url.searchParams.set("size", String(size));
      url.searchParams.set("page", String(page));
      url.searchParams.set("countryCode", String(countryCode));
      url.searchParams.set("sort", "relevance,desc");
      
      if (city && typeof city === "string") {
        url.searchParams.set("keyword", city);
      }
      if (keyword && typeof keyword === "string") {
        url.searchParams.set("keyword", keyword);
      }
      if (stateCode && typeof stateCode === "string") {
        url.searchParams.set("stateCode", stateCode);
      }

      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error(`Ticketmaster API error: ${response.status}`);
      }

      const data = await response.json();
      const allVenues = data._embedded?.venues || [];
      
      const cityLower = city && typeof city === "string" ? city.toLowerCase() : "";
      const venues = allVenues
        .filter((v: any) => {
          if (!cityLower) return true;
          const venueCity = v.city?.name?.toLowerCase() || "";
          const venueName = v.name?.toLowerCase() || "";
          const venueState = v.state?.name?.toLowerCase() || "";
          return venueCity.includes(cityLower) || 
                 cityLower.includes(venueCity) ||
                 venueName.includes(cityLower) ||
                 venueState.includes(cityLower);
        })
        .map((v: any) => ({
          id: v.id,
          name: v.name,
          address: v.address?.line1,
          city: v.city?.name,
          state: v.state?.name,
          country: v.country?.name,
          postalCode: v.postalCode,
          latitude: v.location?.latitude ? parseFloat(v.location.latitude) : null,
          longitude: v.location?.longitude ? parseFloat(v.location.longitude) : null,
          imageUrl: v.images?.[0]?.url,
          ticketmasterUrl: v.url,
        }));

      return res.json({ venues, page: data.page });
    } catch (error) {
      console.error("Ticketmaster venues error:", error);
      return res.status(500).json({ error: "Failed to search venues" });
    }
  });

  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { username, email, password, displayName } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ error: "Username, email, and password are required" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already in use" });
      }

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      const user = await storage.createUser({
        username,
        email,
        password,
        displayName: displayName || username,
      });

      return res.json({ user: { ...user, password: undefined } });
    } catch (error) {
      console.error("Signup error:", error);
      return res.status(500).json({ error: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      return res.json({ user: { ...user, password: undefined } });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ error: "Failed to login" });
    }
  });

  app.get("/api/users/search", async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== "string") {
        return res.json({ users: [] });
      }

      const users = await storage.searchUsers(q);
      return res.json({ users: users.map(u => ({ ...u, password: undefined })) });
    } catch (error) {
      console.error("User search error:", error);
      return res.status(500).json({ error: "Failed to search users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const stats = await storage.getUserStats(user.id);
      const followCounts = await storage.getFollowCounts(user.id);

      return res.json({ 
        user: { ...user, password: undefined },
        stats,
        followCounts,
      });
    } catch (error) {
      console.error("Get user error:", error);
      return res.status(500).json({ error: "Failed to get user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates: Record<string, any> = {};
      if (req.body.displayName !== undefined) updates.displayName = req.body.displayName;
      if (req.body.bio !== undefined) updates.bio = req.body.bio;
      if (req.body.location !== undefined) updates.location = req.body.location;
      if (req.body.avatarUrl !== undefined) updates.avatarUrl = req.body.avatarUrl;
      const user = await storage.updateUser(req.params.id, updates);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      return res.json({ user: { ...user, password: undefined } });
    } catch (error) {
      console.error("Update user error:", error);
      return res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const review = await storage.createReview(req.body);
      storage.checkAndAwardBadges(review.userId).catch(err => 
        console.error("Badge check failed:", err)
      );
      return res.json({ review });
    } catch (error) {
      console.error("Create review error:", error);
      return res.status(500).json({ error: "Failed to create review" });
    }
  });

  app.get("/api/reviews", async (req, res) => {
    try {
      const { userId, venueId, venueName, following, limit = "50" } = req.query;

      let reviews;
      if (following && typeof following === "string") {
        reviews = await storage.getReviewsByFollowing(following);
      } else if (userId && typeof userId === "string") {
        reviews = await storage.getReviewsByUser(userId);
      } else if (venueId && typeof venueId === "string") {
        const name = typeof venueName === "string" ? venueName : undefined;
        reviews = await storage.getReviewsByVenue(venueId, name);
      } else {
        reviews = await storage.getAllReviews(parseInt(limit as string, 10));
      }

      const reviewsWithUsers = await Promise.all(
        reviews.map(async (review) => {
          const user = await storage.getUser(review.userId);
          const commentsCount = await storage.getCommentsCount(review.id);
          return {
            ...review,
            commentsCount,
            user: user ? { ...user, password: undefined } : null,
          };
        })
      );

      return res.json({ reviews: reviewsWithUsers });
    } catch (error) {
      console.error("Get reviews error:", error);
      return res.status(500).json({ error: "Failed to get reviews" });
    }
  });

  app.delete("/api/reviews/:id", async (req, res) => {
    try {
      await storage.deleteReview(req.params.id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete review error:", error);
      return res.status(500).json({ error: "Failed to delete review" });
    }
  });

  app.put("/api/reviews/:id", async (req, res) => {
    try {
      const { rating, content, ratings, photos } = req.body;
      const updateData: any = {};
      
      if (rating !== undefined) updateData.rating = rating;
      if (content !== undefined) updateData.content = content;
      if (ratings !== undefined) updateData.ratings = ratings;
      if (photos !== undefined) updateData.photos = photos;
      
      const updated = await storage.updateReview(req.params.id, updateData);
      if (!updated) {
        return res.status(404).json({ error: "Review not found" });
      }
      return res.json(updated);
    } catch (error) {
      console.error("Update review error:", error);
      return res.status(500).json({ error: "Failed to update review" });
    }
  });

  app.get("/api/venues", async (req, res) => {
    try {
      const { city } = req.query;
      if (!city || typeof city !== "string") {
        return res.json({ venues: [] });
      }

      const venues = await storage.getVenuesByCity(city);
      
      const venuesWithRatings = await Promise.all(
        venues.map(async (venue) => {
          const ratingData = await storage.getVenueAverageRating(venue.id);
          return {
            ...venue,
            avgRating: ratingData?.avgRating || null,
            reviewCount: ratingData?.reviewCount || 0,
          };
        })
      );

      return res.json({ venues: venuesWithRatings });
    } catch (error) {
      console.error("Get venues error:", error);
      return res.status(500).json({ error: "Failed to get venues" });
    }
  });

  app.get("/api/venues/:id", async (req, res) => {
    try {
      const venue = await storage.getVenue(req.params.id);
      if (!venue) {
        return res.status(404).json({ error: "Venue not found" });
      }

      const ratingData = await storage.getVenueAverageRating(venue.id, venue.name);
      const reviews = await storage.getReviewsByVenue(venue.id, venue.name);

      const reviewsWithUsers = await Promise.all(
        reviews.map(async (review) => {
          const user = await storage.getUser(review.userId);
          return {
            ...review,
            user: user ? { ...user, password: undefined } : null,
          };
        })
      );

      return res.json({
        venue: {
          ...venue,
          avgRating: ratingData?.avgRating || null,
          reviewCount: ratingData?.reviewCount || 0,
        },
        reviews: reviewsWithUsers,
      });
    } catch (error) {
      console.error("Get venue error:", error);
      return res.status(500).json({ error: "Failed to get venue" });
    }
  });

  app.post("/api/venues", async (req, res) => {
    try {
      const venue = await storage.getOrCreateVenue(req.body);
      return res.json({ venue });
    } catch (error) {
      console.error("Create venue error:", error);
      return res.status(500).json({ error: "Failed to create venue" });
    }
  });

  app.post("/api/follow/:userId", async (req, res) => {
    try {
      const { followerId } = req.body;
      const { userId } = req.params;

      if (!followerId) {
        return res.status(400).json({ error: "Follower ID is required" });
      }

      await storage.followUser(followerId, userId);

      storage.checkAndAwardBadges(followerId).catch(err => 
        console.error("Badge check failed:", err)
      );

      const followerUser = await storage.getUser(followerId);
      if (followerUser) {
        sendPushNotification(
          userId,
          "New Follower",
          `${followerUser.displayName || followerUser.username} started following you!`
        );
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Follow error:", error);
      return res.status(500).json({ error: "Failed to follow user" });
    }
  });

  app.delete("/api/follow/:userId", async (req, res) => {
    try {
      const { followerId } = req.body;
      const { userId } = req.params;

      if (!followerId) {
        return res.status(400).json({ error: "Follower ID is required" });
      }

      await storage.unfollowUser(followerId, userId);
      return res.json({ success: true });
    } catch (error) {
      console.error("Unfollow error:", error);
      return res.status(500).json({ error: "Failed to unfollow user" });
    }
  });

  app.get("/api/users/:id/followers", async (req, res) => {
    try {
      const followers = await storage.getFollowers(req.params.id);
      return res.json({ users: followers.map(u => ({ ...u, password: undefined })) });
    } catch (error) {
      console.error("Get followers error:", error);
      return res.status(500).json({ error: "Failed to get followers" });
    }
  });

  app.get("/api/users/:id/following", async (req, res) => {
    try {
      const following = await storage.getFollowing(req.params.id);
      return res.json({ users: following.map(u => ({ ...u, password: undefined })) });
    } catch (error) {
      console.error("Get following error:", error);
      return res.status(500).json({ error: "Failed to get following" });
    }
  });

  app.get("/api/users/:id/is-following/:targetId", async (req, res) => {
    try {
      const isFollowing = await storage.isFollowing(req.params.id, req.params.targetId);
      return res.json({ isFollowing });
    } catch (error) {
      console.error("Is following error:", error);
      return res.status(500).json({ error: "Failed to check following status" });
    }
  });

  app.post("/api/reviews/:id/like", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      await storage.likeReview(userId, req.params.id);

      const review = await storage.getReview(req.params.id);
      if (review && review.userId !== userId) {
        const likerUser = await storage.getUser(userId);
        sendPushNotification(
          review.userId,
          "New Like",
          `${likerUser?.displayName || likerUser?.username || "Someone"} liked your review of ${review.artistName}!`
        );
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Like error:", error);
      return res.status(500).json({ error: "Failed to like review" });
    }
  });

  app.delete("/api/reviews/:id/like", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      await storage.unlikeReview(userId, req.params.id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Unlike error:", error);
      return res.status(500).json({ error: "Failed to unlike review" });
    }
  });

  app.patch("/api/reviews/:id", async (req, res) => {
    try {
      const review = await storage.updateReview(req.params.id, req.body);
      if (!review) {
        return res.status(404).json({ error: "Review not found" });
      }
      return res.json({ review });
    } catch (error) {
      console.error("Update review error:", error);
      return res.status(500).json({ error: "Failed to update review" });
    }
  });

  app.get("/api/reviews/:id/comments", async (req, res) => {
    try {
      const commentsData = await storage.getCommentsByReview(req.params.id);
      const commentsWithUsers = await Promise.all(
        commentsData.map(async (comment) => {
          const user = await storage.getUser(comment.userId);
          return {
            ...comment,
            user: user ? { ...user, password: undefined } : null,
          };
        })
      );
      return res.json({ comments: commentsWithUsers });
    } catch (error) {
      console.error("Get comments error:", error);
      return res.status(500).json({ error: "Failed to get comments" });
    }
  });

  app.post("/api/reviews/:id/comments", async (req, res) => {
    try {
      const { userId, content } = req.body;
      if (!userId || !content) {
        return res.status(400).json({ error: "User ID and content are required" });
      }

      const comment = await storage.createComment({
        userId,
        reviewId: req.params.id,
        content,
      });

      const user = await storage.getUser(userId);
      return res.json({ 
        comment: {
          ...comment,
          user: user ? { ...user, password: undefined } : null,
        }
      });
    } catch (error) {
      console.error("Create comment error:", error);
      return res.status(500).json({ error: "Failed to create comment" });
    }
  });

  app.delete("/api/comments/:id", async (req, res) => {
    try {
      await storage.deleteComment(req.params.id);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete comment error:", error);
      return res.status(500).json({ error: "Failed to delete comment" });
    }
  });

  // User wishlist (public)
  app.get("/api/users/:id/badges", async (req, res) => {
    try {
      await storage.checkAndAwardBadges(req.params.id);
      const badges = await storage.getUserBadges(req.params.id);
      return res.json({ badges });
    } catch (error) {
      console.error("Get user badges error:", error);
      return res.status(500).json({ error: "Failed to get badges" });
    }
  });

  app.get("/api/users/:id/wishlist", async (req, res) => {
    try {
      const bookmarksList = await storage.getBookmarksByUser(req.params.id);
      return res.json({ bookmarks: bookmarksList });
    } catch (error) {
      console.error("Get user wishlist error:", error);
      return res.status(500).json({ error: "Failed to get wishlist" });
    }
  });

  // Friends going to event
  app.get("/api/events/:eventId/friends-going", async (req, res) => {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const friends = await storage.getFriendsGoingToEvent(userId, req.params.eventId);
      return res.json({ friends: friends.map(u => ({ ...u, password: undefined, expoPushToken: undefined })) });
    } catch (error) {
      console.error("Get friends going error:", error);
      return res.status(500).json({ error: "Failed to get friends going" });
    }
  });

  // Push token registration
  app.post("/api/push-token", async (req, res) => {
    const { userId, token } = req.body;
    if (!userId || !token) {
      return res.status(400).json({ error: "User ID and token required" });
    }

    try {
      await storage.updatePushToken(userId, token);
      return res.json({ success: true });
    } catch (error) {
      console.error("Update push token error:", error);
      return res.status(500).json({ error: "Failed to update push token" });
    }
  });

  // Bookmark endpoints
  app.get("/api/bookmarks", async (req, res) => {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const bookmarks = await storage.getBookmarksByUser(userId);
      return res.json({ bookmarks });
    } catch (error) {
      console.error("Get bookmarks error:", error);
      return res.status(500).json({ error: "Failed to get bookmarks" });
    }
  });

  app.get("/api/bookmarks/check", async (req, res) => {
    const userId = req.headers["x-user-id"] as string;
    const { eventId } = req.query;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!eventId || typeof eventId !== "string") {
      return res.status(400).json({ error: "Event ID required" });
    }

    try {
      const isBookmarked = await storage.isBookmarked(userId, eventId);
      return res.json({ isBookmarked });
    } catch (error) {
      console.error("Check bookmark error:", error);
      return res.status(500).json({ error: "Failed to check bookmark" });
    }
  });

  app.post("/api/bookmarks", async (req, res) => {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, artistName, venueName, venueId, eventDate, eventTime, city, imageUrl, priceRange, ticketUrl, description } = req.body;

    if (!eventId || !artistName || !venueName || !eventDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const bookmark = await storage.createBookmark({
        userId,
        eventId,
        artistName,
        venueName,
        venueId,
        eventDate,
        eventTime,
        city,
        imageUrl,
        priceRange,
        ticketUrl,
        description,
      });
      return res.json({ bookmark });
    } catch (error) {
      console.error("Create bookmark error:", error);
      return res.status(500).json({ error: "Failed to create bookmark" });
    }
  });

  app.delete("/api/bookmarks/:eventId", async (req, res) => {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      await storage.deleteBookmarkByEventId(userId, req.params.eventId);
      return res.json({ success: true });
    } catch (error) {
      console.error("Delete bookmark error:", error);
      return res.status(500).json({ error: "Failed to delete bookmark" });
    }
  });

  app.use("/uploads", (await import("express")).default.static(uploadDir));

  app.post("/api/upload", upload.single("file"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    try {
      const bucket = req.query.type === "avatar" ? BUCKET_AVATARS : BUCKET_REVIEWS;
      const url = await uploadToSupabase(req.file, bucket);
      return res.json({ url, filename: req.file.originalname });
    } catch (error: any) {
      console.error("Upload error:", error);
      return res.status(500).json({ error: error.message || "Upload failed" });
    }
  });

  app.post("/api/upload/multiple", upload.array("files", 10), async (req, res) => {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    try {
      const results = await Promise.all(
        files.map(async (file) => ({
          url: await uploadToSupabase(file),
          filename: file.originalname,
          type: file.mimetype.startsWith("video/") ? "video" : "image",
        }))
      );
      return res.json({ files: results });
    } catch (error: any) {
      console.error("Multi-upload error:", error);
      return res.status(500).json({ error: error.message || "Upload failed" });
    }
  });

  interface RSSItemCustomFields {
    "content:encoded"?: string;
    enclosure?: { url?: string; type?: string; length?: string };
    "media:thumbnail"?: { $: { url: string; width?: string; height?: string } };
  }

  interface NewsArticle {
    id: string;
    title: string;
    source: string;
    url: string;
    publishedAt: string;
    imageUrl: string | null;
  }

  const rssParser = new RSSParser<Record<string, never>, RSSItemCustomFields>({
    timeout: 8000,
    headers: { "User-Agent": "ConcertCritic/1.0" },
    customFields: {
      item: [
        ["content:encoded", "content:encoded"],
        ["enclosure", "enclosure"],
        ["media:thumbnail", "media:thumbnail"],
      ],
    },
  });

  const NEWS_SOURCES: Array<{ url: string; name: string }> = [
    { url: "https://www.nme.com/feed", name: "NME" },
    { url: "https://consequence.net/feed", name: "Consequence" },
    { url: "https://www.rollingstone.com/music/feed/", name: "Rolling Stone" },
  ];

  let newsCache: { items: NewsArticle[]; fetchedAt: number } | null = null;
  const NEWS_CACHE_TTL = 10 * 60 * 1000;

  app.get("/api/news", async (_req, res) => {
    try {
      if (newsCache && Date.now() - newsCache.fetchedAt < NEWS_CACHE_TTL) {
        return res.json({ articles: newsCache.items });
      }

      const results = await Promise.allSettled(
        NEWS_SOURCES.map(async (source) => {
          const feed = await rssParser.parseURL(source.url);
          return (feed.items || []).slice(0, 20).map((item): NewsArticle => {
            let imageUrl: string | undefined;
            const enclosureUrl = item.enclosure?.url;
            if (enclosureUrl && /\.(jpg|jpeg|png|webp)/i.test(enclosureUrl)) {
              imageUrl = enclosureUrl;
            }
            if (!imageUrl) {
              const content = item["content:encoded"] || item.content || "";
              const match = content.match(/<img[^>]+src=["']([^"']+\.(?:jpg|jpeg|png|webp))[^"']*["']/i);
              if (match?.[1]) imageUrl = match[1];
            }
            if (!imageUrl) {
              const thumbUrl = item["media:thumbnail"]?.$?.url;
              if (thumbUrl) imageUrl = thumbUrl;
            }
            return {
              id: item.guid || item.link || `${source.name}-${item.title ?? ""}`,
              title: item.title || "",
              source: source.name,
              url: item.link || "",
              publishedAt: item.pubDate || item.isoDate || new Date().toISOString(),
              imageUrl: imageUrl ?? null,
            };
          });
        })
      );

      const allArticles: NewsArticle[] = [];
      for (const result of results) {
        if (result.status === "fulfilled") {
          allArticles.push(...result.value);
        }
      }

      allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      const unique = Array.from(new Map(allArticles.map((a) => [a.id, a])).values());

      newsCache = { items: unique, fetchedAt: Date.now() };
      return res.json({ articles: unique });
    } catch (error) {
      console.error("News fetch error:", error);
      if (newsCache) return res.json({ articles: newsCache.items });
      return res.status(500).json({ error: "Failed to fetch news" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
