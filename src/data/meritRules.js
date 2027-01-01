export const countProgressiveMerits = (ownedMerits = {}, meritDefinitions = []) =>
  Object.entries(ownedMerits).reduce((total, [meritId, quantity]) => {
    const merit = meritDefinitions.find(definition => definition.merit_id === meritId);
    if (!quantity || !merit) return total;
    if (meritId !== 'kinfolk' && merit.special_notes?.includes('Does not increase cost of future merits')) return total;
    return total + (merit.can_purchase_multiple === 'true' ? Number(quantity) : 1);
  }, 0);

export const lastKinfolkAdjustedMeritPurchase = (history = []) => {
  if (!Array.isArray(history)) return -1;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const entry = history[index];
    if (entry?.type === 'merit' && entry.kinfolkAdjusted && !entry.refunded && Number.isFinite(entry.cost) && entry.cost >= 0) return index;
  }
  return -1;
};

export const lastKinfolkPurchase = (history = []) => {
  if (!Array.isArray(history)) return -1;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const entry = history[index];
    if (entry?.type === 'merit' && entry.itemId === 'kinfolk' && entry.kinfolkPurchase && !entry.refunded && Number.isFinite(entry.cost) && entry.cost >= 0) return index;
  }
  return -1;
};

export const applyGiftedKinfolkGrant = (character, subfaction, meritDefinitions) => {
  if (subfaction === 'kinfolk' && !character.merits?.kinfolk) {
    return {
      ...character,
      merits: { ...character.merits, kinfolk: true },
      kinfolkGrantedDuringCreation: true,
      kinfolkGrantedAfterFreeMerit: countProgressiveMerits(character.merits, meritDefinitions) > 0,
    };
  }
  if (subfaction !== 'kinfolk' && character.kinfolkGrantedDuringCreation) {
    const { kinfolk, ...merits } = character.merits;
    const { kinfolkGrantedDuringCreation, kinfolkGrantedAfterFreeMerit, ...remaining } = character;
    return { ...remaining, merits, kinfolkTribe: null };
  }
  return character;
};