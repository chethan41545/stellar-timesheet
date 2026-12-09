/** Palette for identity badges, tuned to sit beside the brand navy. */
const AVATAR_COLORS = [
  "#1f4d87",
  "#3a79c2",
  "#06b6a4",
  "#7c5cff",
  "#f5a524",
  "#ff5c7a",
  "#16c172",
  "#38bdf8",
] as const;

/** First letters of the first and last word, e.g. "Vikram K M" -> "VM". */
export const initials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

/**
 * Stable colour per name, so the same person keeps the same badge across
 * pages and reloads.
 */
export const avatarColor = (name: string): string => {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 100_000;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};
