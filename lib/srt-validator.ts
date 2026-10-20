/**
 * Validator and linter for Burmese subtitle lines.
 * Checks for hard rules from translate-skill.md:
 * - Anti-"တာ" overuse (never 2 consecutive lines ending in တာ)
 * - 1:1 line ratio preservation
 * - Foreign character detection
 * - Multi-line continuity ellipses check
 */

export interface SubtitleLintIssue {
  lineIndex: number;
  lineText: string;
  rule: string;
  severity: "error" | "warning";
  suggestion: string;
}

export interface SubtitleValidationReport {
  totalLines: number;
  isValid: boolean;
  issues: SubtitleLintIssue[];
  summary: string;
}

// Regex to check if a line ends in "တာ" or "တာ" variants
const TA_ENDING_REGEX = /(?:တာ|နေတာ|ခဲ့တာ|လိုက်တာ|လိုက်ရတာ|ရတာ|ဖြစ်တာ)[။!?,. ]*$/;

// Regex to detect foreign non-Burmese characters (excluding basic punctuation and numbers)
const FOREIGN_CHAR_REGEX = /[\u4E00-\u9FFF\u3400-\u4DBF\uAC00-\uD7AF\u0E00-\u0E7F]/;

// Regex to detect forbidden subtitle punctuation marks: ၊, ။, ?, !
const FORBIDDEN_PUNCTUATION_REGEX = /[။၊?!]/;

export function validateBurmeseSubtitles(lines: string[], originalLines?: string[]): SubtitleValidationReport {
  const issues: SubtitleLintIssue[] = [];

  // 1. Line count check if original provided
  if (originalLines && originalLines.length > 0) {
    if (lines.length !== originalLines.length) {
      issues.push({
        lineIndex: 0,
        lineText: `Original: ${originalLines.length} lines, Translated: ${lines.length} lines`,
        rule: "STRICT_1_TO_1_LINE_RATIO",
        severity: "error",
        suggestion: `The translated output must match the exact number of original subtitle lines (${originalLines.length}). Never merge or split lines.`,
      });
    }
  }

  let consecutiveTaCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) continue;

    // 2. Check for consecutive "တာ" endings (HARD RULE)
    if (TA_ENDING_REGEX.test(trimmed)) {
      consecutiveTaCount++;
      if (consecutiveTaCount >= 2) {
        issues.push({
          lineIndex: i + 1,
          lineText: trimmed,
          rule: "AVOID_CONSECUTIVE_TA_ENDINGS",
          severity: "error",
          suggestion: `Never end two consecutive lines with "တာ". Rewrite this line with natural finite endings like "တယ် / နေတယ် / ခဲ့တယ် / လိုက်ရတယ် / မယ် / ပါ / ဘူး".`,
        });
      }
    } else {
      consecutiveTaCount = 0;
    }

    // 3. Foreign characters check (Korean, Chinese, Thai)
    if (FOREIGN_CHAR_REGEX.test(trimmed)) {
      issues.push({
        lineIndex: i + 1,
        lineText: trimmed,
        rule: "100_PERCENT_BURMESE_OUTPUT",
        severity: "error",
        suggestion: `Foreign characters detected in subtitle output. Please translate or remove foreign text.`,
      });
    }

    // 4. Forbidden punctuation marks check (။, ၊, ?, !)
    if (FORBIDDEN_PUNCTUATION_REGEX.test(trimmed)) {
      issues.push({
        lineIndex: i + 1,
        lineText: trimmed,
        rule: "NO_PUNCTUATION_MARKS",
        severity: "error",
        suggestion: `Do not use "။", "၊", "?", or "!" in Burmese subtitles. Subtitles must be clean and unpunctuated. Use spaces instead.`,
      });
    }

    // 5. Intra-block line split check (single line preservation)
    if (originalLines && originalLines[i]) {
      const origLineCount = originalLines[i].split("\n").filter((l) => l.trim().length > 0).length;
      const transLineCount = rawLine.split("\n").filter((l) => l.trim().length > 0).length;
      if (transLineCount > origLineCount) {
        issues.push({
          lineIndex: i + 1,
          lineText: trimmed.replace(/\n/g, " ↵ "),
          rule: "NO_INTRA_BLOCK_LINE_SPLIT",
          severity: "error",
          suggestion: `Original has ${origLineCount} line(s) but translation was split into ${transLineCount} lines. Do not split a single line into multiple lines with Enter/newline.`,
        });
      }
    }

    // 6. Multi-line sentence flow check
    if (trimmed.endsWith("...") || trimmed.endsWith("…")) {
      // Line is open with ellipses - good!
      // But verify it doesn't also have finite closing particles right before ellipses
      if (/(?:တယ်|ပါ|မယ်|ဘူး)[.…]*$/.test(trimmed)) {
        issues.push({
          lineIndex: i + 1,
          lineText: trimmed,
          rule: "OPEN_CLAUSE_MULTI_LINE",
          severity: "warning",
          suggestion: `When split with "...", leave the clause grammatically open without closing endings (တယ်/ပါ/မယ်/ဘူး) until the final line.`,
        });
      }
    }
  }

  const errors = issues.filter((iss) => iss.severity === "error");
  const warnings = issues.filter((iss) => iss.severity === "warning");

  let summary = "";
  if (errors.length === 0 && warnings.length === 0) {
    summary = `✅ Perfect! All ${lines.length} lines pass all Burmese subtitle quality rules.`;
  } else {
    summary = `Found ${errors.length} error(s) and ${warnings.length} warning(s) across ${lines.length} subtitle lines.`;
  }

  return {
    totalLines: lines.length,
    isValid: errors.length === 0,
    issues,
    summary,
  };
}
