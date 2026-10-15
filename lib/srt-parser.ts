/**
 * SRT (SubRip Subtitle) Parser and Rebuilder.
 * Enables Gemini to cleanly extract dialogue lines without breaking subtitle timestamps,
 * and stitch translated Burmese dialogue back into valid SRT format.
 */

export interface SrtBlock {
  index: number;
  timecode: string;
  startTime: string;
  endTime: string;
  dialogue: string;
}

export function parseSrt(rawContent: string): SrtBlock[] {
  const normalized = rawContent.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawBlocks = normalized.trim().split(/\n\s*\n/);
  const blocks: SrtBlock[] = [];

  for (const block of rawBlocks) {
    const lines = block.trim().split("\n");
    if (lines.length >= 2) {
      const indexNum = parseInt(lines[0].trim(), 10) || blocks.length + 1;
      const timecode = lines[1].trim();

      const timeParts = timecode.split("-->").map((s) => s.trim());
      const startTime = timeParts[0] || "";
      const endTime = timeParts[1] || "";

      const dialogue = lines.slice(2).join("\n").trim();

      blocks.push({
        index: indexNum,
        timecode,
        startTime,
        endTime,
        dialogue,
      });
    }
  }

  return blocks;
}

export function rebuildSrt(blocks: { index: number; timecode: string; dialogue: string }[]): string {
  return blocks
    .map((b) => `${b.index}\n${b.timecode}\n${b.dialogue.trim()}`)
    .join("\n\n");
}
