import type { CollectionEntry } from 'astro:content';
import { slugify } from './slugify';

type Firm = CollectionEntry<'firms'>;

/** Group firms by state slug → { "il": [...], "ca": [...] } */
export function groupByState(firms: Firm[]): Record<string, Firm[]> {
  return firms.reduce((acc, firm) => {
    const key = slugify(firm.data.address.state);
    (acc[key] ??= []).push(firm);
    return acc;
  }, {} as Record<string, Firm[]>);
}

/** Group firms by city slug within a state → { "chicago": [...] } */
export function groupByCity(firms: Firm[]): Record<string, Firm[]> {
  return firms.reduce((acc, firm) => {
    const key = slugify(firm.data.address.city);
    (acc[key] ??= []).push(firm);
    return acc;
  }, {} as Record<string, Firm[]>);
}

/** Group firms by practice area slug → { "personal-injury": [...] } */
export function groupByPracticeArea(firms: Firm[]): Record<string, Firm[]> {
  const acc: Record<string, Firm[]> = {};
  for (const firm of firms) {
    for (const area of firm.data.practice_areas) {
      const key = slugify(area);
      (acc[key] ??= []).push(firm);
    }
  }
  return acc;
}

/**
 * Get all unique state+city+area combos for dynamic route generation.
 * Used in /lawyers/[state]/[city]/[area].astro
 */
export function getAllCombos(firms: Firm[]) {
  const seen = new Set<string>();
  const combos: { state: string; city: string; area: string }[] = [];

  for (const firm of firms) {
    const state = slugify(firm.data.address.state);
    const city  = slugify(firm.data.address.city);
    for (const practice of firm.data.practice_areas) {
      const area = slugify(practice);
      const key  = `${state}/${city}/${area}`;
      if (!seen.has(key)) {
        seen.add(key);
        combos.push({ state, city, area });
      }
    }
  }
  return combos;
}

/**
 * Get all unique state+city combos.
 * Used in /lawyers/[state]/[city].astro
 */
export function getAllStateCities(firms: Firm[]) {
  const seen = new Set<string>();
  const combos: { state: string; city: string }[] = [];

  for (const firm of firms) {
    const state = slugify(firm.data.address.state);
    const city  = slugify(firm.data.address.city);
    const key   = `${state}/${city}`;
    if (!seen.has(key)) {
      seen.add(key);
      combos.push({ state, city });
    }
  }
  return combos;
}
