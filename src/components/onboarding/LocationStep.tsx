"use client";

import React from "react";
import { Check, Compass, MapPin, Search } from "lucide-react";
import type { LocationProfile } from "@/types/domain";

interface LocationStepProps {
  location: LocationProfile;
  setLocation: (loc: LocationProfile) => void;
  cityQuery: string;
  onSearchCity: (q: string) => void;
  cityResults: LocationProfile[];
  searchingCity: boolean;
  geoMessage: string | null;
  onGeolocate: () => void;
}

/** Step 1 of onboarding: city search + geolocation picker. */
export function LocationStep({
  location,
  setLocation,
  cityQuery,
  onSearchCity,
  cityResults,
  searchingCity,
  geoMessage,
  onGeolocate,
}: LocationStepProps) {
  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => void onSearchCity(e.target.value)}
            placeholder="Search Indian city or town (e.g., Delhi, Pune, Patna, Jaipur)"
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
            aria-label="Search city"
          />
        </div>
        <button
          type="button"
          onClick={onGeolocate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100"
        >
          <Compass className="h-4 w-4" />
          Use Current Location
        </button>
      </div>

      {geoMessage && <p className="text-xs text-teal-800">{geoMessage}</p>}
      {searchingCity && <p className="text-xs text-slate-500">Searching Open-Meteo Geocoding...</p>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {cityResults.map((c) => {
          const selected =
            c.city === location.city && Math.abs(c.latitude - location.latitude) < 0.05;
          return (
            <button
              key={`${c.city}-${c.latitude}`}
              type="button"
              onClick={() => setLocation(c)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                selected
                  ? "border-teal-600 bg-teal-50 text-teal-950"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div>
                <p className="font-semibold">{c.city}</p>
                <p className="text-xs text-slate-500">
                  {c.state} ({c.latitude.toFixed(2)}, {c.longitude.toFixed(2)})
                </p>
              </div>
              {selected && <Check className="h-4 w-4 text-teal-700" />}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 flex items-center gap-2">
        <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
        <span>
          Selected: <strong>{location.city}</strong>, {location.state} ({location.latitude.toFixed(3)},{" "}
          {location.longitude.toFixed(3)})
        </span>
      </div>
    </div>
  );
}
