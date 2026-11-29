"use client";

import React from "react";
import type { CookingFuel, VentilationQuality } from "@/types/domain";

interface IndoorStepProps {
  cookingFuel: CookingFuel;
  setCookingFuel: (v: CookingFuel) => void;
  ventilation: VentilationQuality;
  setVentilation: (v: VentilationQuality) => void;
  hasKitchenExhaust: boolean;
  setHasKitchenExhaust: (v: boolean) => void;
  exhaustVentsOutside: boolean;
  setExhaustVentsOutside: (v: boolean) => void;
  hasAirPurifier: boolean;
  setHasAirPurifier: (v: boolean) => void;
  roomLengthFt: number;
  setRoomLengthFt: (v: number) => void;
  roomWidthFt: number;
  setRoomWidthFt: (v: number) => void;
  purifierCadrCfm: string;
  setPurifierCadrCfm: (v: string) => void;
}

/** Step 4 of onboarding: optional indoor home environment inputs. */
export function IndoorStep({
  cookingFuel,
  setCookingFuel,
  ventilation,
  setVentilation,
  hasKitchenExhaust,
  setHasKitchenExhaust,
  exhaustVentsOutside,
  setExhaustVentsOutside,
  hasAirPurifier,
  setHasAirPurifier,
  roomLengthFt,
  setRoomLengthFt,
  roomWidthFt,
  setRoomWidthFt,
  purifierCadrCfm,
  setPurifierCadrCfm,
}: IndoorStepProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-slate-600">
        Optional — leave anything blank if you aren&apos;t sure. We use this to tailor indoor &amp; budget tips.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="indoor-cooking-fuel" className="block text-xs font-semibold text-slate-700">
            Primary Cooking Fuel
          </label>
          <select
            id="indoor-cooking-fuel"
            value={cookingFuel}
            onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <option value="lpg">LPG Gas</option>
            <option value="induction">Induction</option>
            <option value="electric">Electric</option>
            <option value="biomass">Biomass / Wood / Coal</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label htmlFor="indoor-ventilation" className="block text-xs font-semibold text-slate-700">
            Home Ventilation
          </label>
          <select
            id="indoor-ventilation"
            value={ventilation}
            onChange={(e) => setVentilation(e.target.value as VentilationQuality)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <option value="well_ventilated">Well ventilated (cross breeze)</option>
            <option value="moderate">Moderate ventilation</option>
            <option value="sealed_low">Mostly sealed / AC home</option>
          </select>
        </div>
      </div>

      <fieldset className="flex flex-wrap gap-4 pt-1">
        <legend className="sr-only">Indoor exhaust and filtration equipment</legend>
        <label htmlFor="indoor-kitchen-exhaust" className="flex items-center gap-2 text-sm text-slate-700">
          <input
            id="indoor-kitchen-exhaust"
            type="checkbox"
            checked={hasKitchenExhaust}
            onChange={(e) => setHasKitchenExhaust(e.target.checked)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
          Kitchen has exhaust fan / chimney
        </label>
        <label htmlFor="indoor-exhaust-outside" className="flex items-center gap-2 text-sm text-slate-700">
          <input
            id="indoor-exhaust-outside"
            type="checkbox"
            checked={exhaustVentsOutside}
            onChange={(e) => setExhaustVentsOutside(e.target.checked)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
          Exhaust ducts directly outdoors
        </label>
        <label htmlFor="indoor-has-purifier" className="flex items-center gap-2 text-sm text-slate-700">
          <input
            id="indoor-has-purifier"
            type="checkbox"
            checked={hasAirPurifier}
            onChange={(e) => setHasAirPurifier(e.target.checked)}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
          Have a HEPA air purifier
        </label>
      </fieldset>

      <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <legend className="sr-only">Main room dimensions and purifier CADR</legend>
        <div>
          <label htmlFor="indoor-room-length" className="block text-xs font-medium text-slate-700">
            Main Room Length (ft)
          </label>
          <input
            id="indoor-room-length"
            type="number"
            value={roomLengthFt}
            onChange={(e) => setRoomLengthFt(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
        </div>
        <div>
          <label htmlFor="indoor-room-width" className="block text-xs font-medium text-slate-700">
            Main Room Width (ft)
          </label>
          <input
            id="indoor-room-width"
            type="number"
            value={roomWidthFt}
            onChange={(e) => setRoomWidthFt(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
        </div>
        {hasAirPurifier && (
          <div>
            <label htmlFor="indoor-purifier-cadr" className="block text-xs font-medium text-slate-700">
              Purifier CADR (CFM, if known)
            </label>
            <input
              id="indoor-purifier-cadr"
              type="number"
              placeholder="Optional"
              value={purifierCadrCfm}
              onChange={(e) => setPurifierCadrCfm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
          </div>
        )}
      </fieldset>
    </div>
  );
}
