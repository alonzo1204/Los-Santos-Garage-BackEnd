
export const normalizeSku = (
  value: string
): string => {
  return value
    .trim()
    .toUpperCase();
};

export const normalizeIdentifier = (
  value: string
): string => {
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');
};
