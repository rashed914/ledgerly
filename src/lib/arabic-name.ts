/**
 * Writes a person's name in Arabic script. Common Arabic and English names
 * come from a dictionary; anything else is spelled out phonetically.
 */

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

/** Accepted spellings (lowercase, letters only) → Arabic. */
const KNOWN: Record<string, string> = {};

function add(arabic: string, ...spellings: string[]) {
  for (const s of spellings) KNOWN[s] = arabic;
}

// Arabic names, as they are commonly romanized.
add("محمد", "mohammed", "muhammad", "mohamed", "mohammad", "muhammed", "mohamad", "mohd");
add("أحمد", "ahmed", "ahmad");
add("علي", "ali");
add("حسن", "hassan", "hasan");
add("حسين", "hussain", "hussein", "husain", "husein", "hossain");
add("راشد", "rashed", "rashid");
add("خالد", "khalid", "khaled");
add("عبدالله", "abdulla", "abdullah", "abdallah");
add("عبدالرحمن", "abdulrahman", "abdelrahman", "abdurrahman");
add("عبدالعزيز", "abdulaziz", "abdelaziz");
add("عبدالرحيم", "abdulrahim", "abdulraheem");
add("عمر", "omar", "umar");
add("يوسف", "yousif", "yusuf", "yousef", "youssef", "yousuf", "yusef");
add("إبراهيم", "ibrahim", "ebrahim");
add("إسماعيل", "ismail", "esmail");
add("سلمان", "salman");
add("صالح", "saleh", "salih");
add("سلطان", "sultan");
add("فيصل", "faisal", "faysal");
add("فهد", "fahad", "fahd");
add("ناصر", "nasser", "naser", "nasir");
add("ماجد", "majed", "majid");
add("حمد", "hamad");
add("حامد", "hamed", "hamid");
add("جاسم", "jassim", "jasim", "jasem");
add("مبارك", "mubarak");
add("سعيد", "saeed", "said", "saeid");
add("سامي", "sami", "samy");
add("طارق", "tariq", "tarek", "tareq");
add("وليد", "waleed", "walid");
add("زياد", "ziad", "ziyad");
add("عادل", "adel", "adil");
add("عمار", "ammar");
add("أنس", "anas");
add("بلال", "bilal");
add("هادي", "hadi");
add("حمزة", "hamza", "hamzah");
add("عيسى", "isa", "eisa", "essa");
add("جمال", "jamal");
add("كريم", "kareem", "karim");
add("محمود", "mahmoud", "mahmood", "mahmud");
add("منصور", "mansour", "mansoor");
add("مصطفى", "mustafa", "mostafa", "moustafa");
add("نبيل", "nabil", "nabeel");
add("أسامة", "osama", "usama");
add("قاسم", "qasim", "qassim", "qasem");
add("رائد", "raed");
add("سيد", "sayed", "sayyed", "syed");
add("طلال", "talal");
add("تركي", "turki");
add("ياسر", "yaser", "yasser", "yasir");
add("زيد", "zaid", "zayd");
add("زايد", "zayed");
add("عباس", "abbas");
add("جعفر", "jaffar", "jafar", "jaafar");
add("مهدي", "mahdi", "mehdi");
add("محسن", "mohsen", "mohsin");
add("رضا", "redha", "ridha", "reda");
add("حبيب", "habib", "habeeb");
add("نواف", "nawaf");
add("بدر", "bader", "badr");
add("مشعل", "mishal", "meshal");
add("منيرة", "munira", "muneera");
add("فاطمة", "fatima", "fatema", "fatimah");
add("عائشة", "aisha", "aysha", "ayesha");
add("مريم", "maryam", "mariam");
add("زينب", "zainab", "zaynab");
add("نور", "noor", "nour");
add("سارة", "sara", "sarah");
add("ليلى", "layla", "laila", "leila");
add("هدى", "huda", "hoda");
add("أمل", "amal");
add("حصة", "hessa", "hissa");
add("نورة", "noora", "nora", "norah");
add("ريم", "reem");
add("دانة", "dana");
add("لولوة", "lulwa");
add("شيخة", "shaikha", "sheikha");
add("مها", "maha");
add("منى", "mona", "muna");
add("رنا", "rana");
add("هلا", "hala");
add("خديجة", "khadija", "khadeeja");
add("أسماء", "asma", "asmaa");
add("لطيفة", "latifa", "latefa");
add("أمينة", "amina", "ameena");
add("ياسمين", "yasmin", "yasmeen", "jasmine");
add("سلمى", "salma");
add("روان", "rawan");
add("غادة", "ghada");
add("منال", "manal");
add("آدم", "adam");
add("نوح", "noah");
add("خليفة", "khalifa", "khalifah");

// Common English names and surnames.
add("أليكس", "alex");
add("مورغان", "morgan");
add("جون", "john");
add("مايكل", "michael");
add("ديفيد", "david");
add("جيمس", "james");
add("روبرت", "robert");
add("ويليام", "william");
add("إيميلي", "emily");
add("إيما", "emma");
add("أوليفيا", "olivia");
add("صوفيا", "sophia", "sofia");
add("دانيال", "daniel");
add("بيتر", "peter");
add("بول", "paul");
add("مارك", "mark");
add("كريس", "chris");
add("كريستوفر", "christopher");
add("جيسيكا", "jessica");
add("آنا", "anna");
add("ماريا", "maria");
add("ليزا", "lisa");
add("توماس", "thomas");
add("جورج", "george");
add("جاك", "jack");
add("هاري", "harry");
add("سميث", "smith");
add("جونز", "jones");
add("براون", "brown");
add("تايلور", "taylor");
add("ويلسون", "wilson");
add("جونسون", "johnson");
add("ويليامز", "williams");
add("مارتن", "martin");
add("كيفن", "kevin");
add("رايان", "ryan");
add("جوزيف", "joseph");
add("سام", "sam");
add("ماكس", "max");
add("لي", "lee");

// Multi-letter sounds, longest first.
const CLUSTERS: [string, string][] = [
  ["sch", "ش"],
  ["tch", "تش"],
  ["sh", "ش"],
  ["ch", "تش"],
  ["th", "ث"],
  ["kh", "خ"],
  ["gh", "غ"],
  ["ph", "ف"],
  ["dh", "ذ"],
  ["ck", "ك"],
  ["qu", "كو"],
  ["oo", "و"],
  ["ou", "و"],
  ["ee", "ي"],
  ["ea", "ي"],
  ["ie", "ي"],
  ["ai", "اي"],
  ["ay", "اي"],
  ["ei", "اي"],
  ["aa", "ا"],
];

const CONSONANTS: Record<string, string> = {
  b: "ب",
  d: "د",
  f: "ف",
  j: "ج",
  k: "ك",
  l: "ل",
  m: "م",
  n: "ن",
  p: "ب",
  q: "ق",
  r: "ر",
  s: "س",
  t: "ت",
  v: "ف",
  w: "و",
  x: "كس",
  z: "ز",
};

const VOWELS = "aeiouy";
const INITIAL_VOWEL: Record<string, string> = { a: "أ", e: "إ", i: "إ", o: "أو", u: "أو" };
const LONG_VOWEL: Record<string, string> = { a: "ا", e: "ي", i: "ي", o: "و", u: "و", y: "ي" };

/** Spells one Latin word phonetically in Arabic letters. */
function spell(word: string): string {
  let out = "";
  let i = 0;
  while (i < word.length) {
    const rest = word.slice(i);
    const cluster = CLUSTERS.find(([latin]) => rest.startsWith(latin));
    if (cluster) {
      out += i === 0 && VOWELS.includes(rest[0]!) ? `أ${cluster[1]}` : cluster[1];
      i += cluster[0].length;
      continue;
    }
    const ch = word[i]!;
    const next = word[i + 1];
    const prev = word[i - 1];
    if (ch === next && !VOWELS.includes(ch)) {
      i += 1; // doubled consonant is written once
      continue;
    }
    if (i === 0 && INITIAL_VOWEL[ch]) out += INITIAL_VOWEL[ch];
    else if (ch === "y") out += "ي";
    else if (VOWELS.includes(ch)) {
      // A silent final "e" (as in "Mike") is not written.
      const silentE = ch === "e" && i === word.length - 1 && word.length > 2;
      if (!silentE) out += LONG_VOWEL[ch];
    } else if (ch === "h") {
      if (i === word.length - 1 && prev === "a") out = out.replace(/ا$/, "ة");
      else if (!(prev && VOWELS.includes(prev))) out += "ه";
    } else if (ch === "c") out += next && "eiy".includes(next) ? "س" : "ك";
    else if (ch === "g") out += next && "eiy".includes(next) ? "ج" : "غ";
    else out += CONSONANTS[ch] ?? "";
    i += 1;
  }
  return out.replace(/([اوي])\1+/g, "$1");
}

function convertWord(word: string): string {
  const key = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!key) return word;
  return KNOWN[key] ?? spell(key);
}

/**
 * Returns the name in Arabic script. Names already written in Arabic are
 * returned unchanged; "Al-" family prefixes become "ال".
 */
export function toArabicName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || ARABIC_SCRIPT.test(trimmed)) return trimmed;
  const words = trimmed.split(/\s+/);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    if (/^(al|el)$/i.test(word) && i < words.length - 1) {
      out.push(`ال${convertWord(words[++i]!)}`);
      continue;
    }
    const prefix = /^(al|el)[-'’]/i.exec(word);
    out.push(prefix ? `ال${convertWord(word.slice(prefix[0].length))}` : convertWord(word));
  }
  return out.join(" ");
}
