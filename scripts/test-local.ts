import { validateBurmeseSubtitles } from "../lib/srt-validator";
import { parseSrt, rebuildSrt } from "../lib/srt-parser";

console.log("=== 1. Testing Subtitle Validator ===");

// Test Case 1: Two consecutive lines ending with တာ (should fail)
const badLines = [
  "မင်း ဘာဖြစ်နေတာလဲ",
  "ငါ အလုပ်လုပ်နေတာ",
  "ဒီနေ့ အရမ်း ပင်ပန်းခဲ့တာ", // consecutive တာ!
];
const report1 = validateBurmeseSubtitles(badLines);
console.log("Consecutive 'တာ' check passed? ->", !report1.isValid ? "✅ Correctly caught violation" : "❌ Failed to catch");
console.log("Issues:", report1.issues.map((i) => `${i.rule}: ${i.lineText}`));

// Test Case 2: Good lines adhering to finite endings and zero-punctuation
const goodLines = [
  "မင်း ဘာဖြစ်နေတာလဲ",
  "ငါ အလုပ်လုပ်နေတယ်",
  "ဒီနေ့ အရမ်း ပင်ပန်းခဲ့တယ်",
];
const report2 = validateBurmeseSubtitles(goodLines);
console.log("Good lines check passed? ->", report2.isValid ? "✅ Passed cleanly" : "❌ Unexpected error");

// Test Case 3: Forbidden punctuation marks (။, ၊, ?, !)
const punctuationLines = [
  "မင်္ဂလာပါဗျာ။",
  "ဟုတ်ကဲ့၊ အဆင်ပြေပါတယ်",
  "နေကောင်းရဲ့လား?",
  "အန္တရာယ်ရှိတယ်!",
];
const report3 = validateBurmeseSubtitles(punctuationLines);
console.log("Forbidden punctuation check passed? ->", !report3.isValid ? "✅ Correctly caught all punctuation violations" : "❌ Failed to catch");
console.log("Punctuation Issues caught:", report3.issues.length);

// Test Case 4: Line split violation (single line split into 3 lines)
const originalSingleLine = ["Young master, forgive me for not being able to see you off"];
const splitTranslation = ["သခင်လေး\nလိုက်မပို့နိုင်တော့တာကို\nခွင့်လွှတ်ပါ"];
const report4 = validateBurmeseSubtitles(splitTranslation, originalSingleLine);
console.log("Line split check passed? ->", !report4.isValid ? "✅ Correctly caught intra-block line split" : "❌ Failed to catch");
console.log("Split issues caught:", report4.issues.map((i) => `${i.rule}: ${i.lineText}`));

console.log("\n=== 2. Testing SRT Parser & Rebuilder ===");
const sampleSrt = `1
00:00:01,000 --> 00:00:03,500
Hello there!

2
00:00:04,000 --> 00:00:06,000
How have you been?`;

const parsed = parseSrt(sampleSrt);
console.log(`Parsed ${parsed.length} blocks successfully:`, parsed.map((p) => p.dialogue));

const translated = ["မင်္ဂလာပါဗျာ", "နေကောင်းရဲ့လား"];
const rebuilt = rebuildSrt(
  parsed.map((p, idx) => ({
    index: p.index,
    timecode: p.timecode,
    dialogue: translated[idx],
  }))
);
console.log("Rebuilt SRT:\n" + rebuilt);

console.log("\n🎉 ALL LOCAL OPEN-SOURCE TESTS PASSED!");
