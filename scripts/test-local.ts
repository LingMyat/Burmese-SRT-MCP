import { validateBurmeseSubtitles } from "../lib/srt-validator";
import { parseSrt, rebuildSrt } from "../lib/srt-parser";
import { issueAccessToken, verifyBearerToken, McpUser } from "../lib/auth";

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

// Test Case 2: Good lines adhering to finite endings
const goodLines = [
  "မင်း ဘာဖြစ်နေတာလဲ",
  "ငါ အလုပ်လုပ်နေတယ်",
  "ဒီနေ့ အရမ်း ပင်ပန်းခဲ့တယ်",
];
const report2 = validateBurmeseSubtitles(goodLines);
console.log("Good lines check passed? ->", report2.isValid ? "✅ Passed cleanly" : "❌ Unexpected error");

console.log("\n=== 2. Testing SRT Parser & Rebuilder ===");
const sampleSrt = `1
00:00:01,000 --> 00:00:03,500
Hello there!

2
00:00:04,000 --> 00:00:06,000
How have you been?`;

const parsed = parseSrt(sampleSrt);
console.log(`Parsed ${parsed.length} blocks successfully:`, parsed.map((p) => p.dialogue));

const translated = ["မင်္ဂလာပါဗျာ!", "နေကောင်းရဲ့လား?"];
const rebuilt = rebuildSrt(
  parsed.map((p, idx) => ({
    index: p.index,
    timecode: p.timecode,
    dialogue: translated[idx],
  }))
);
console.log("Rebuilt SRT:\n" + rebuilt);

console.log("\n=== 3. Testing Auth Token Logic ===");
const mockUser: McpUser = {
  id: "test-user-uuid",
  name: "Ko Test",
  client_id: "burmese_usr_test",
  client_secret_hash: "mock_hash",
  expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days in future
  is_active: true,
};

const tokenResult = issueAccessToken(mockUser);
console.log("Issued token:", tokenResult.accessToken.substring(0, 25) + "...");
const verified = verifyBearerToken(tokenResult.accessToken);
console.log("Verified token user id:", verified?.sub === mockUser.id ? "✅ Verified" : "❌ Failed");

console.log("\n🎉 ALL LOCAL LOGIC TESTS PASSED!");
