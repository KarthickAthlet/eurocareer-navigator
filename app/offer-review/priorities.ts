export const priorities = ['Work flexibility', 'Career growth', 'Relocation support'] as const;

export function scorePriorities(weights: number[], ratings: Array<number | null>) {
  const active = weights.map((weight, index) => ({ weight, rating: ratings[index] }));
  const used = active.filter(({ weight }) => weight > 0);
  const totalWeight = used.reduce((sum, { weight }) => sum + weight, 0);
  if (!totalWeight || used.some(({ rating }) => rating == null || rating < 1 || rating > 5)) return null;
  return used.reduce((sum, { weight, rating }) => sum + weight * (rating ?? 0), 0) / totalWeight;
}
