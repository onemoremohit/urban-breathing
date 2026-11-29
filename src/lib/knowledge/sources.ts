export interface AuthoritativeSource {
  id: string;
  organization: string;
  title: string;
  url: string;
  topic: string;
  summary: string;
}

export const AUTHORITATIVE_SOURCES: AuthoritativeSource[] = [
  {
    id: "cpcb_aqi",
    organization: "Central Pollution Control Board (CPCB), Govt. of India",
    title: "National Air Quality Index (NAQI) Framework & Health Breakpoints",
    url: "https://cpcb.nic.in/National-Air-Quality-Index/",
    topic: "India AQI Standards",
    summary:
      "Defines India's 6 AQI categories (Good, Satisfactory, Moderate, Poor, Very Poor, Severe) across 8 pollutants using 24-hour and 8-hour averaging periods.",
  },
  {
    id: "who_aqg",
    organization: "World Health Organization (WHO)",
    title: "WHO Global Air Quality Guidelines (2021)",
    url: "https://www.who.int/publications/i/item/9789240034228",
    topic: "Health-Based Pollutant Guidelines",
    summary:
      "Provides global health-based guideline levels for PM2.5 (15 µg/m³ 24-hr), PM10 (45 µg/m³ 24-hr), NO₂, SO₂, CO, and O₃.",
  },
  {
    id: "epa_air_cleaners",
    organization: "U.S. Environmental Protection Agency (US EPA)",
    title: "Guide to Air Cleaners in the Home",
    url: "https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home",
    topic: "Indoor Air & HEPA Filtration",
    summary:
      "Explains CADR, Air Changes per Hour (ACH), mechanical HEPA filtration, and advises against ozone-generating air cleaners.",
  },
  {
    id: "epa_ozone_warning",
    organization: "U.S. Environmental Protection Agency (US EPA)",
    title: "Ozone Generators That Are Sold as Air Cleaners",
    url: "https://www.epa.gov/indoor-air-quality-iaq/ozone-generators-are-sold-air-cleaners",
    topic: "Indoor Air Safety",
    summary:
      "Warns that ozone-generating devices can harm lung function and are ineffective at safe indoor concentrations for removing particulate pollution.",
  },
  {
    id: "ala_indoor",
    organization: "American Lung Association",
    title: "Protecting Yourself from Particle Pollution & Indoor Air Tips",
    url: "https://www.lung.org/clean-air/indoor-air",
    topic: "Vulnerable Groups & Indoor Protection",
    summary:
      "Guidance on reducing indoor dust, managing combustion sources, and protecting children and older adults during high-pollution days.",
  },
  {
    id: "airnow_guide",
    organization: "AirNow (U.S. EPA & Partners)",
    title: "Particle Pollution and Your Health / Activity Guides",
    url: "https://www.airnow.gov/aqi/aqi-basics/",
    topic: "Outdoor Activity Guidance",
    summary:
      "Explains how reducing intensity and duration of outdoor exertion lowers total inhaled pollutant dose during elevated PM2.5 periods.",
  },
  {
    id: "wri_india_ghg",
    organization: "India GHG Program (WRI India, TERI, CII)",
    title: "India-Specific Road Transport Emission Factors",
    url: "https://indiaghgp.org/",
    topic: "Sustainable Transport Emissions",
    summary:
      "Provides India-specific emission intensity benchmarks for passenger cars, intracity buses, and urban rail transit.",
  },
];

export interface GlossaryTerm {
  term: string;
  hiTerm: string;
  shortExplainEn: string;
  shortExplainHi: string;
  detailEn: string;
  detailHi: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: "PM2.5",
    hiTerm: "पीएम 2.5 (PM2.5)",
    shortExplainEn: "Very small particles in the air that can enter deep into the respiratory system.",
    shortExplainHi: "हवा में मौजूद बहुत सूक्ष्म कण जो सांस के साथ फेफड़ों की गहराई तक जा सकते हैं।",
    detailEn:
      "Fine particulate matter smaller than 2.5 micrometres (about 30 times smaller than a human hair). Major sources include vehicle exhaust, biomass burning, industrial emissions, and winter smog.",
    detailHi:
      "2.5 माइक्रोमीटर से छोटे सूक्ष्म कण। इनके मुख्य स्रोत वाहनों का धुआं, कचरा/पराली जलाना, उद्योग और सर्दियों की धुंध हैं।",
  },
  {
    term: "PM10",
    hiTerm: "पीएम 10 (PM10)",
    shortExplainEn: "Coarser inhalable particles from road dust, construction, and smoke.",
    shortExplainHi: "सड़क की धूल, निर्माण कार्य और धुएं से आने वाले बड़े कण।",
    detailEn:
      "Particulate matter smaller than 10 micrometres. It irritates airways, eyes, and throat, especially near busy roads or construction sites.",
    detailHi:
      "10 माइक्रोमीटर से छोटे कण जो गले, आंखों और सांस की नली में जलन पैदा कर सकते हैं।",
  },
  {
    term: "AQI",
    hiTerm: "वायु गुणवत्ता सूचकांक (AQI)",
    shortExplainEn: "A number used to describe how polluted the air is.",
    shortExplainHi: "हवा कितनी प्रदूषित है, यह बताने वाला एक मानक नंबर।",
    detailEn:
      "India's CPCB AQI ranges from 0 to 500 across six bands (Good to Severe). US AQI and European AQI use different scales and should never be mixed.",
    detailHi:
      "भारत का CPCB AQI 0 से 500 के बीच छह श्रेणियों (अच्छा से गंभीर) में होता है। US AQI का पैमाना अलग होता है।",
  },
  {
    term: "CADR",
    hiTerm: "सीएडीआर (CADR)",
    shortExplainEn: "How much filtered air an air purifier delivers in a given amount of time.",
    shortExplainHi: "एक एयर प्यूरीफायर तय समय में कितनी साफ हवा कमरे में देता है।",
    detailEn:
      "Clean Air Delivery Rate (measured in CFM or m³/h). Smoke CADR is the best benchmark for fine PM2.5 particles.",
    detailHi:
      "क्लीन एयर डिलीवरी रेट (CFM या m³/h में)। PM2.5 के लिए 'स्मोक CADR' सबसे महत्वपूर्ण माप है।",
  },
  {
    term: "ACH",
    hiTerm: "एयर चेंजेस प्रति घंटा (ACH)",
    shortExplainEn: "How many times in one hour a purifier filters the entire room's air volume.",
    shortExplainHi: "एक घंटे में प्यूरीफायर कमरे की पूरी हवा को कितनी बार छानता है।",
    detailEn:
      "For elevated particle pollution, US EPA and AHAM planning estimates typically target 4 to 5 Air Changes per Hour.",
    detailHi:
      "प्रदूषण के दिनों में US EPA और AHAM के अनुसार 4 से 5 ACH का लक्ष्य बेहतर माना जाता है।",
  },
];
