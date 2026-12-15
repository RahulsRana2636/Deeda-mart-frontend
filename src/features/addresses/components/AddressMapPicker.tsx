"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, MapPin, X, Loader2 } from "lucide-react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import type { AddressFormValues } from "../hooks/useAddressForm";

type AddressLocationFields = Partial<AddressFormValues>;

type GeoapifyResult = {
  lat: number;
  lon: number;
  address_line1?: string;
  housenumber?: string;
  street?: string;
  suburb?: string;
  district?: string;
  county?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
  postcode?: string;
  country?: string;
};

type GeoapifyResponse = {
  results?: GeoapifyResult[];
};

type AddressMapPickerProps = {
  latitude?: string | number;
  longitude?: string | number;
  onLocationChange: (fields: AddressLocationFields) => void;
};

const DEFAULT_POSITION: [number, number] = [30.7333, 76.7794];

const API_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY;

function mapAddress(result: GeoapifyResult): AddressLocationFields {
  const houseNumber = result.housenumber?.trim() ?? "";
  const street = result.street?.trim() ?? "";

  return {
    houseBuilding: [houseNumber, street].filter(Boolean).join(" "),
    street,
    landmark: "",
    locality: result.suburb?.trim() ?? "",
    village: result.village?.trim() ?? "",
    city: result.city?.trim() || result.town?.trim() || "",
    district:
      result.district?.trim() || result.county?.trim() || "",
    state: result.state?.trim() ?? "",
    postalCode: result.postcode?.trim() ?? "",
    country: result.country?.trim() ?? "",
    latitude: String(result.lat),
    longitude: String(result.lon),
  };
}

async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<GeoapifyResult | null> {
  if (!API_KEY) {
    throw new Error("Geoapify API key is not configured.");
  }

  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: "json",
    apiKey: API_KEY,
  });

  const response = await fetch(
    `https://api.geoapify.com/v1/geocode/reverse?${params}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve the address for this location.");
  }

  const data = (await response.json()) as GeoapifyResponse;
  return data.results?.[0] ?? null;
}

function MapClickHandler({
  onSelect,
}: {
  onSelect: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapViewportUpdater({
  position,
}: {
  position: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    map.flyTo(position, 16, {
      animate: true,
      duration: 0.8,
    });
  }, [map, position[0], position[1]]);

  return null;
}

export default function AddressMapPicker({
  latitude,
  longitude,
  onLocationChange,
}: AddressMapPickerProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<GeoapifyResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const isSelectingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const hasValidCoords =
    !isNaN(parsedLat) && !isNaN(parsedLng) && parsedLat !== 0 && parsedLng !== 0;

  const [position, setPosition] = useState<[number, number]>(
    hasValidCoords ? [parsedLat, parsedLng] : DEFAULT_POSITION,
  );

  useEffect(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
      setPosition([lat, lng]);
    }
  }, [latitude, longitude]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const [isSearching, setIsSearching] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<div style="width:20px;height:20px;background:#4f46e5;border:3px solid white;border-radius:50%;box-shadow:0 1px 6px #0005"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    [],
  );

  useEffect(() => {
    // If the query was updated because user selected an item or clicked the map, do not search
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }

    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      setIsSearching(false);
      return;
    }

    if (!API_KEY) {
      setError("Configure NEXT_PUBLIC_GEOAPIFY_API_KEY to search addresses.");
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          text: trimmedQuery,
          format: "json",
          filter: "countrycode:in",
          limit: "5",
          apiKey: API_KEY,
        });

        const response = await fetch(
          `https://api.geoapify.com/v1/geocode/autocomplete?${params}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Address search failed. Please try again.");
        }

        const data = (await response.json()) as GeoapifyResponse;
        const results = data.results ?? [];
        setSuggestions(results);
        setIsOpen(results.length > 0);
      } catch (searchError) {
        if (
          !(searchError instanceof DOMException &&
            searchError.name === "AbortError")
        ) {
          setError(
            searchError instanceof Error
              ? searchError.message
              : "Address search failed.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectPosition = async (
    latitude: number,
    longitude: number,
    knownResult?: GeoapifyResult,
  ) => {
    isSelectingRef.current = true;
    setIsOpen(false);
    setSuggestions([]);
    setPosition([latitude, longitude]);
    setError(null);

    // A search result contains the complete new location mapping.
    if (knownResult) {
      const selectedName =
        knownResult.address_line1 ||
        [knownResult.city, knownResult.state].filter(Boolean).join(", ") ||
        "";
      setQuery(selectedName);
      onLocationChange(mapAddress(knownResult));
      return;
    }

    // Clear every location-derived field before reverse geocoding.
    // This prevents old address details from surviving a pin change.
    onLocationChange({
      houseBuilding: "",
      street: "",
      landmark: "",
      locality: "",
      village: "",
      city: "",
      district: "",
      state: "",
      postalCode: "",
      country: "",
      latitude: String(latitude),
      longitude: String(longitude),
    });

    setQuery("");
    setIsResolving(true);

    try {
      const result = await reverseGeocode(latitude, longitude);

      if (result) {
        onLocationChange(mapAddress(result));
        isSelectingRef.current = true;
        setQuery(result.address_line1 ?? "");
      }
    } catch (reverseError) {
      setError(
        reverseError instanceof Error
          ? reverseError.message
          : "Unable to retrieve this address.",
      );
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <section className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Pinpoint Delivery Location
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Search for an area or drag/click the map pin to update your coordinates.
          </p>
        </div>
      </div>

      <div ref={containerRef} className="relative">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              if (suggestions.length > 0) {
                setIsOpen(true);
              }
            }}
            placeholder="Search neighborhood, building, road, or PIN code..."
            autoComplete="off"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 shadow-2xs"
          />

          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setIsOpen(false);
              }}
              className="absolute right-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {isSearching && (
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-indigo-600">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Searching locations...</span>
          </div>
        )}

        {isOpen && suggestions.length > 0 && (
          <ul className="absolute z-[1000] mt-1.5 max-h-60 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {suggestions.map((result, index) => (
              <li key={`${result.lat}-${result.lon}-${index}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void selectPosition(result.lat, result.lon, result);
                  }}
                  onClick={() =>
                    void selectPosition(result.lat, result.lon, result)
                  }
                  className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-50/60"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {result.address_line1 ??
                        [result.city, result.state, result.postcode]
                          .filter(Boolean)
                          .join(", ")}
                    </p>
                    {(result.city || result.state || result.postcode) && (
                      <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                        {[result.suburb, result.city, result.state, result.postcode]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}

      {/* Map Container */}
      <div className="relative z-0 h-72 overflow-hidden rounded-2xl border border-slate-200 shadow-inner sm:h-80">
        <MapContainer
          center={position}
          zoom={12}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            url={
              API_KEY
                ? `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${API_KEY}`
                : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            }
            attribution={
              API_KEY
                ? 'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | © OpenMapTiles | © OpenStreetMap contributors'
                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
            maxZoom={20}
          />

          <MapViewportUpdater position={position} />

          <MapClickHandler
            onSelect={(latitude, longitude) =>
              void selectPosition(latitude, longitude)
            }
          />

          <Marker
            key={`${position[0]}-${position[1]}`}
            position={position}
            icon={markerIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const marker = event.target as L.Marker;
                const point = marker.getLatLng();

                void selectPosition(point.lat, point.lng);
              },
            }}
          />

          <CircleMarker
            key={`circle-${position[0]}-${position[1]}`}
            center={position}
            radius={2}
            pathOptions={{ color: "#4f46e5", fillOpacity: 0 }}
          />
        </MapContainer>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          Pinpoint Position
        </span>

        <span>
          {isResolving ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600">
              <Loader2 className="h-3 w-3 animate-spin" /> Fetching address...
            </span>
          ) : (
            <span className="font-mono text-[11px] text-slate-400">
              {position[0].toFixed(5)}, {position[1].toFixed(5)}
            </span>
          )}
        </span>
      </div>
    </section>
  );
}