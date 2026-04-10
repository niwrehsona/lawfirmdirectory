import type { CollectionEntry } from 'astro:content';

type FirmData = CollectionEntry<'firms'>['data'];

const DAYS_MAP: Record<string, string> = {
  monday:    'Monday',
  tuesday:   'Tuesday',
  wednesday: 'Wednesday',
  thursday:  'Thursday',
  friday:    'Friday',
  saturday:  'Saturday',
  sunday:    'Sunday',
};

/**
 * Parse an hours string like "9:00 AM – 6:00 PM" into opens/closes.
 * Returns null if closed or unparseable.
 */
function parseHours(raw: string | null): { opens: string; closes: string } | null {
  if (!raw || raw.toLowerCase() === 'closed') return null;
  const parts = raw.split('–').map((s) => s.trim());
  if (parts.length !== 2) return null;
  return { opens: parts[0], closes: parts[1] };
}

function buildHoursSpec(hours: FirmData['office_hours']) {
  const specs = [];
  for (const [day, value] of Object.entries(hours)) {
    const parsed = parseHours(value);
    if (!parsed) continue;
    specs.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAYS_MAP[day]}`,
      opens: parsed.opens,
      closes: parsed.closes,
    });
  }
  return specs;
}

/** JSON-LD: LegalService (LocalBusiness subtype) for firm profile pages */
export function localBusinessSchema(firm: FirmData, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LegalService',
    name: firm.name,
    url: url,
    telephone: firm.phone,
    email: firm.email,
    sameAs: [firm.website],
    address: {
      '@type': 'PostalAddress',
      streetAddress:   firm.address.street,
      addressLocality: firm.address.city,
      addressRegion:   firm.address.state,
      postalCode:      firm.address.postal,
      addressCountry:  firm.address.country,
    },
    ...(firm.logo ? { image: firm.logo } : {}),
    ...(firm.description ? { description: firm.description } : {}),
    openingHoursSpecification: buildHoursSpec(firm.office_hours),
    knowsAbout: firm.practice_areas,
  };
}

/** JSON-LD: BreadcrumbList for any page with a breadcrumb trail */
export function breadcrumbSchema(
  crumbs: { name: string; url: string }[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

/** JSON-LD: WebPage for listing pages */
export function webPageSchema(title: string, description: string, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url,
  };
}
