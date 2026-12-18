/**
 * Default categories are created in English for every account. They are shown
 * in the reader's language; names people type themselves are shown as typed.
 */
const ARABIC: Record<string, string> = {
  Housing: "السكن",
  Groceries: "البقالة",
  "Food & Dining": "المطاعم والطعام",
  Transportation: "المواصلات",
  Utilities: "الفواتير والخدمات",
  Entertainment: "الترفيه",
  Shopping: "التسوق",
  Health: "الصحة",
  Subscriptions: "الاشتراكات",
  Travel: "السفر",
  Education: "التعليم",
  Other: "أخرى",
  Salary: "الراتب",
  Freelance: "العمل الحر",
  Investments: "الاستثمارات",
  Gifts: "الهدايا",
  "Other Income": "دخل آخر",
  Uncategorized: "غير مصنّف",
  "Unknown category": "فئة غير معروفة",
  "Other categories": "فئات أخرى",
};

export function localizeCategoryName(name: string, locale: string): string {
  return locale === "ar" ? (ARABIC[name] ?? name) : name;
}
