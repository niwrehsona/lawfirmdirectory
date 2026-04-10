import { defineCollection, z } from 'astro:content';

// ─── Office Hours Schema ───────────────────────────────────────────
const officeHoursSchema = z.object({
  monday:    z.string().nullable().default(null),
  tuesday:   z.string().nullable().default(null),
  wednesday: z.string().nullable().default(null),
  thursday:  z.string().nullable().default(null),
  friday:    z.string().nullable().default(null),
  saturday:  z.string().nullable().default(null),
  sunday:    z.string().nullable().default(null),
});

// ─── Address Schema ────────────────────────────────────────────────
const addressSchema = z.object({
  street:  z.string(),
  city:    z.string(),
  state:   z.string(),       // e.g. "IL"
  postal:  z.string(),
  country: z.string().default('US'),
});

// ─── Firms Collection ──────────────────────────────────────────────
const firms = defineCollection({
  type: 'content',
  schema: z.object({
    id:          z.string(),
    name:        z.string(),
    logo:        z.string().url().optional().nullable(),
    description: z.string().optional(),

    // Contact
    phone:   z.string(),
    email:   z.string().email(),
    website: z.string().url(),

    // Location
    address:   addressSchema,
    embed:     z.string().optional().nullable(),     // Google Maps iframe src
    direction: z.string().url().optional().nullable(), // Google Maps directions URL

    // Operations
    office_hours:   officeHoursSchema,
    practice_areas: z.array(z.string()).default([]),

    // Flags
    isFeatured: z.boolean().default(false),
    isPremium:  z.boolean().default(false),

    // Timestamps
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  }),
});

// ─── Blog Collection ───────────────────────────────────────────────
const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title:       z.string(),
    description: z.string(),
    pubDate:     z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author:      z.string().default('LawFirmLocator Editorial'),
    tags:        z.array(z.string()).default([]),
    image:       z.string().optional(),
    draft:       z.boolean().default(false),
  }),
});

// ─── Guides Collection ────────────────────────────────────────────
const guides = defineCollection({
  type: 'content',
  schema: z.object({
    title:          z.string(),
    description:    z.string(),
    pubDate:        z.coerce.date(),
    practiceArea:   z.string().optional(),  // links guide to a practice area
    relatedGuides:  z.array(z.string()).default([]),
    draft:          z.boolean().default(false),
  }),
});

export const collections = { firms, blog, guides };
