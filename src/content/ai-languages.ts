/**
 * The languages of what you write with GrowX (since version 2.6.4). The languages GrowX itself is shown in are LANGUAGES
 * in src/config/site-facts.ts, and the counts the copy says are there too (tests/ai-languages.test.ts compares them).
 */

/**
 * The languages you can pick for posts and replies (the extension's shared/langdata.js, in the order of its own list):
 * BCP 47 code, native name, English name.
 */
export const AI_LANGUAGES: { code: string; native: string; english: string }[] = [
  { code: "en", native: "English", english: "English" },
  { code: "es", native: "Español", english: "Spanish" },
  { code: "pt", native: "Português", english: "Portuguese" },
  { code: "ja", native: "日本語", english: "Japanese" },
  { code: "ar", native: "العربية", english: "Arabic" },
  { code: "fr", native: "Français", english: "French" },
  { code: "de", native: "Deutsch", english: "German" },
  { code: "id", native: "Bahasa Indonesia", english: "Indonesian" },
  { code: "tr", native: "Türkçe", english: "Turkish" },
  { code: "hi", native: "हिन्दी", english: "Hindi" },
  { code: "hi-Latn", native: "Hinglish", english: "Hinglish" },
  { code: "bn", native: "বাংলা", english: "Bengali" },
  { code: "bn-Latn", native: "Banglish", english: "Banglish" },
  { code: "ur", native: "اردو", english: "Urdu" },
  { code: "ko", native: "한국어", english: "Korean" },
  { code: "th", native: "ไทย", english: "Thai" },
  { code: "vi", native: "Tiếng Việt", english: "Vietnamese" },
  { code: "fil", native: "Filipino", english: "Filipino" },
  { code: "it", native: "Italiano", english: "Italian" },
  { code: "nl", native: "Nederlands", english: "Dutch" },
  { code: "pl", native: "Polski", english: "Polish" },
  { code: "ru", native: "Русский", english: "Russian" },
  { code: "uk", native: "Українська", english: "Ukrainian" },
  { code: "fa", native: "فارسی", english: "Persian" },
  { code: "he", native: "עברית", english: "Hebrew" },
  { code: "zh", native: "简体中文", english: "Chinese (Simplified)" },
  { code: "zh-Hant", native: "繁體中文", english: "Chinese (Traditional)" },
  { code: "ms", native: "Bahasa Melayu", english: "Malay" },
  { code: "ro", native: "Română", english: "Romanian" },
  { code: "el", native: "Ελληνικά", english: "Greek" },
  { code: "cs", native: "Čeština", english: "Czech" },
  { code: "hu", native: "Magyar", english: "Hungarian" },
  { code: "sv", native: "Svenska", english: "Swedish" },
  { code: "da", native: "Dansk", english: "Danish" },
  { code: "nb", native: "Norsk", english: "Norwegian" },
  { code: "fi", native: "Suomi", english: "Finnish" },
  { code: "ta", native: "தமிழ்", english: "Tamil" },
  { code: "te", native: "తెలుగు", english: "Telugu" },
  { code: "mr", native: "मराठी", english: "Marathi" },
  { code: "gu", native: "ગુજરાતી", english: "Gujarati" },
  { code: "kn", native: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ml", native: "മലയാളം", english: "Malayalam" },
  { code: "pa", native: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "ne", native: "नेपाली", english: "Nepali" },
  { code: "si", native: "සිංහල", english: "Sinhala" },
  { code: "sw", native: "Kiswahili", english: "Swahili" },
  { code: "hr", native: "Hrvatski", english: "Croatian" },
  { code: "sr", native: "Српски", english: "Serbian" },
  { code: "bg", native: "Български", english: "Bulgarian" },
  { code: "sk", native: "Slovenčina", english: "Slovak" },
  { code: "ca", native: "Català", english: "Catalan" },
  { code: "az", native: "Azərbaycanca", english: "Azerbaijani" },
  { code: "kk", native: "Қазақша", english: "Kazakh" },
  { code: "uz", native: "O'zbekcha", english: "Uzbek" },
];

/**
 * What the AI model built into Chrome writes itself. For another language it works in English, and Chrome's own translator
 * turns the text into English and the answer back, on the computer, where Chrome offers that language.
 */
export const ON_DEVICE_AI_LANGUAGES = ["English", "Spanish", "Japanese", "German", "French"];

/** The 52 post templates come in these languages (English plus the extension's i18n/templates/*.json), by code. */
export const TEMPLATE_LANGUAGES = ["en", "ar", "bn", "de", "es", "fil", "fr", "hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "ru", "th", "tr", "uk", "vi", "zh-Hant", "zh"];

/** "English, Spanish, ... and Uzbek", for a sentence. */
export const languageNames = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
