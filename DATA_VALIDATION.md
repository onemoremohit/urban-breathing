# UrbanBreathing — Data Validation & Integrity Audit

**Audit Date:** `2026-11-29`  
**Audited Modules:** `src/lib/providers/cpcb.ts`, `src/lib/providers/openaq.ts`, `src/lib/providers/air-quality-service.ts`, `src/lib/engine/aqi.ts`

---

## 1. Empirical Audit of CPCB (`data.gov.in` Resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`)

### Live Payload Schema
Real responses from `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` contain:
- `country`, `state`, `city`, `station`
- `latitude`, `longitude`
- `last_update` (formatted `DD-MM-YYYY HH:mm:ss` in IST)
- `pollutant_id` (`PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `OZONE`, `NH3`)
- `min_value`, `max_value`, `avg_value` (string numeric values or `"NA"`)

### Empirical Proof: `avg_value` Is a CPCB Pollutant Sub-Index (0–500 Scale), Not Raw `µg/m³`
On `2026-11-29`, we cross-checked the **exact same monitoring station** (`Shastri Nagar, Jaipur - RSPCB`) across both CPCB (`data.gov.in` at `18:00 IST`) and OpenAQ v3 (`location 5612` at `17:00 IST`):

| Pollutant | OpenAQ v3 Raw Measurement | CPCB `min / avg / max` | Validation Conclusion |
| :--- | :--- | :--- | :--- |
| **PM2.5** | `135.4 µg/m³` | `101 / 230 / 312` | `135.4 µg/m³` maps to CPCB sub-index `~312` (`max_value: 312`), while `230` is the 24-hour rolling CPCB PM2.5 sub-index. |
| **PM10** | `179.9 µg/m³` | `107 / 128 / 159` | `179.9 µg/m³` maps to CPCB sub-index `~154` (`max_value: 159`), while `128` is the 24-hour rolling CPCB PM10 sub-index. |
| **CO** | `1.19` (hourly unit) | `41 / 51 / 67` | Raw ambient CO is `~1 mg/m³`; `avg_value: 51` is strictly on the 0–500 CPCB sub-index scale (`1.1 mg/m³` = sub-index `51`). |
| **O₃** | `74.45 µg/m³` | `72 / 84 / 99` | Matches 8-hour CPCB sub-index scale (`51–100` Satisfactory). |

**Implementation Enforcements in `cpcb.ts`:**
1. All CPCB `avg_value` fields are stored with `unit: "CPCB Sub-Index"` and `subIndex: val`, never mislabelled as raw `µg/m³`.
2. Out-of-bounds values (`< 0` or `> 500` or `"NA"`) are rejected (`null`).
3. **No Cross-Station or Incompatible-Timestamp Mixing:** Records are grouped strictly by `station`. Within a station, any pollutant reading whose `last_update` is more than `3 hours` (`MAX_TIMESTAMP_SKEW_MS`) older than the station's newest reading is excluded.
4. **CPCB Data-Sufficiency Rule:** Overall India CPCB AQI (`max` sub-index) is only published when `>= 3` valid pollutant sub-indices exist **and** at least one is `PM2.5` or `PM10`. Stations like `Borivali East, Mumbai - IITM` (2 pollutants) or `Patparganj, Delhi - DPCC` (missing PM2.5/PM10 at 12:00 IST) return `aqi: null`, `aqiStandard: "Raw Pollutants Only"` — never a fabricated AQI.

---

## 2. OpenAQ v3 Geographic & Freshness Integrity

### Live Findings
- Querying `/v3/locations?limit=5` frequently returned decommissioned stations from 2017–2020 (`id=13` Delhi 2018, `id=2598` Airoli 2020, `id=2345` Jaipur 2017).
- Some multi-sensor stations (e.g., Jaipur `5612`, Bengaluru `6146655`) retained legacy sensor readings from `2022` or `2025` alongside active `2026-11-29` sensors.

**Implementation Enforcements in `openaq.ts`:**
1. Query `limit=100` within `MAX_OPENAQ_DISTANCE_KM = 25` (`25,000 m`).
2. Exclude any station lacking valid coordinates or whose actual Haversine distance exceeds `25 km`.
3. Prioritize active stations (`datetimeLast.utc` within 72 hours), preferring stations **within the selected city** (`<= 12 km`) over nearest regional stations (`12–25 km`), and explicitly populate `localityScope` (`"within_city"` vs `"nearest_regional"`).
4. Filter individual `/latest` sensor items so stale readings `> 48 hours` older than the station's freshest reading are discarded.

---

## 3. Standard Separation & Freshness Rules (`aqi.ts`)
- **India CPCB AQI (`0–500`)**, **US EPA AQI (`0–500`)**, and **Raw Concentrations (`µg/m³` / `mg/m³`)** are never mixed or converted silently under the wrong label.
- **Open-Meteo Forecasts** are strictly marked `dataType: "model_forecast"` and never presented as ground monitoring-station observations.
- **Freshness Classification:** `fresh` (`<= 180 min`), `aging` (`181–720 min`), `stale` (`> 720 min`), `unavailable` (missing/invalid timestamp).
