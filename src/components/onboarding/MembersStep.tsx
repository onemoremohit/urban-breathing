"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { AgeGroup, HouseholdMember, HouseholdRole } from "@/types/domain";

interface MembersStepProps {
  members: HouseholdMember[];
  onAddMember: () => void;
  onUpdateMember: (id: string, patch: Partial<HouseholdMember>) => void;
  onRemoveMember: (id: string) => void;
}

/** Step 2 of onboarding: add / edit / remove household members with accessible labels. */
export function MembersStep({ members, onAddMember, onUpdateMember, onRemoveMember }: MembersStepProps) {
  return (
    <div className="mt-5 space-y-4">
      <p className="text-sm text-slate-600">
        No exact birth dates or sensitive medical records needed. Add everyone whose daily routine we
        should protect.
      </p>

      <div className="space-y-3">
        {members.map((m, idx) => {
          const labelId = `member-label-${m.id}`;
          const ageId = `member-age-${m.id}`;
          const roleId = `member-role-${m.id}`;

          return (
            <fieldset
              key={m.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-12 sm:items-end"
            >
              <legend className="sr-only">Household member #{idx + 1}</legend>
              <div className="sm:col-span-4">
                <label htmlFor={labelId} className="block text-xs font-semibold text-slate-700">
                  Label / Name (#{idx + 1})
                </label>
                <input
                  id={labelId}
                  type="text"
                  value={m.label}
                  onChange={(e) => onUpdateMember(m.id, { label: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor={ageId} className="block text-xs font-semibold text-slate-700">
                  Age Group
                </label>
                <select
                  id={ageId}
                  value={m.ageGroup}
                  onChange={(e) => onUpdateMember(m.id, { ageGroup: e.target.value as AgeGroup })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <option value="child_0_5">Child: 0–5 years</option>
                  <option value="child_6_12">Child: 6–12 years</option>
                  <option value="teen_13_17">Teenager: 13–17 years</option>
                  <option value="adult_18_59">Adult: 18–59 years</option>
                  <option value="senior_60_plus">Senior citizen: 60+ years</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor={roleId} className="block text-xs font-semibold text-slate-700">
                  Household Role
                </label>
                <select
                  id={roleId}
                  value={m.role}
                  onChange={(e) => onUpdateMember(m.id, { role: e.target.value as HouseholdRole })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <option value="working_professional">Working Professional</option>
                  <option value="parent">Parent</option>
                  <option value="child">Child / Student</option>
                  <option value="senior_citizen">Senior Citizen</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onRemoveMember(m.id)}
                  disabled={members.length <= 1}
                  aria-label={`Remove ${m.label || `member ${idx + 1}`}`}
                  className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </fieldset>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onAddMember}
        className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Household Member
      </button>
    </div>
  );
}
