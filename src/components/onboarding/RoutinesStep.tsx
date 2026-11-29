"use client";

import React from "react";
import { Users } from "lucide-react";
import type { HouseholdMember, TransportMode } from "@/types/domain";

interface RoutinesStepProps {
  members: HouseholdMember[];
  onUpdateMember: (id: string, patch: Partial<HouseholdMember>) => void;
}

/** Step 3 of onboarding: role-adaptive daily routine capture per member. */
export function RoutinesStep({ members, onUpdateMember }: RoutinesStepProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-slate-600">
        Questions adapt automatically to each household member&apos;s role.
      </p>

      {members.map((m) => {
        const isChild =
          m.ageGroup.startsWith("child") || m.ageGroup === "teen_13_17" || m.role === "child";
        const isSenior = m.ageGroup === "senior_60_plus" || m.role === "senior_citizen";
        const isWorker = m.role === "working_professional" || m.role === "parent";

        return (
          <fieldset key={m.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
            <legend className="flex items-center gap-2 px-1 font-semibold text-slate-900">
              <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>{m.label}</span>
            </legend>

            {isChild && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`school-timing-${m.id}`} className="block text-xs font-medium text-slate-700">
                    School Timings
                  </label>
                  <input
                    id={`school-timing-${m.id}`}
                    type="text"
                    value={m.routine.schoolTiming ?? "07:45-14:00"}
                    onChange={(e) =>
                      onUpdateMember(m.id, { routine: { ...m.routine, schoolTiming: e.target.value } })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor={`school-transport-${m.id}`} className="block text-xs font-medium text-slate-700">
                    School Transport
                  </label>
                  <select
                    id={`school-transport-${m.id}`}
                    value={m.routine.schoolTransport ?? "school_bus"}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, schoolTransport: e.target.value as TransportMode },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <option value="school_bus">School Bus</option>
                    <option value="carpool">Shared Carpool</option>
                    <option value="car_solo">Family Car</option>
                    <option value="two_wheeler">Two-wheeler</option>
                    <option value="walk_cycle">Walk / Cycle</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`play-window-${m.id}`} className="block text-xs font-medium text-slate-700">
                    Outdoor Play Window
                  </label>
                  <input
                    id={`play-window-${m.id}`}
                    type="text"
                    value={m.routine.outdoorPlayTime ?? "17:00-18:15"}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, outdoorPlayTime: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
              </div>
            )}

            {isSenior && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`walk-time-${m.id}`} className="block text-xs font-medium text-slate-700">
                    Morning Walk Time
                  </label>
                  <input
                    id={`walk-time-${m.id}`}
                    type="text"
                    value={m.routine.morningWalkTime ?? "06:30"}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, morningWalkTime: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor={`hours-indoors-${m.id}`} className="block text-xs font-medium text-slate-700">
                    Typical Hours Indoors / Day
                  </label>
                  <input
                    id={`hours-indoors-${m.id}`}
                    type="number"
                    min={1}
                    max={24}
                    value={m.routine.typicalHoursIndoors ?? 20}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, typicalHoursIndoors: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
                <div className="flex items-center pt-5">
                  <label
                    htmlFor={`natural-vent-${m.id}`}
                    className="flex items-center gap-2 text-xs font-medium text-slate-700"
                  >
                    <input
                      id={`natural-vent-${m.id}`}
                      type="checkbox"
                      checked={m.routine.prefersNaturalVentilation ?? true}
                      onChange={(e) =>
                        onUpdateMember(m.id, {
                          routine: { ...m.routine, prefersNaturalVentilation: e.target.checked },
                        })
                      }
                      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                    />
                    Prefers natural window ventilation
                  </label>
                </div>
              </div>
            )}

            {isWorker && !isChild && !isSenior && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`commute-mode-${m.id}`} className="block text-xs font-medium text-slate-700">
                    Commute Mode
                  </label>
                  <select
                    id={`commute-mode-${m.id}`}
                    value={m.routine.commuteMode ?? "car_solo"}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, commuteMode: e.target.value as TransportMode },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <option value="car_solo">Solo Car</option>
                    <option value="two_wheeler">Two-wheeler</option>
                    <option value="metro">Metro</option>
                    <option value="bus">City Bus</option>
                    <option value="carpool">Carpool</option>
                    <option value="work_from_home">Remote / WFH</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`commute-dist-${m.id}`} className="block text-xs font-medium text-slate-700">
                    One-Way Distance (km)
                  </label>
                  <input
                    id={`commute-dist-${m.id}`}
                    type="number"
                    min={0}
                    max={120}
                    value={m.routine.commuteDistanceKm ?? 12}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, commuteDistanceKm: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor={`commute-dep-${m.id}`} className="block text-xs font-medium text-slate-700">
                    Morning Departure
                  </label>
                  <input
                    id={`commute-dep-${m.id}`}
                    type="text"
                    value={m.routine.commuteDeparture ?? "08:30"}
                    onChange={(e) =>
                      onUpdateMember(m.id, {
                        routine: { ...m.routine, commuteDeparture: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
              </div>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
