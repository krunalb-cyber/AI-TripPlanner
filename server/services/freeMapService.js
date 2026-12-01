const axios = require("axios");
const { logger } = require("../middleware/logging");

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

class FreeMapService {
  constructor() {
    this.nominatimBase = "https://nominatim.openstreetmap.org";
    this.geoapifyBase = "https://api.geoapify.com/v2/places";
    this.osrmBase = "https://router.project-osrm.org";

    this.userAgent =
      process.env.MAPS_USER_AGENT ||
      "AI-TripPlanner/1.0 (Educational Project; Node.js Application)";

    this.referer = "http://localhost:3000";
    this.geoapifyApiKey = process.env.GEOAPIFY_API_KEY;
  }

  validateCoordinates(lat, lng) {
    return (
      typeof lat === "number" &&
      typeof lng === "number" &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }

  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLng / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  toRadians(deg) {
    return deg * (Math.PI / 180);
  }

  // Geoapify category mapping
  getGeoapifyCategory(type) {
    const categories = {
      restaurant: "catering.restaurant",
      cafe: "catering.cafe",
      lodging: "accommodation",
      hotel: "accommodation.hotel",
      museum: "entertainment.museum",
      park: "leisure.park",
      shopping_mall: "commercial.shopping_mall",
      hospital: "healthcare.hospital",
      pharmacy: "healthcare.pharmacy",
      tourist_attraction: "tourism"
    };

    return categories[type] || "tourism";
  }

  // Geocode address using Nominatim with fallback
  async geocode(address) {
    try {
      await sleep(1500);

      let response;

      try {
        response = await axios.get(`${this.nominatimBase}/search`, {
          params: {
            q: address,
            format: "json",
            addressdetails: 1,
            limit: 1
          },
          headers: {
            "User-Agent": this.userAgent,
            Referer: this.referer
          },
          timeout: 10000
        });
      } catch (nominatimError) {
        if (nominatimError.response?.status === 403) {
          logger.warn("Nominatim blocked, using fallback geocoder");

          response = await axios.get("https://geocode.maps.co/search", {
            params: {
              q: address,
              format: "json"
            },
            timeout: 10000
          });
        } else {
          throw nominatimError;
        }
      }

      if (!response.data || response.data.length === 0) {
        throw new Error("No geocode results found");
      }

      const r = response.data[0];

      return {
        formatted_address: r.display_name,
        location: {
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon)
        },
        place_id: r.osm_id || r.place_id,
        types: r.type ? [r.type] : [],
        address_components: r.address || {}
      };
    } catch (err) {
      logger.error("Free geocode error:", {
        message: err.message,
        address,
        status: err.response?.status
      });

      throw err;
    }
  }

  // Reverse geocode using Nominatim
  async reverseGeocode(lat, lng) {
    try {
      const response = await axios.get(`${this.nominatimBase}/reverse`, {
        params: {
          lat,
          lon: lng,
          format: "json",
          addressdetails: 1
        },
        headers: {
          "User-Agent": this.userAgent
        },
        timeout: 10000
      });

      if (!response.data) {
        throw new Error("No reverse geocode result");
      }

      const r = response.data;

      return {
        formatted_address: r.display_name,
        location: { lat, lng },
        place_id: r.osm_id,
        types: r.type ? [r.type] : [],
        address_components: r.address || {}
      };
    } catch (err) {
      logger.error("Free reverse geocode error", err.message);
      throw err;
    }
  }

  // Nearby search using Geoapify Places API
  async nearbySearch(location, radius = 5000, type = null, keyword = null) {
    try {
      const [lat, lng] = String(location).split(",").map(Number);

      if (!this.validateCoordinates(lat, lng)) {
        throw new Error("Invalid coordinates");
      }

      if (!this.geoapifyApiKey) {
        throw new Error("GEOAPIFY_API_KEY is missing in server .env");
      }

      radius = Math.min(
        Math.max(Number(radius) || 5000, 100),
        50000
      );

      const category = this.getGeoapifyCategory(type);

      const params = {
        categories: category,
        filter: `circle:${lng},${lat},${radius}`,
        bias: `proximity:${lng},${lat}`,
        limit: 50,
        lang: "en",
        apiKey: this.geoapifyApiKey
      };

      if (keyword && String(keyword).trim()) {
        params.name = String(keyword).trim();
      }

      const response = await axios.get(this.geoapifyBase, {
        params,
        timeout: 15000
      });

      const features = response.data?.features || [];

      const places = features
        .map((feature) => {
          const p = feature.properties || {};

          const placeLat = Number(p.lat);
          const placeLng = Number(p.lon);

          if (
            !p.place_id ||
            !Number.isFinite(placeLat) ||
            !Number.isFinite(placeLng)
          ) {
            return null;
          }

          return {
            place_id: p.place_id,
            name: p.name || p.address_line1 || "Unnamed place",
            vicinity:
              p.formatted ||
              [p.address_line1, p.address_line2]
                .filter(Boolean)
                .join(", "),
            formatted_address: p.formatted || "",
            geometry: {
              location: {
                lat: placeLat,
                lng: placeLng
              }
            },
            distance: this.calculateDistance(
              lat,
              lng,
              placeLat,
              placeLng
            ),
            rating: null,
            price_level: null,
            types: p.categories || [],
            opening_hours: p.opening_hours || null,
            photos: []
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance);

      return {
        results: places,
        status: places.length ? "OK" : "ZERO_RESULTS"
      };
    } catch (err) {
      logger.error("Geoapify nearby search error", {
        message: err.message,
        status: err.response?.status,
        response: err.response?.data?.message
      });

      return {
        results: [],
        status: "ERROR"
      };
    }
  }

  // Text search using Nominatim
  async searchPlaces(query, location = null, radius = 50000, type = null) {
    try {
      const response = await axios.get(`${this.nominatimBase}/search`, {
        params: {
          q: query,
          format: "json",
          addressdetails: 1,
          limit: 10
        },
        headers: {
          "User-Agent": this.userAgent
        },
        timeout: 10000
      });

      const results = (response.data || []).map((r) => ({
        place_id: r.osm_id,
        name: r.display_name.split(",")[0],
        formatted_address: r.display_name,
        geometry: {
          location: {
            lat: parseFloat(r.lat),
            lng: parseFloat(r.lon)
          }
        },
        rating: null,
        price_level: null,
        types: r.type ? [r.type] : [],
        opening_hours: null,
        photos: []
      }));

      return {
        results,
        status: results.length ? "OK" : "ZERO_RESULTS"
      };
    } catch (err) {
      logger.error("Free search places error", err.message);

      return {
        results: [],
        status: "ERROR"
      };
    }
  }

  // Directions using OSRM
  async getDirections(origin, destination, mode = "driving") {
    try {
      const [oLat, oLng] = origin.split(",").map(parseFloat);
      const [dLat, dLng] = destination.split(",").map(parseFloat);

      const profile =
        mode === "walking"
          ? "foot"
          : mode === "bicycling"
            ? "bike"
            : "driving";

      const url =
        `${this.osrmBase}/route/v1/${profile}/` +
        `${oLng},${oLat};${dLng},${dLat}`;

      const response = await axios.get(url, {
        params: {
          overview: "full",
          steps: true,
          geometries: "geojson"
        },
        timeout: 15000
      });

      if (!response.data || response.data.code !== "Ok") {
        throw new Error("Routing failed");
      }

      const route = response.data.routes[0];
      const leg = route.legs[0];

      return {
        routes: [
          {
            summary: "OSRM Route",
            legs: [
              {
                distance: {
                  value: leg.distance,
                  text: `${(leg.distance / 1000).toFixed(2)} km`
                },
                duration: {
                  value: leg.duration,
                  text: `${Math.round(leg.duration / 60)} mins`
                },
                start_address: origin,
                end_address: destination,
                start_location: {
                  lat: oLat,
                  lng: oLng
                },
                end_location: {
                  lat: dLat,
                  lng: dLng
                },
                steps: leg.steps.map((s) => ({
                  distance: {
                    value: s.distance,
                    text: `${Math.round(s.distance)} m`
                  },
                  duration: {
                    value: s.duration,
                    text: `${Math.round(s.duration)} s`
                  },
                  instructions: s.name || s.maneuver.type,
                  start_location: {
                    lat: s.maneuver.location[1],
                    lng: s.maneuver.location[0]
                  },
                  end_location: {
                    lat: s.maneuver.location[1],
                    lng: s.maneuver.location[0]
                  },
                  travel_mode: profile.toUpperCase()
                }))
              }
            ],
            overview_polyline: route.geometry,
            bounds: null
          }
        ],
        status: "OK"
      };
    } catch (err) {
      logger.error("Free directions error", err.message);
      throw err;
    }
  }
}

module.exports = new FreeMapService();
