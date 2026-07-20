// ─── Sentiment Detector ──────────────────────────────────────
// Simple keyword-based sentiment analysis for review text.

const NEGATIVE_KEYWORDS = [
  'cold', 'late', 'wrong', 'bad', 'terrible', 'slow',
  'disappointed', 'awful', 'never again', 'wrong_order',
  'rude', 'dirty', 'stale', 'undercooked', 'raw',
  'overcooked', 'burnt', 'tasteless', 'bland',
  'overpriced', 'missing', 'forgot',
];

const POSITIVE_KEYWORDS = [
  'excellent', 'amazing', 'perfect', 'love', 'best',
  'delicious', 'fast', 'fresh', 'recommend',
  'tasty', 'hot', 'quick', 'friendly', 'great',
  'wonderful', 'fantastic', 'enjoyed', 'satisfying',
];

const FLAGGED_KEYWORDS = [
  'sick', 'food poisoning', 'vomit', 'diarrhea', 'hair',
  'insect', 'cockroach', 'rat', 'dirty', 'mold', 'expired',
];

export interface SentimentResult {
  score: 'positive' | 'neutral' | 'negative' | 'flagged';
  flags: string[];
}

export function detectSentiment(text: string): SentimentResult {
  if (!text || text.trim().length === 0) {
    return { score: 'neutral', flags: [] };
  }

  const lowerText = text.toLowerCase();
  const matchedFlags: string[] = [];

  let positiveCount = 0;
  let negativeCount = 0;
  let hasFlagged = false;

  // Check flagged keywords first (highest priority)
  for (const keyword of FLAGGED_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      hasFlagged = true;
      matchedFlags.push(keyword);
    }
  }

  // Count positive matches
  for (const keyword of POSITIVE_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      positiveCount++;
      matchedFlags.push(keyword);
    }
  }

  // Count negative matches
  for (const keyword of NEGATIVE_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      negativeCount++;
      if (!matchedFlags.includes(keyword)) {
        matchedFlags.push(keyword);
      }
    }
  }

  // Determine score
  let score: SentimentResult['score'];
  if (hasFlagged) {
    score = 'flagged';
  } else if (negativeCount > positiveCount) {
    score = 'negative';
  } else if (positiveCount > negativeCount) {
    score = 'positive';
  } else {
    score = 'neutral';
  }

  return { score, flags: matchedFlags };
}
