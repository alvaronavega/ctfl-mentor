/* SRS SM-2 Algorithm Implementation */

export interface SRSData {
  repetitions: number;
  interval: number; // in days
  easeFactor: number;
  nextReview: number; // timestamp
}

export const initialSRSData = (): SRSData => ({
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReview: Date.now(),
});

/**
 * SM-2 Algorithm
 * @param quality 0-5 rating of the review
 * @param existingSRS current SRS data for the card
 * @returns updated SRS data
 */
export const updateSRS = (quality: number, existingSRS: SRSData): SRSData => {
  let { repetitions, interval, easeFactor } = existingSRS;

  if (quality >= 3) {
    // Correct response
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions++;
  } else {
    // Incorrect response
    repetitions = 0;
    interval = 1;
  }

  // Update Ease Factor: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  const nextReview = Date.now() + interval * 24 * 60 * 60 * 1000;

  return {
    repetitions,
    interval,
    easeFactor,
    nextReview,
  };
};
