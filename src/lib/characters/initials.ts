/** Two letters for the character tile: "Super Saiyan Goku" → "SG", "Nappa" → "NA". */
export function initials(name: string): string {
  const words = name.replace(/[()]/g, "").split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1
      ? words[0][0] + words[words.length - 1][0]
      : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}
