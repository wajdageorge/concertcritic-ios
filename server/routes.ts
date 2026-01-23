import type { Express } from "express";
import { createServer, type Server } from "node:http";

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
  app.get("/api/setlist/search", async (req, res) => {
    const { artistName, page = "1" } = req.query;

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
    const { keyword, city, page = "0", size = "20" } = req.query;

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

  const httpServer = createServer(app);

  return httpServer;
}
