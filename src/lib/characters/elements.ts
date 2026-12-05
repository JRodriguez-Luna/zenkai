import type { Element, Rarity } from "./data";

/**
 * Background + text classes per element. Written out in full because Tailwind
 * only generates classes it finds as literal strings. DRK uses white text:
 * dark text on it is under 4.5:1 contrast.
 */
export const ELEMENT_CLASSES: Record<Element, string> = {
  RED: "bg-element-red text-bg",
  YEL: "bg-element-yel text-bg",
  PUR: "bg-element-pur text-bg",
  GRN: "bg-element-grn text-bg",
  BLU: "bg-element-blu text-bg",
  LGT: "bg-element-lgt text-bg",
  DRK: "bg-element-drk text-white",
};

export const RARITY_LABELS: Record<Rarity, string> = {
  HERO: "Hero",
  EXTREME: "Extreme",
  SPARKING: "Sparking",
  ULTRA: "Ultra",
};
