export const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "") // Remove punctuation
    .replace(/\s{2,}/g, " ") // Replace multiple spaces with single space
    .trim();
};

export const splitIntoWords = (text: string): string[] => {
  return text.trim().split(/\s+/);
};

// Calculate Levenshtein distance for fuzzy matching
export const levenshteinDistance = (a: string, b: string): number => {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          Math.min(
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1 // deletion
          )
        );
      }
    }
  }

  return matrix[b.length][a.length];
};

export const isMatch = (word1: string, word2: string): boolean => {
  const w1 = normalizeText(word1);
  const w2 = normalizeText(word2);
  
  if (w1 === w2) return true;
  
  // Fuzzy match for slightly misheard words
  if (w1.length > 3 && w2.length > 3) {
    const distance = levenshteinDistance(w1, w2);
    // Allow 1 or 2 character differences depending on length
    return distance <= (w1.length > 5 ? 2 : 1);
  }
  
  return false;
};