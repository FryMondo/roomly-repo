import { getCurrentLocale, getDictionary, interpolate, type Locale } from '@/i18n';

const formattersByLocale: Record<Locale, Intl.NumberFormat> = {
  uk: new Intl.NumberFormat('uk-UA'),
  en: new Intl.NumberFormat('en-US'),
};

const pluralRulesByLocale: Record<Locale, Intl.PluralRules> = {
  uk: new Intl.PluralRules('uk-UA'),
  en: new Intl.PluralRules('en-US'),
};

export function formatNumber(value: number, locale: Locale = getCurrentLocale()): string {
  return formattersByLocale[locale].format(Math.round(value));
}

export function formatNumberUk(value: number, locale: Locale = getCurrentLocale()): string {
  return formatNumber(value, locale);
}

export function formatPricePerNight(price: number, locale: Locale = getCurrentLocale()): string {
  const dict = getDictionary(locale);
  return interpolate(dict.rooms.pricePerNight, { price: formatNumber(price, locale) });
}

export function formatFromPricePerNight(
  price: number | null,
  locale: Locale = getCurrentLocale(),
): string {
  const dict = getDictionary(locale);
  if (price === null || !Number.isFinite(price)) {
    return dict.catalog.noPrice;
  }
  return interpolate(dict.catalog.fromPrice, { price: formatNumber(price, locale) });
}

export function formatRoomTitle(
  roomType: string | undefined,
  roomNumber: string,
  locale: Locale = getCurrentLocale(),
): string {
  const dict = getDictionary(locale);
  const cleanType = roomType?.trim();
  if (!cleanType) {
    return interpolate(dict.rooms.roomTitleWithoutType, { number: roomNumber });
  }
  return interpolate(dict.rooms.roomTitleWithType, {
    type: cleanType,
    number: roomNumber,
  });
}

export function formatGuestOptionLabel(
  count: number,
  locale: Locale = getCurrentLocale(),
): string {
  const dict = getDictionary(locale);
  const category = pluralRulesByLocale[locale].select(count);
  const template =
    category === 'one'
      ? dict.booking.form.guestOne
      : category === 'few'
        ? dict.booking.form.guestFew
        : dict.booking.form.guestMany;
  return interpolate(template, { count });
}

export function formatReviewsCount(
  count: number,
  locale: Locale = getCurrentLocale(),
): string {
  const dict = getDictionary(locale);
  const category = pluralRulesByLocale[locale].select(count);
  const template =
    category === 'one'
      ? dict.hotel.rating.countOne
      : category === 'few'
        ? dict.hotel.rating.countFew
        : dict.hotel.rating.countMany;
  return interpolate(template, { count: formatNumber(count, locale) });
}

/**
 * Preserves explicit `\n\n` paragraph breaks; if the description is a single long block,
 * splits it along sentence boundaries (`Intl.Segmenter`) into ~350–500 character paragraphs.
 */
export function splitDescriptionParagraphs(
  text: string,
  locale: Locale = getCurrentLocale(),
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const explicitParagraphs = trimmed
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (explicitParagraphs.length > 1 || trimmed.length <= 500) {
    return explicitParagraphs;
  }

  const singleBlock = explicitParagraphs[0] ?? trimmed;
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: 'sentence' },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (!SegmenterCtor) {
    return [singleBlock];
  }

  const segmenter = new SegmenterCtor(locale, { granularity: 'sentence' });
  const sentences = Array.from(segmenter.segment(singleBlock), (part) => part.segment.trim()).filter(
    Boolean,
  );

  if (sentences.length <= 1) {
    return [singleBlock];
  }

  const paragraphs: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    const candidate = buffer ? `${buffer} ${sentence}` : sentence;
    if (buffer && candidate.length > 480 && buffer.length >= 260) {
      paragraphs.push(buffer);
      buffer = sentence;
    } else {
      buffer = candidate;
    }
  }

  if (buffer) {
    paragraphs.push(buffer);
  }

  return paragraphs;
}
