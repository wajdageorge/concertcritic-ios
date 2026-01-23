import type { Express } from "express";
import { createServer, type Server } from "node:http";

const SETLIST_FM_API_KEY = process.env.SETLIST_FM_API_KEY;
const SETLIST_FM_BASE_URL = "https://api.setlist.fm/rest/1.0";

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

  const httpServer = createServer(app);

  return httpServer;
}
