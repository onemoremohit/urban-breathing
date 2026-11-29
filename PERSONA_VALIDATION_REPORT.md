# UrbanBreathing — Four-Persona Validation Report (Phase 15)

**Validation Date:** `2026-11-29`  
**Common Environmental Context (Identical Across All 4 Personas):**
- **City:** Delhi (`28.6139, 77.2090`)
- **Observation:** `India CPCB 336 (Very Poor)`, Dominant Pollutant: `PM2.5` (`165`), `PM10` (`292`), `fresh` (`28m ago`)
- **Forecast:** 24-hour winter diurnal curve with afternoon dip (`~98 µg/m³`) and morning/night peaks (`~185 µg/m³`)

---

## Side-by-Side Comparison of Generated Daily Plans

| Dimension | Persona A: Working Professional | Persona B: Parent + School Child | Persona C: Senior Citizen | Persona D: Multi-Generational Family |
| :--- | :--- | :--- | :--- | :--- |
| **Members** | Rohan (Adult, 18–59, Working Professional) | Meera (Parent) + Aarav (Child, 8 yrs) | Dadi / Grandmother (68 yrs, Senior Citizen) | Father + Mother + Child (8 yrs) + Grandmother (68 yrs) |
| **Budget & Indoor Setup** | `low_cost`, No Purifier, Induction cooking | `moderate`, HEPA Purifier (190 CFM), LPG + exhaust | `free_only`, No Purifier, LPG, **no kitchen exhaust** | `low_cost`, HEPA Purifier (210 CFM, filter due soon), LPG + exhaust |
| **Morning Action** | *"Use remote work or shift Rohan's 08:30 commute"* (Cost: `Free`, Priority: `high`) | *"Protect Aarav during 07:45–14:00 school commute"* (Cost: `Low-cost`, Priority: `high`) | *"Skip Dadi's early 06:30 outdoor walk — switch to indoor mobility"* (Cost: `Free`, Priority: `high`) | **3 tailored morning actions:** Father WFH/shift `08:30`, Mother commute protection `08:15`, Child school bus `07:45–14:00`, Grandmother skip `06:30` walk |
| **Afternoon Action** | Keep windows shut; low-infiltration indoor mode | Keep windows shut; run HEPA unit | Keep windows shut; damp-mop instead of sweeping | **Coordinated Cross-Generation Action:** *"Coordinate errands & clean-air zoning across generations"* — working adults batch groceries/pharmacy on return so senior avoids outdoor trips |
| **Evening Action** | *"Plan Rohan's 18:45 return commute to avoid solo vehicle emissions"* (Metro/carpool) + *"Maintain clean kitchen exhaust habits"* (Induction) | *"Move Aarav's 17:00–18:30 outdoor play indoors today"* + *"Control indoor cooking emissions"* (LPG) | *"Control indoor cooking emissions during dinner preparation"* — **cracks kitchen-only window & closes bedroom door** because no exhaust exists | Father metro/carpool `18:45`, Mother enclosed commute `18:00`, Child indoor play `17:00–18:15`, LPG kitchen exhaust control |
| **Night Action** | *"Nighttime dust control & tomorrow's air prep"* (No purifier; damp-wipe) | *"Nighttime HEPA routine & filter check"* (Run purifier on Sleep mode) | *"Prioritize clean sleeping air in Dadi's room"* (Free damp cloth gap-sealing + dust control) | *"Prioritize clean sleeping air in Grandmother's room"* (HEPA continuous) + filter maintenance check |
| **Sustainable Alternatives** | Replace solo car trips with Metro/AC Bus (`WRI India` CO₂e calc) | Coordinate shared school carpool | Batch errands / local delivery on poor-air days | Combined metro shift, school carpool, and shared household errand batching |

---

## Verification Conclusion
The deterministic planner (`src/lib/engine/planner.ts`) and sustainability engine (`src/lib/engine/sustainability.ts`) produce structurally distinct actions, timings, cost tiers, indoor cooking/purifier behaviors, and member-targeted explanations across all four personas under identical environmental conditions. Verified automatically in `tests/unit/planner-and-calculators.test.ts`.
