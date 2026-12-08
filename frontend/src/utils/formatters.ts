import { interpolate, uk } from '@/i18n';

const numberFormatter = new Intl.NumberFormat('uk-UA');

export function formatNumberUk(value: number): string {
  return numberFormatter.format(Math.round(value));
}

export function formatPricePerNight(price: number): string {
  return interpolate(uk.rooms.pricePerNight, { price: formatNumberUk(price) });
}

export function formatFromPricePerNight(price: number | null): string {
  if (price === null || !Number.isFinite(price)) {
    return uk.catalog.noPrice;
  }
  return interpolate(uk.catalog.fromPrice, { price: formatNumberUk(price) });
}

export function formatRoomTitle(roomType: string | undefined, roomNumber: string): string {
  const cleanType = roomType?.trim();
  if (!cleanType) {
    return interpolate(uk.rooms.roomTitleWithoutType, { number: roomNumber });
  }
  return interpolate(uk.rooms.roomTitleWithType, {
    type: cleanType,
    number: roomNumber,
  });
}

/**
 * Preserves explicit `\n\n` paragraph breaks; if the description is a single long block,
 * splits it along sentence boundaries (`Intl.Segmenter`) into ~350–500 character paragraphs.
 */
export function splitDescriptionParagraphs(text: string): string[] {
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

  const segmenter = new SegmenterCtor('uk', { granularity: 'sentence' });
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
