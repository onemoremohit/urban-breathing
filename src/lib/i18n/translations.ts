import type { LanguageCode } from "@/types/domain";

export interface TranslationDictionary {
  appName: string;
  tagline: string;
  nav: {
    home: string;
    dailyPlan: string;
    airQuality: string;
    indoorAir: string;
    sustainable: string;
    assistant: string;
    household: string;
    settings: string;
  };
  common: {
    refresh: string;
    loading: string;
    save: string;
    cancel: string;
    edit: string;
    back: string;
    next: string;
    skip: string;
    complete: string;
    completed: string;
    skipped: string;
    whySuggested: string;
    cheaperAlt: string;
    source: string;
    timestamp: string;
    unavailable: string;
    disclaimerTitle: string;
    demoBanner: string;
    exitDemo: string;
  };
  home: {
    priorityTitle: string;
    cleanWindowTitle: string;
    fiveQuestionsTitle: string;
    quickJumpPlan: string;
    quickJumpIndoor: string;
    quickJumpSustain: string;
    quickJumpAi: string;
    onboardingCtaTitle: string;
    onboardingCtaDesc: string;
    startOnboarding: string;
  };
  airQuality: {
    title: string;
    subtitle: string;
    stationObsTitle: string;
    forecastTitle: string;
    forecastSubtitle: string;
    pollutantsTitle: string;
    glossaryTitle: string;
    diagnosticsTitle: string;
    noStationTitle: string;
    noStationDesc: string;
  };
  planner: {
    title: string;
    subtitle: string;
    regenerate: string;
    cleanWindows: string;
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  indoor: {
    title: string;
    subtitle: string;
    ventilationAdvisor: string;
    purifierSizing: string;
    calculateCadr: string;
    roomGuide: string;
    budgetFilter: string;
  };
  sustainable: {
    title: string;
    subtitle: string;
    impactCalculator: string;
    householdTracker: string;
    communityMode: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    suggestedLabel: string;
  };
  household: {
    title: string;
    subtitle: string;
    personaSwitcher: string;
    membersTitle: string;
    addMember: string;
    indoorTitle: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageLabel: string;
    accessibilityLabel: string;
    largeText: string;
    highContrast: string;
    demoModeTitle: string;
    demoModeDesc: string;
    resetProfile: string;
    providerStatus: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    appName: "UrbanBreathing",
    tagline: "Understand Your Air. Protect Your Family. Change Your Everyday.",
    nav: {
      home: "Home",
      dailyPlan: "My Daily Plan",
      airQuality: "Air Quality",
      indoorAir: "Indoor Air",
      sustainable: "Sustainable Living",
      assistant: "AI Assistant",
      household: "My Household",
      settings: "Settings",
    },
    common: {
      refresh: "Refresh Data",
      loading: "Loading air quality & household plan...",
      save: "Save Changes",
      cancel: "Cancel",
      edit: "Edit",
      back: "Back",
      next: "Next",
      skip: "Skip",
      complete: "Mark Completed",
      completed: "Completed",
      skipped: "Skipped",
      whySuggested: "Ask AI Why",
      cheaperAlt: "Cheaper Alternative",
      source: "Source",
      timestamp: "Last Updated",
      unavailable: "Unavailable",
      disclaimerTitle: "Environmental & Educational Guidance Notice",
      demoBanner: "Explicit Demonstration Mode Active — Showing clearly labelled winter-smog fixture data for testing.",
      exitDemo: "Switch Back to Live Data",
    },
    home: {
      priorityTitle: "Today's Most Important Family Actions",
      cleanWindowTitle: "Next Recommended Clean-Air Window",
      fiveQuestionsTitle: "Your Five Daily Air Answers",
      quickJumpPlan: "Open Full Daily Plan",
      quickJumpIndoor: "Protect Indoor Air",
      quickJumpSustain: "Sustainable Choices",
      quickJumpAi: "Ask UrbanBreathing AI",
      onboardingCtaTitle: "Personalize UrbanBreathing for Your Family",
      onboardingCtaDesc: "Tell us who lives in your home and their daily schedules so every recommendation fits your routine.",
      startOnboarding: "Setup Household Profile (2 mins)",
    },
    airQuality: {
      title: "Live Air Quality Intelligence",
      subtitle: "Verified monitoring-station observations separated strictly from hourly model forecasts.",
      stationObsTitle: "Monitoring Station Observation",
      forecastTitle: "Hourly Pollutant Forecast (Modelled)",
      forecastSubtitle: "Separate from station readings — used to plan cleaner-air windows.",
      pollutantsTitle: "Measured Pollutants",
      glossaryTitle: "Plain-Language Air Glossary",
      diagnosticsTitle: "Provider & Data Freshness Diagnostics",
      noStationTitle: "Live station observation currently unavailable",
      noStationDesc: "No configured station provider returned a reading for this city. We never fabricate live AQI values; Open-Meteo forecast guidance is shown separately below.",
    },
    planner: {
      title: "Personalized Daily Action & Exposure Planner",
      subtitle: "Built from your household members, daily schedules, indoor setup, live readings, and forecast.",
      regenerate: "Regenerate Plan",
      cleanWindows: "Find My Clean-Air Windows",
      morning: "Morning",
      afternoon: "Afternoon",
      evening: "Evening",
      night: "Night",
    },
    indoor: {
      title: "Make Your Home a Cleaner-Air Space",
      subtitle: "Practical, budget-conscious indoor air protection organized by room and household priority.",
      ventilationAdvisor: "Indoor Ventilation Advisor",
      purifierSizing: "Air Purifier Sizing & CADR Assistant",
      calculateCadr: "Calculate Required CADR",
      roomGuide: "Room-by-Room Protection Guide",
      budgetFilter: "Filter by Cost Level",
    },
    sustainable: {
      title: "Small Changes. Cleaner Tomorrow.",
      subtitle: "Practical sustainable habits suited to your family, with transparent impact math.",
      impactCalculator: "Transport & Habit Impact Calculator",
      householdTracker: "Household Impact & Action Tracker",
      communityMode: "Community Clean-Air Awareness Card",
    },
    assistant: {
      title: "UrbanBreathing AI",
      subtitle: "Evidence-grounded guidance tailored to your city, family members, and indoor home setup.",
      placeholder: "Ask about outdoor play, window timing, senior care, commutes, or low-cost protection...",
      send: "Ask AI",
      suggestedLabel: "Suggested questions for your household:",
    },
    household: {
      title: "My Household & Routine Intelligence",
      subtitle: "Switch personas to compare recommendations or edit your family's members and schedules.",
      personaSwitcher: "Test Household Personalization (4 Distinct Personas)",
      membersTitle: "Household Members & Schedules",
      addMember: "Add Family Member",
      indoorTitle: "Home Environment & Purifier Setup",
    },
    settings: {
      title: "Settings, Language & Accessibility",
      subtitle: "Customize language, reading comfort, and inspect server provider configuration.",
      languageLabel: "Interface & AI Language",
      accessibilityLabel: "Accessibility Comfort",
      largeText: "Large Text Mode (Recommended for older adults)",
      highContrast: "High Contrast Borders & Text",
      demoModeTitle: "Demonstration Mode (Winter Smog Simulation)",
      demoModeDesc: "Off by default. Enable only if you want to preview how the planner behaves during severe Delhi smog when station API keys are not configured.",
      resetProfile: "Restart Onboarding Wizard",
      providerStatus: "Server Provider & AI Configuration Status",
    },
  },
  hi: {
    appName: "UrbanBreathing",
    tagline: "अपनी हवा को समझें। परिवार की रक्षा करें। रोज़मर्रा की आदतें बदलें।",
    nav: {
      home: "होम",
      dailyPlan: "मेरी दैनिक योजना",
      airQuality: "वायु गुणवत्ता",
      indoorAir: "घर के अंदर की हवा",
      sustainable: "टिकाऊ जीवनशैली",
      assistant: "AI सहायक",
      household: "मेरा परिवार",
      settings: "सेटिंग्स",
    },
    common: {
      refresh: "डेटा रीफ्रेश करें",
      loading: "वायु गुणवत्ता और परिवार की योजना लोड हो रही है...",
      save: "बदलाव सहेजें",
      cancel: "रद्द करें",
      edit: "संपादित करें",
      back: "पीछे",
      next: "आगे",
      skip: "छोड़ें",
      complete: "पूरा हुआ",
      completed: "पूर्ण",
      skipped: "छोड़ा गया",
      whySuggested: "AI से कारण पूछें",
      cheaperAlt: "कम लागत विकल्प",
      source: "स्रोत",
      timestamp: "अंतिम अपडेट",
      unavailable: "उपलब्ध नहीं",
      disclaimerTitle: "पर्यावरणीय और शैक्षिक मार्गदर्शन सूचना",
      demoBanner: "डेमो मोड सक्रिय — परीक्षण के लिए स्पष्ट रूप से चिह्नित सर्दियों के स्मॉग का उदाहरण डेटा दिखाया जा रहा है।",
      exitDemo: "लाइव डेटा पर वापस जाएं",
    },
    home: {
      priorityTitle: "आज के सबसे ज़रूरी पारिवारिक कदम",
      cleanWindowTitle: "अगली बेहतर स्वच्छ-हवा अवधि",
      fiveQuestionsTitle: "आपके पांच मुख्य सवालों के जवाब",
      quickJumpPlan: "पूरी दैनिक योजना देखें",
      quickJumpIndoor: "घर की हवा सुधारें",
      quickJumpSustain: "टिकाऊ विकल्प",
      quickJumpAi: "UrbanBreathing AI से पूछें",
      onboardingCtaTitle: "अपने परिवार के लिए UrbanBreathing सेट करें",
      onboardingCtaDesc: "परिवार के सदस्यों और उनकी दिनचर्या की जानकारी दें ताकि सुझाव आपके अनुकूल बनें।",
      startOnboarding: "परिवार प्रोफ़ाइल शुरू करें (2 मिनट)",
    },
    airQuality: {
      title: "लाइव वायु गुणवत्ता जानकारी",
      subtitle: "मॉनिटरिंग स्टेशन के वास्तविक आंकड़े और पूर्वानुमान मॉडल को अलग-अलग दिखाया गया है।",
      stationObsTitle: "मॉनिटरिंग स्टेशन डेटा",
      forecastTitle: "घंटेवार प्रदूषण पूर्वानुमान (मॉडल आधारित)",
      forecastSubtitle: "स्टेशन डेटा से अलग — स्वच्छ-हवा समय चुनने के लिए उपयोगी।",
      pollutantsTitle: "मापे गए प्रदूषक",
      glossaryTitle: "सरल भाषा शब्दकोश",
      diagnosticsTitle: "डेटा प्रदाता और ताज़गी स्थिति",
      noStationTitle: "लाइव स्टेशन रीडिंग अभी उपलब्ध नहीं है",
      noStationDesc: "इस शहर के लिए कोई कॉन्फ़िगर किया गया स्टेशन डेटा नहीं मिला। हम कभी नकली AQI नहीं बनाते; नीचे पूर्वानुमान अलग से दिखाया गया है।",
    },
    planner: {
      title: "व्यक्तिगत दैनिक कार्य और सुरक्षा योजना",
      subtitle: "परिवार के सदस्यों, दिनचर्या, घर की स्थिति, लाइव रीडिंग और पूर्वानुमान पर आधारित।",
      regenerate: "योजना फिर से बनाएं",
      cleanWindows: "मेरी स्वच्छ-हवा अवधि खोजें",
      morning: "सुबह",
      afternoon: "दोपहर",
      evening: "शाम",
      night: "रात",
    },
    indoor: {
      title: "अपने घर को स्वच्छ-हवा स्थान बनाएं",
      subtitle: "कमरे के अनुसार और बजट के अनुकूल व्यावहारिक घरेलू हवा सुरक्षा उपाय।",
      ventilationAdvisor: "घरेलू वेंटिलेशन सलाहकार",
      purifierSizing: "एयर प्यूरीफायर और CADR कैलकुलेटर",
      calculateCadr: "आवश्यक CADR की गणना करें",
      roomGuide: "कमरे के अनुसार सुरक्षा गाइड",
      budgetFilter: "लागत के अनुसार चुनें",
    },
    sustainable: {
      title: "छोटे बदलाव। स्वच्छ कल।",
      subtitle: "आपके परिवार के लिए उपयुक्त टिकाऊ आदतें और पारदर्शी प्रभाव गणना।",
      impactCalculator: "यात्रा और आदत प्रभाव कैलकुलेटर",
      householdTracker: "परिवार का प्रभाव और पूर्ण कार्य",
      communityMode: "सामुदायिक स्वच्छ-हवा जागरूकता कार्ड",
    },
    assistant: {
      title: "UrbanBreathing AI",
      subtitle: "आपके शहर, परिवार के सदस्यों और घर की स्थिति पर आधारित प्रमाणित मार्गदर्शन।",
      placeholder: "बच्चों के बाहर खेलने, खिड़की खोलने, बुजुर्गों की देखभाल या कम लागत उपायों के बारे में पूछें...",
      send: "AI से पूछें",
      suggestedLabel: "आपके परिवार के लिए सुझाए गए प्रश्न:",
    },
    household: {
      title: "मेरा परिवार और दिनचर्या",
      subtitle: "विभिन्न परिवार प्रकारों की तुलना करें या सदस्यों की जानकारी अपडेट करें।",
      personaSwitcher: "व्यक्तिगतकरण परीक्षण (4 अलग परिवार प्रोफ़ाइल)",
      membersTitle: "परिवार के सदस्य और दिनचर्या",
      addMember: "नया सदस्य जोड़ें",
      indoorTitle: "घर का वातावरण और प्यूरीफायर",
    },
    settings: {
      title: "सेटिंग्स, भाषा और सुगमता",
      subtitle: "भाषा चुनें, पढ़ने की सुविधा बढ़ाएं और डेटा प्रदाता स्थिति देखें।",
      languageLabel: "इंटरफ़ेस और AI भाषा",
      accessibilityLabel: "सुगमता विकल्प",
      largeText: "बड़ा फ़ॉन्ट मोड (वरिष्ठ नागरिकों के लिए उपयुक्त)",
      highContrast: "उच्च कंट्रास्ट बॉर्डर और टेक्स्ट",
      demoModeTitle: "डेमो मोड (सर्दियों के स्मॉग का उदाहरण)",
      demoModeDesc: "डिफ़ॉल्ट रूप से बंद। केवल तब चालू करें जब स्टेशन API कुंजी के बिना गंभीर प्रदूषण स्थिति देखना हो।",
      resetProfile: "ऑनबोर्डिंग विज़ार्ड फिर से शुरू करें",
      providerStatus: "सर्वर प्रदाता और AI कॉन्फ़िगरेशन स्थिति",
    },
  },
};
