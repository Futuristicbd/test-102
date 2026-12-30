export type Lang = "bn" | "en";
/** Bangla first, English second: t("সেভ করুন", "Save") */
export type T = (bn: string, en: string) => string;
export const makeT = (lang: Lang): T => (bn, en) => (lang === "en" ? en : bn);
export const num = (n: number, lang: Lang) => n.toLocaleString(lang === "en" ? "en-US" : "bn-BD");
export const date = (d: Date | string, lang: Lang) =>
  new Date(d).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", { day: "numeric", month: "long", year: "numeric" });

const ERRORS: Record<string, [string, string]> = {
  server: ["সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।", "Something broke on our side. Try again in a moment."],
  network: ["ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।", "No internet connection."],
  invalid: ["কিছু তথ্য ঠিক নেই। আবার দেখে নিন।", "Some details aren't right. Check them and try again."],
  login: ["আবার লগইন করুন।", "Log in again."],
  forbidden: ["এই কাজের অনুমতি আপনার নেই।", "You don't have permission to do this."],
  notFound: ["পাওয়া যায়নি। মুছে ফেলা হয়ে থাকতে পারে।", "Not found. It may have been deleted."],
  tooMany: ["অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার করুন।", "Too many attempts. Wait a while, then try again."],
  badLogin: ["ইউজারনেম বা পাসওয়ার্ড মিলছে না।", "That username and password don't match."],
  badPassword: ["বর্তমান পাসওয়ার্ড ঠিক নেই।", "The current password isn't right."],
  weakPassword: ["পাসওয়ার্ড অন্তত ৮ অক্ষরের দিন।", "Use at least 8 characters."],
  title: ["ক্যাম্পেইনের নাম লিখুন (২ থেকে ১০০ অক্ষর)।", "Name your campaign (2 to 100 characters)."],
  noFrames: ["অন্তত একটি ফ্রেম যোগ করুন।", "Add at least one frame."],
  maxFrames: ["ফ্রেমের সর্বোচ্চ সংখ্যা পেরিয়ে গেছে।", "That's more frames than allowed."],
  maxCaptions: ["ক্যাপশনের সর্বোচ্চ সংখ্যা পেরিয়ে গেছে।", "That's more captions than allowed."],
  maxCampaigns: ["আপনার ক্যাম্পেইনের সীমা পূর্ণ। পুরনো একটি মুছে নতুনটি করুন।", "You've reached your campaign limit. Delete an old one first."],
  storage: ["আপনার স্টোরেজ পূর্ণ। পুরনো ফ্রেম মুছে জায়গা খালি করুন।", "Your storage is full. Delete old frames to make room."],
  slugFormat: ["লিংকে ৩ থেকে ৬০টি ইংরেজি ছোট হাতের অক্ষর, সংখ্যা বা - দিন।", "Links use 3 to 60 lowercase letters, numbers or hyphens."],
  slugTaken: ["এই লিংকটি আগেই নেওয়া হয়েছে। অন্য একটি দিন।", "That link is taken. Pick another."],
  closed: ["এখন শুধু admin ক্যাম্পেইন বানাতে পারেন।", "Only admins can create campaigns right now."],
  imageType: ["PNG বা WebP ফাইল দিন।", "Use a PNG or WebP file."],
  imageShape: ["ফ্রেমের সাইজ square 1080×1080 (1:1) অথবা portrait 1080×1350 (4:5) হতে হবে।", "Frames must be square 1080×1080 (1:1) or portrait 1080×1350 (4:5)."],
  imageOpaque: ["ফ্রেমে স্বচ্ছ (transparent) জায়গা নেই, তাই ছবি দেখা যাবে না। PNG হিসেবে transparent background সহ export করুন।", "This frame has no transparent area, so no photo would show. Export it as a PNG with a transparent background."],
  imageLarge: ["ফাইলটি অনেক বড়। 4 MB-এর কম দিন।", "The file is too large. Keep it under 4 MB."],
  username: ["ইউজারনেমে ৩ থেকে ৩০টি ছোট হাতের ইংরেজি অক্ষর, সংখ্যা, . _ বা - দিন।", "Usernames use 3 to 30 lowercase letters, numbers, dots, _ or -."],
  usernameTaken: ["এই ইউজারনেম আগেই আছে।", "That username already exists."],
};
export const errorText = (code: string, t: T) => t(...(ERRORS[code] ?? ERRORS.server));
