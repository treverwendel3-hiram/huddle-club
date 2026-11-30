/**
 * Huddle Club brand palette, sampled from the design prototype.
 * Hex values are approximate (taken from a screenshot) — swap in the
 * exact values from the design file when available.
 */
import '@/global.css';

export const Brand = {
  forest: '#183C2C', // hero card, tab bar, dark cards
  gold: '#E8B44A', // selected pills, primary buttons, Huddle Talk chip
  lavender: '#E6E7FC', // page background, unselected pills
  lavenderCard: '#DCDDF9', // advice cards
  lavenderBorder: '#C9CBF2',
  cream: '#FCF4E4', // inputs, alert cards
  creamBorder: '#EDE2C8',
  sand: '#ECE8CE', // secondary buttons
  mint: '#C8ECD4', // "Start him" chip
  butter: '#ECE48C', // "Check" / "Bye week" chips
  ink: '#1A2A1E', // main text on light backgrounds
  inkSoft: '#3E4A42',
  chipBrown: '#443300', // text on butter chips
  offWhite: '#F5FBF6', // text on forest green
  offWhiteSoft: '#C9D8CE',
} as const;

export const Radius = { pill: 999, card: 20, input: 10 } as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 760;
