/**
 * Category names in both languages. Default categories are created in
 * English; names people type are translated with a dictionary of common
 * category words, and an Arabic name saved on the category always wins.
 */

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

/** English → Arabic. Keys are matched case-insensitively. */
const DICTIONARY: Record<string, string> = {
  // Built-in categories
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

  // Common names people give their own categories
  Pets: "الحيوانات الأليفة",
  "Pet Care": "رعاية الحيوانات الأليفة",
  Gym: "النادي الرياضي",
  Fitness: "اللياقة البدنية",
  Sports: "الرياضة",
  Coffee: "القهوة",
  Cafe: "المقاهي",
  Cafes: "المقاهي",
  Restaurants: "المطاعم",
  Food: "الطعام",
  Dining: "المطاعم",
  "Dining Out": "الأكل خارج المنزل",
  "Eating Out": "الأكل خارج المنزل",
  Takeout: "الطلبات الخارجية",
  Delivery: "التوصيل",
  Snacks: "الوجبات الخفيفة",
  Supermarket: "السوبرماركت",
  Rent: "الإيجار",
  Mortgage: "الرهن العقاري",
  Home: "المنزل",
  Household: "مستلزمات المنزل",
  Furniture: "الأثاث",
  "Home Maintenance": "صيانة المنزل",
  Maintenance: "الصيانة",
  Repairs: "الإصلاحات",
  Cleaning: "التنظيف",
  Laundry: "الغسيل",
  Garden: "الحديقة",
  Electricity: "الكهرباء",
  Water: "الماء",
  "Electricity & Water": "الكهرباء والماء",
  Internet: "الإنترنت",
  Phone: "الهاتف",
  Mobile: "الجوال",
  Bills: "الفواتير",
  Fuel: "الوقود",
  Gas: "الوقود",
  Petrol: "البنزين",
  Car: "السيارة",
  Cars: "السيارات",
  "Car Maintenance": "صيانة السيارة",
  "Car Payment": "قسط السيارة",
  Parking: "المواقف",
  Taxi: "سيارات الأجرة",
  Transport: "المواصلات",
  Flights: "الطيران",
  Hotel: "الفنادق",
  Hotels: "الفنادق",
  Vacation: "الإجازات",
  Holiday: "العطلات",
  Holidays: "العطلات",
  Medical: "العلاج",
  Pharmacy: "الصيدلية",
  Doctor: "الطبيب",
  Dental: "طب الأسنان",
  Healthcare: "الرعاية الصحية",
  Insurance: "التأمين",
  "Car Insurance": "تأمين السيارة",
  "Health Insurance": "التأمين الصحي",
  School: "المدرسة",
  Tuition: "الرسوم الدراسية",
  "School Fees": "الرسوم المدرسية",
  University: "الجامعة",
  Books: "الكتب",
  Courses: "الدورات",
  Kids: "الأطفال",
  Children: "الأطفال",
  Baby: "الطفل",
  Childcare: "رعاية الأطفال",
  Clothing: "الملابس",
  Clothes: "الملابس",
  Shoes: "الأحذية",
  Electronics: "الإلكترونيات",
  Beauty: "التجميل",
  "Personal Care": "العناية الشخصية",
  Haircut: "الحلاقة",
  Salon: "الصالون",
  Movies: "الأفلام",
  Cinema: "السينما",
  Games: "الألعاب",
  Gaming: "الألعاب",
  Music: "الموسيقى",
  Streaming: "البث",
  Hobbies: "الهوايات",
  Gift: "هدية",
  Charity: "الصدقات",
  Donations: "التبرعات",
  Zakat: "الزكاة",
  Family: "العائلة",
  Wedding: "الزفاف",
  Taxes: "الضرائب",
  Tax: "الضريبة",
  Fees: "الرسوم",
  "Bank Fees": "الرسوم المصرفية",
  Loan: "القرض",
  Loans: "القروض",
  Debt: "الديون",
  "Credit Card": "بطاقة الائتمان",
  Savings: "المدخرات",
  Investment: "الاستثمار",
  Stocks: "الأسهم",
  Crypto: "العملات الرقمية",
  Bonus: "المكافأة",
  Business: "الأعمال",
  "Side Hustle": "عمل إضافي",
  "Side Income": "دخل إضافي",
  "Rental Income": "دخل الإيجار",
  Dividends: "توزيعات الأرباح",
  Interest: "الفوائد",
  Refund: "المبالغ المستردة",
  Refunds: "المبالغ المستردة",
  Allowance: "المصروف",
  Pension: "التقاعد",
  Commission: "العمولة",
  Wages: "الأجور",
  Income: "الدخل",
  Expenses: "المصروفات",
  Miscellaneous: "متفرقات",
  Misc: "متفرقات",
  Cash: "نقد",
  Office: "المكتب",
  Work: "العمل",
  Software: "البرمجيات",
  Smoking: "التدخين",
  Personal: "شخصي",
};

function normalize(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+and\s+/g, " & ")
    .replace(/\s+/g, " ")
    .replace(/[\u064B-\u0652\u0640]/g, "") // Arabic diacritics and tatweel
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

const TO_ARABIC = new Map<string, string>();
const TO_ENGLISH = new Map<string, string>();
for (const [english, arabic] of Object.entries(DICTIONARY)) {
  TO_ARABIC.set(normalize(english), arabic);
  // The first English word listed for an Arabic term is its translation back.
  if (!TO_ENGLISH.has(normalize(arabic))) TO_ENGLISH.set(normalize(arabic), english);
}

/** Dictionary translation of a category name, in either direction. */
export function translateCategoryName(name: string, to: "ar" | "en"): string | null {
  const key = normalize(name);
  if (to === "ar") return ARABIC_SCRIPT.test(name) ? null : (TO_ARABIC.get(key) ?? null);
  return ARABIC_SCRIPT.test(name) ? (TO_ENGLISH.get(key) ?? null) : null;
}

/**
 * The name to show for a category in the given language. In Arabic: the saved
 * Arabic name, else a dictionary translation, else the name as typed. In
 * English: names typed in Arabic are translated back when the dictionary
 * knows them.
 */
export function localizeCategoryName(name: string, locale: string, nameAr?: string | null): string {
  if (locale === "ar") return nameAr?.trim() || translateCategoryName(name, "ar") || name;
  return translateCategoryName(name, "en") ?? name;
}

/** Every spelling a category is known by, for matching imported names. */
export function categoryAliases(name: string, nameAr?: string | null): string[] {
  const aliases = [
    name,
    nameAr,
    translateCategoryName(name, "ar"),
    translateCategoryName(name, "en"),
  ];
  return [...new Set(aliases.filter((a): a is string => Boolean(a?.trim())).map(normalize))];
}

export { normalize as normalizeCategoryName };
