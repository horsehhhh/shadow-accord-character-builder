export const isBreedAvailableForTribe = (subfactionId, breedId) => {
  if (subfactionId === 'red_talon' && breedId === 'homid') return false;
  if (['ananasi', 'corax', 'gurahl'].includes(subfactionId) && breedId === 'natus') return false;
  return true;
};

export const canAddGiftLevel = (powers, level) => {
  if (![1, 2, 3].includes(level)) return false;
  const counts = [1, 2, 3].map(giftLevel =>
    Object.values(powers).filter(tree => tree?.[giftLevel]).length
  );
  const [first, second, third] = counts;
  if (third <= second && second <= first) {
    counts[level - 1] += 1;
    return counts[2] <= counts[1] && counts[1] <= counts[0];
  }
  if (level === 1) return first < second || first < third;
  if (level === 2) return second < third && second < first;
  return false;
};

export const GAROU_TRIBES = new Set([
  'black_fury', 'black_spiral_dancer', 'bone_gnawer', 'child_of_gaia',
  'fenrir', 'fianna', 'red_talon', 'shadow_lord', 'silent_strider',
  'silver_fang', 'warder_of_man',
]);

export const GAROU_STARTING_RANKS = ['cub', 'cliath', 'fostern', 'adren', 'athro'];

export const SHIFTER_CHANGING_BREEDS = [
  { id: 'garou', name: 'Garou', subfactions: [...GAROU_TRIBES] },
  { id: 'ananasi', name: 'Ananasi', subfactions: ['ananasi'], direct: true },
  { id: 'bastet', name: 'Bastet', subfactions: ['bagheera', 'bubasti', 'ceilican', 'khan', 'simba', 'swara'] },
  { id: 'corax', name: 'Corax', subfactions: ['corax'], direct: true },
  { id: 'grondr', name: 'Grondr', subfactions: ['grondr'], direct: true },
  { id: 'gurahl', name: 'Gurahl', subfactions: ['gurahl'], direct: true },
  { id: 'ratkin', name: 'Ratkin', subfactions: ['ratkin'], direct: true },
  { id: 'fallen_fera', name: 'Fallen Fera', subfactions: ['fallen_fera'], direct: true },
];

export const changingBreedForSubfaction = subfaction =>
  SHIFTER_CHANGING_BREEDS.find(group => group.subfactions.includes(subfaction))?.id || '';

export const FALLEN_FERA_2026 = {
  originalTribes: ['garou', 'ananasi', 'bastet', 'corax', 'gurahl', 'ratkin', 'grondr'],
  fallenNames: {
    ananasi: 'Antara', bastet: 'Histpah', corax: 'Buzzard', ratkin: 'Vermin',
  },
};

export const isFallenFera2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'fallen_fera' && character.shifterRulesVersion === '2026';

export const beginFallenFera2026Creation = character => ({
  ...character,
  faction: 'shifter',
  subfaction: 'fallen_fera',
  shifterRulesVersion: '2026',
  fallenFeraOriginalTribe: '',
  innateTreeIds: [],
  powers: {},
  selfNerfs: (character.selfNerfs || []).filter(nerf => !['natus', 'black_spiral_dancer', 'fallen_fera', 'madness_wyrm_gift'].includes(nerf.source)),
});

export const leaveFallenFera2026Creation = character => {
  if (!isFallenFera2026(character)) return character;
  const { shifterRulesVersion, fallenFeraOriginalTribe, ...remaining } = character;
  return {
    ...remaining,
    subfaction: '',
    breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {},
    selfNerfs: (remaining.selfNerfs || []).filter(nerf => !['fallen_fera', 'madness_wyrm_gift'].includes(nerf.source)),
  };
};

export const isAnanasi2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'ananasi' && character.shifterRulesVersion === '2026';

export const GRONDR_2026 = {
  breeds: ['grondr_homid', 'grondr_scrofa', 'grondr_natus'],
  baneTrees: ['cunning', 'defiling', 'fear', 'strength'],
  fundamentals: ['Bestial Frenzy', 'Bestial Healing', 'Resist Taint', 'Step Sideways', 'War Form', 'Regeneration 2'],
  scorches: ['Fire', 'Silver'],
  innateTree: 'grondr_gift',
};

export const GRONDR_2026_TREES = [
  { tree_id: 'grondr_homid', tree_name: 'Homid (Grondr)', faction: 'shifter', group: 'breed', level1_powers: 'Shatter', level2_powers: 'Meditate', level3_powers: 'Cloak Sight' },
  { tree_id: 'grondr_scrofa', tree_name: 'Scrofa', faction: 'shifter', group: 'breed', level1_powers: 'Ranged 2 <Earth>', level2_powers: 'Umbra Sight', level3_powers: 'Toughness' },
  { tree_id: 'grondr_natus', tree_name: 'Natus (Grondr)', faction: 'shifter', group: 'breed', level1_powers: 'Snarl', level2_powers: 'Might', level3_powers: 'Brutal Strike' },
  { tree_id: 'grondr_gift', tree_name: 'Grondr Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Detect Taint|Poison Immunity', level2_powers: 'Cleanse', level3_powers: 'Mass Body Wrack|Release Spirit' },
];

export const isGrondr2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'grondr' && character.shifterRulesVersion === '2026';

export const isGrondrInnateBane = (character, treeId) =>
  isGrondr2026(character) && GRONDR_2026.baneTrees.includes(treeId) &&
  character.grondrBaneTree === treeId && !!character.innateTreeIds?.includes(treeId);

export const canLearnGrondrTree = (character, tree) => {
  if (!isGrondr2026(character)) return true;
  return !!tree && tree.faction === 'shifter' && !['auspice', 'fera_gift'].includes(tree.group);
};

export const canTakeGrondrMerit = (character, meritId) =>
  !isGrondr2026(character) || meritId !== 'moon_ties';

export const GRONDR_STARTING_RANKS = ['0', '1', '2', '3', '4'];

export const updateGrondrInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    GRONDR_2026.breeds.includes(character.breed) && character.breed,
    GRONDR_2026.innateTree,
    GRONDR_2026.baneTrees.includes(character.grondrBaneTree) && character.grondrBaneTree,
  ].filter(Boolean),
});

export const beginGrondr2026Creation = character => {
  if (isGrondr2026(character)) return character;
  return updateGrondrInnateTrees({
    ...character,
    faction: 'shifter',
    subfaction: 'grondr',
    shifterRulesVersion: '2026',
    breed: '', auspice: '', rank: '', grondrBaneTree: '', grondrRankName: '',
    powers: {},
    fundamentalPowers: [...GRONDR_2026.fundamentals],
    stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
  });
};

export const leaveGrondr2026Creation = character => {
  if (!isGrondr2026(character)) return character;
  const { shifterRulesVersion, grondrBaneTree, grondrRankName, ...remaining } = character;
  return {
    ...remaining,
    breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {},
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
    stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
  };
};

export const getGrondrStartingRankStatus = (character, powerTrees = []) => {
  const required = GRONDR_STARTING_RANKS.indexOf(String(character.rank));
  const giftIds = new Set(powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id));
  const levelThreeGifts = Object.entries(character.powers || {}).filter(
    ([treeId, levels]) => giftIds.has(treeId) && levels?.[3]
  ).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const GURAHL_2026 = {
  breeds: ['gurahl_homid', 'gurahl_ursine'],
  auspices: ['arcas', 'uzmati', 'kojubat', 'kieh', 'rishi'],
  tribes: {
    ice_stalker: { tree: 'gurahl_ice_stalker', name: 'Ice Stalker' },
    river_keeper: { tree: 'gurahl_river_keeper', name: 'River Keeper' },
  },
  fundamentals: ['Bestial Frenzy', 'Ursine Stamina', 'War Form', 'Regeneration 2'],
  scorches: ['Fire', 'Silver'],
  ranks: {
    '0': 'Cub', '1': 'Kovi', '2': 'Verden', '3': 'Sorna', '4': 'Talchwi',
  },
  auspiceRequirements: {
    arcas: [], uzmati: ['arcas'], kojubat: ['arcas', 'uzmati'],
    kieh: ['arcas', 'uzmati', 'kojubat'], rishi: ['arcas', 'uzmati', 'kojubat', 'kieh'],
  },
};

export const GURAHL_2026_TREES = [
  { tree_id: 'gurahl_homid', tree_name: 'Homid (Gurahl)', faction: 'shifter', group: 'breed', level1_powers: 'Endure|Withstand', level2_powers: 'Fabricate Armor', level3_powers: 'Majesty' },
  { tree_id: 'gurahl_ursine', tree_name: 'Ursine', faction: 'shifter', group: 'breed', level1_powers: 'Healing Touch', level2_powers: 'Resilience', level3_powers: 'Terror' },
  { tree_id: 'arcas', tree_name: 'Arcas', faction: 'shifter', group: 'auspice', level1_powers: 'Confusion', level2_powers: 'Cloak', level3_powers: 'Toughness' },
  { tree_id: 'uzmati', tree_name: 'Uzmati', faction: 'shifter', group: 'auspice', level1_powers: 'Razor Claws', level2_powers: 'Might', level3_powers: "Hero's Stand" },
  { tree_id: 'kojubat', tree_name: 'Kojubat', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Gnosis|Sense Item', level2_powers: 'Telepathy', level3_powers: 'Sense Desire|Visions' },
  { tree_id: 'kieh', tree_name: 'Kieh', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Health|Sense Maximum Health|Sense Spirit', level2_powers: 'Umbra Sight', level3_powers: 'Exorcism' },
  { tree_id: 'rishi', tree_name: 'Rishi', faction: 'shifter', group: 'auspice', level1_powers: 'Detect Taint|Sense Emotion', level2_powers: 'Disquiet', level3_powers: 'Revive' },
  { tree_id: 'gurahl_ice_stalker', tree_name: 'Ice Stalker Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Root', level2_powers: 'Ranged 2 <Ice>', level3_powers: 'Paralyze' },
  { tree_id: 'gurahl_river_keeper', tree_name: 'River Keeper Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Fast Healing', level2_powers: 'Serenity', level3_powers: 'Cloak Gathering' },
];

export const isGurahl2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'gurahl' && character.shifterRulesVersion === '2026';

export const GURAHL_STARTING_RANKS = ['0', '1', '2', '3', '4'];

export const updateGurahlInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    GURAHL_2026.breeds.includes(character.breed) && character.breed,
    GURAHL_2026.auspices.includes(character.auspice) && character.auspice,
    GURAHL_2026.tribes[character.gurahlTribe]?.tree,
  ].filter(Boolean),
});

export const beginGurahl2026Creation = character => updateGurahlInnateTrees({
  ...character,
  faction: 'shifter',
  subfaction: 'gurahl',
  shifterRulesVersion: '2026',
  breed: '', auspice: '', gurahlTribe: '', rank: '',
  powers: {},
  fundamentalPowers: [...GURAHL_2026.fundamentals],
  stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
});

export const leaveGurahl2026Creation = character => {
  if (!isGurahl2026(character)) return character;
  const { shifterRulesVersion, gurahlTribe, ...remaining } = character;
  return {
    ...remaining,
    breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {},
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
  };
};

export const getGurahlStartingRankStatus = character => {
  const required = GURAHL_STARTING_RANKS.indexOf(String(character.rank));
  const levelThreeGifts = GURAHL_2026_TREES.filter(tree => character.powers?.[tree.tree_id]?.[3]).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const getGurahlAuspiceStatus = character => {
  const required = GURAHL_2026.auspiceRequirements[character.auspice] || [];
  const missing = required.filter(treeId => !character.powers?.[treeId]?.[3]);
  return { required, missing, valid: missing.length === 0 };
};

export const canLearnGurahlTree = (character, tree) => {
  if (!isGurahl2026(character)) return true;
  if (!GURAHL_2026_TREES.some(candidate => candidate.tree_id === tree.tree_id)) return true;
  if (tree.group === 'auspice') {
    const required = GURAHL_2026.auspiceRequirements[character.auspice] || [];
    return required.includes(tree.tree_id) || tree.tree_id === character.auspice;
  }
  return true;
};

export const RATKIN_2026 = {
  breeds: ['ratkin_homid', 'ratkin_rodens', 'ratkin_natus'],
  aspects: ['knife_skulker', 'shadow_seer', 'tunnel_runner', 'warrior_ratkin'],
  fundamentals: ['Bestial Frenzy', 'Bestial Healing', 'Poison Blood', 'Poison Immunity', 'Step Sideways', 'Visions', 'War Form', 'Regeneration 2'],
  scorches: ['Fire', 'Silver'],
  ranks: { '0': 'Pup', '1': 'Rakka', '2': 'Voto', '3': 'Tava', '4': 'Teppen' },
};

export const RATKIN_2026_TREES = [
  { tree_id: 'ratkin_homid', tree_name: 'Homid (Ratkin)', faction: 'shifter', group: 'breed', level1_powers: 'Forgetful Mind', level2_powers: 'Body Wrack', level3_powers: 'Frenzy Control' },
  { tree_id: 'ratkin_rodens', tree_name: 'Rodens', faction: 'shifter', group: 'breed', level1_powers: 'Snarl', level2_powers: 'Cloak Gathering', level3_powers: 'Decay' },
  { tree_id: 'ratkin_natus', tree_name: 'Natus (Ratkin)', faction: 'shifter', group: 'breed', level1_powers: '<Tainted> Healing Touch', level2_powers: '<Tainted> Mass Body Wrack', level3_powers: 'Silver Claws' },
  { tree_id: 'knife_skulker', tree_name: 'Knife-Skulker', faction: 'shifter', group: 'auspice', level1_powers: 'Disarm', level2_powers: 'Wounding Lies', level3_powers: 'Paralyze' },
  { tree_id: 'shadow_seer', tree_name: 'Shadow Seer', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Spirit|Release Spirit', level2_powers: 'Umbra Sight', level3_powers: 'Exorcism' },
  { tree_id: 'tunnel_runner', tree_name: 'Tunnel Runner', faction: 'shifter', group: 'auspice', level1_powers: 'Cloak', level2_powers: 'Resilience', level3_powers: 'Hasty Escape' },
  { tree_id: 'warrior_ratkin', tree_name: 'Warrior (Ratkin)', faction: 'shifter', group: 'auspice', level1_powers: 'Razor Claws', level2_powers: 'Horrid Reality', level3_powers: 'Agg Claws' },
  { tree_id: 'children_of_rat', tree_name: 'Children of Rat', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Beast Mind', level2_powers: 'Monsters', level3_powers: 'Agg 1' },
];

export const RATKIN_STARTING_RANKS = ['0', '1', '2', '3', '4'];

export const isRatkin2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'ratkin' && character.shifterRulesVersion === '2026';

export const updateRatkinInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    RATKIN_2026.breeds.includes(character.breed) && character.breed,
    ['1', '2', '3', '4'].includes(String(character.rank)) && RATKIN_2026.aspects.includes(character.auspice) && character.auspice,
    ['1', '2', '3', '4'].includes(String(character.rank)) && 'children_of_rat',
  ].filter(Boolean),
});

export const beginRatkin2026Creation = character => updateRatkinInnateTrees({
  ...character,
  faction: 'shifter', subfaction: 'ratkin', shifterRulesVersion: '2026',
  breed: '', auspice: '', rank: '', powers: {},
  fundamentalPowers: [...RATKIN_2026.fundamentals],
  patron: character.patron || 'Rat',
  stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
});

export const leaveRatkin2026Creation = character => {
  if (!isRatkin2026(character)) return character;
  const { shifterRulesVersion, ...remaining } = character;
  return {
    ...remaining,
    breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {}, patron: '',
    selfNerfs: (remaining.selfNerfs || []).filter(nerf => nerf.source !== 'ratkin'),
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
  };
};

export const getRatkinStartingRankStatus = character => {
  const required = RATKIN_STARTING_RANKS.indexOf(String(character.rank));
  const levelThreeGifts = RATKIN_2026_TREES.filter(tree => character.powers?.[tree.tree_id]?.[3]).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const canLearnRatkinTree = (character, tree) =>
  !isRatkin2026(character) || !!RATKIN_2026_TREES.find(candidate => candidate.tree_id === tree.tree_id);

// 2026 marked Shifters may learn all other Shifter gift trees. Gaian Role/Auspice
// trees remain faction-role exclusive and are not cross-breed gifts.
export const canShareShifterTree = (character, tree) => {
  if (!character || character.faction !== 'shifter') return true;
  if (!tree || tree.faction !== 'shifter') return false;
  if (tree.group === 'auspice') return tree.tree_id === character.auspice || tree.tree_id === character.ananasiAspect;
  if (tree.group === 'fera_gift') return tree.tree_id !== 'nagah_gift';
  return true;
};

export const CORAX_2026 = {
  breeds: ['corax_homid', 'corax_corvid'],
  solarPhases: ['rising', 'apex', 'setting', 'eclipse'],
  archetypes: {
    morrigan: { tree: 'morrigans_aspirants', name: "Morrigan's Aspirants" },
    lycius: { tree: 'lycius', name: 'Lycius' },
    hrafnar: { tree: 'hrafnar', name: 'Hrafnar' },
    orev: { tree: 'orev', name: 'Orev' },
  },
  fundamentals: ['Bestial Frenzy', 'Bestial Healing', 'Insight', 'Step Sideways', 'War Form', 'Ranged 2 <Quill>'],
  scorches: ['Fire', 'Gold'],
  ranks: { '0': 'Fledgling', '1': 'Oviculum', '2': 'Neocornix', '3': 'Aels', '4': 'Volcris' },
};

export const CORAX_2026_TREES = [
  { tree_id: 'corax_homid', tree_name: 'Homid (Corax)', faction: 'shifter', group: 'breed', level1_powers: 'Taunt', level2_powers: 'Resilience', level3_powers: '<Tainted> Decay' },
  { tree_id: 'corax_corvid', tree_name: 'Corvid', faction: 'shifter', group: 'breed', level1_powers: 'Fire 2', level2_powers: 'Disembodied', level3_powers: 'Hasty Escape' },
  { tree_id: 'rising', tree_name: 'Rising', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Spirit|Realm Grasp', level2_powers: 'Avoidance', level3_powers: 'Gauntlet Walk' },
  { tree_id: 'apex', tree_name: 'Apex', faction: 'shifter', group: 'auspice', level1_powers: 'Disarm', level2_powers: 'Body Wrack', level3_powers: 'Fire 4' },
  { tree_id: 'setting', tree_name: 'Setting', faction: 'shifter', group: 'auspice', level1_powers: 'Cloak', level2_powers: 'Telepathy', level3_powers: 'Meld <Sky>' },
  { tree_id: 'eclipse', tree_name: 'Eclipse', faction: 'shifter', group: 'auspice', level1_powers: 'Hallucination', level2_powers: 'Visions', level3_powers: 'Mimic <Gnosis>' },
  { tree_id: 'morrigans_aspirants', tree_name: "Morrigan's Aspirants", faction: 'shifter', group: 'tribe_gift', level1_powers: 'Razor Claws', level2_powers: '<Fire> Weapon', level3_powers: 'Mass Taunt' },
  { tree_id: 'lycius', tree_name: 'Lycius', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Healing Touch', level2_powers: 'Sanctuary', level3_powers: 'Cloak Gathering' },
  { tree_id: 'hrafnar', tree_name: 'Hrafnar', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Sense Gnosis|Sense Item', level2_powers: 'Umbra Sight', level3_powers: 'Cloak Sight' },
  { tree_id: 'orev', tree_name: 'Orev', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Forgetful Mind', level2_powers: 'Serenity', level3_powers: 'Craving' },
];

export const CORAX_STARTING_RANKS = ['0', '1', '2', '3', '4'];

export const isCorax2026 = character =>
  character?.faction === 'shifter' && character.subfaction === 'corax' && character.shifterRulesVersion === '2026';

export const updateCoraxInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    CORAX_2026.breeds.includes(character.breed) && character.breed,
    CORAX_2026.solarPhases.includes(character.auspice) && character.auspice,
    CORAX_2026.archetypes[character.coraxArchetype]?.tree,
  ].filter(Boolean),
});

export const beginCorax2026Creation = character => updateCoraxInnateTrees({
  ...character,
  faction: 'shifter', subfaction: 'corax', shifterRulesVersion: '2026',
  breed: '', auspice: '', coraxArchetype: '', rank: '', powers: {},
  fundamentalPowers: [...CORAX_2026.fundamentals],
  patron: character.patron || 'Helios',
  stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
});

export const leaveCorax2026Creation = character => {
  if (!isCorax2026(character)) return character;
  const { shifterRulesVersion, coraxArchetype, ...remaining } = character;
  return {
    ...remaining,
    breed: '', auspice: '', rank: '', coraxArchetype: '', innateTreeIds: [], powers: {}, patron: '',
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
  };
};

export const getCoraxStartingRankStatus = character => {
  const required = CORAX_STARTING_RANKS.indexOf(String(character.rank));
  const levelThreeGifts = CORAX_2026_TREES.filter(tree => character.powers?.[tree.tree_id]?.[3]).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const BASTET_2026 = {
  breeds: ['bastet_homid', 'bastet_feline', 'bastet_natus'],
  roles: ['bastet_daylight', 'bastet_twilight', 'bastet_night'],
  fundamentals: ['Bestial Frenzy', 'Bestial Healing', 'War Form', 'Regeneration 1'],
  roleFundamentals: {
    bastet_daylight: ['Might'],
    bastet_twilight: ['Umbra Strike', 'Release Spirit'],
    bastet_night: ['Disable'],
  },
  tribes: {
    bagheera: { tree: 'bastet_bagheera', rage: 5, fundamentals: ['Escape'], scorches: [{ type: 'Salt', weakness: 2 }], yava: ['Cannot resist Avert.', 'Scorched by Salt; cannot resist Daze during the Ragabash moon.'] },
    bubasti: { tree: 'bastet_bubasti', rage: 4, fundamentals: ['Read Magic'], scorches: [], yava: ['Cannot resist Confusion.', 'Using Read Magic causes unresistable Gluttony for 10 minutes.'] },
    ceilican: { tree: 'bastet_ceilican', rage: 6, fundamentals: ['Passion', 'Hallucination'], scorches: [{ type: 'Sonic', weakness: 1 }, { type: 'Iron', weakness: 2 }], yava: ['Scorched by Sonic.', 'Scorched by Iron.'] },
    khan: { tree: 'bastet_khan', rage: 8, fundamentals: ['Totemic Form'], scorches: [], yava: ['Cannot resist Taunt.', 'Cannot use Totemic Form at night.'] },
    simba: { tree: 'bastet_simba', rage: 8, fundamentals: [], scorches: [], advantage: '+1 Augment while in Frenzy.', yava: ['Cannot attack while affected by Silence.', 'Cannot escape restraints.'] },
    swara: { tree: 'bastet_swara', rage: 5, fundamentals: ['Hasty Escape'], scorches: [], yava: ['Cannot direct Frenzy.', 'Accusations of cowardice affect the character as Taunt.'] },
  },
};

export const BASTET_2026_TREES = [
  { tree_id: 'bastet_homid', tree_name: 'Homid (Bastet)', faction: 'shifter', group: 'breed', level1_powers: 'Claws', level2_powers: 'Entrancement', level3_powers: 'Paralyze' },
  { tree_id: 'bastet_feline', tree_name: 'Feline', faction: 'shifter', group: 'breed', level1_powers: 'Healing Touch', level2_powers: 'Avoidance', level3_powers: 'Mimic <Gnosis>' },
  { tree_id: 'bastet_natus', tree_name: 'Natus (Bastet)', faction: 'shifter', group: 'breed', level1_powers: 'Sense Spirit|Detect Taint', level2_powers: 'Telepathy', level3_powers: 'Brutal Strike' },
  { tree_id: 'bastet_daylight', tree_name: 'Daylight', faction: 'shifter', group: 'auspice', level1_powers: 'Disarm', level2_powers: 'Resilience', level3_powers: 'Frenzy Control' },
  { tree_id: 'bastet_twilight', tree_name: 'Twilight', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Gnosis|Sense Item', level2_powers: 'Umbra Sight', level3_powers: 'Dreamshape|Visions' },
  { tree_id: 'bastet_night', tree_name: 'Night', faction: 'shifter', group: 'auspice', level1_powers: 'Cloak', level2_powers: 'Body Wrack', level3_powers: 'Cloak Sight' },
  { tree_id: 'bastet_bagheera', tree_name: 'Bagheera Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Razor Claws|Detect Taint', level2_powers: '<Fire> Weapon', level3_powers: 'Daze' },
  { tree_id: 'bastet_bubasti', tree_name: 'Bubasti Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Confusion', level2_powers: 'Mask of a Thousand Faces', level3_powers: 'Sanctuary' },
  { tree_id: 'bastet_ceilican', tree_name: 'Ceilican Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Sense Fae|Withstand', level2_powers: '<Fire> Weapon', level3_powers: 'Mass Hallucination' },
  { tree_id: 'bastet_khan', tree_name: 'Khan Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Razor Claws|Sense Item', level2_powers: 'Fabricate Armor', level3_powers: 'Ranged 4 <Sonic>' },
  { tree_id: 'bastet_simba', tree_name: 'Simba Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Snarl', level2_powers: '<Light> Claws', level3_powers: 'Obedience' },
  { tree_id: 'bastet_swara', tree_name: 'Swara Gift', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Razor Claws|Sense Emotion', level2_powers: 'Passion', level3_powers: 'Gauntlet Walk' },
];

export const isBastet2026 = character =>
  character?.faction === 'shifter' && !!BASTET_2026.tribes[character.subfaction] && character.shifterRulesVersion === '2026';

export const getBastetFundamentals = (tribe, role) => [
  ...new Set([
    ...BASTET_2026.fundamentals,
    ...(BASTET_2026.tribes[tribe]?.fundamentals || []),
    ...(BASTET_2026.roleFundamentals[role] || []),
  ]),
];

export const BASTET_STARTING_RANKS = ['kit', 'takhmet', 'akaa', 'tilau', 'ilani'];

export const getBastetStartingRankStatus = (character, powerTrees = []) => {
  const required = BASTET_STARTING_RANKS.indexOf(character.rank);
  const giftIds = new Set(powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id));
  const levelThreeGifts = Object.entries(character.powers || {}).filter(
    ([treeId, levels]) => giftIds.has(treeId) && levels?.[3]
  ).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const getBastetScorches = character => [
  '<Fire>', '<Silver>',
  ...(BASTET_2026.tribes[character.subfaction]?.scorches || [])
    .filter(scorch => scorch.weakness !== 1 || !character.merits?.averted_yava)
    .map(scorch => `<${scorch.type}>`),
];

export const getBastetYava = character =>
  (BASTET_2026.tribes[character.subfaction]?.yava || []).map((description, index) => ({
    description,
    active: index !== 0 || !character.merits?.averted_yava,
  }));

export const canTakeBastetMerit = (character, meritId) => {
  if (meritId === 'averted_yava') return isBastet2026(character);
  return !isBastet2026(character) || meritId !== 'moon_ties';
};

export const canLearnBastetTree = (character, tree) => {
  if (!isBastet2026(character)) return true;
  if (!tree || tree.faction !== 'shifter' || tree.group === 'fera_gift') return false;
  if (tree.group !== 'auspice') return true;
  if (!BASTET_2026.roles.includes(tree.tree_id)) return false;
  return character.freebieWizardComplete === false || character.innateTreeIds?.includes(tree.tree_id) ||
    character.previousBastetPryios?.includes(tree.tree_id) || !!Object.values(character.powers?.[tree.tree_id] || {}).some(Boolean);
};

export const updateBastetUmbralAffinity = (character, hasMerit) => {
  if (!isBastet2026(character)) return character;
  const fundamentals = character.fundamentalPowers || [];
  if (hasMerit && !fundamentals.includes('Step Sideways')) {
    return { ...character, fundamentalPowers: [...fundamentals, 'Step Sideways'], bastetUmbralAffinityGranted: true };
  }
  if (!hasMerit && character.bastetUmbralAffinityGranted) {
    return { ...character, fundamentalPowers: fundamentals.filter(power => power !== 'Step Sideways'), bastetUmbralAffinityGranted: false };
  }
  return character;
};

export const updateBastetInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    BASTET_2026.breeds.includes(character.breed) && character.breed,
    BASTET_2026.roles.includes(character.auspice) && character.auspice,
    BASTET_2026.tribes[character.subfaction]?.tree,
  ].filter(Boolean),
  fundamentalPowers: getBastetFundamentals(character.subfaction, character.auspice),
});

export const changeBastetPryio = (character, role) => {
  if (!isBastet2026(character) || !BASTET_2026.roles.includes(role) || character.auspice === role) return character;
  const oldRole = character.auspice;
  const baseline = getBastetFundamentals(character.subfaction, '');
  const oldRolePowers = BASTET_2026.roleFundamentals[oldRole] || [];
  const fundamentals = (character.fundamentalPowers || []).filter(power =>
    !oldRolePowers.includes(power) || baseline.includes(power)
  );
  const newFundamentals = BASTET_2026.roleFundamentals[role] || [];
  return {
    ...character,
    auspice: role,
    previousBastetPryios: [...new Set([...(character.previousBastetPryios || []), ...(BASTET_2026.roles.includes(oldRole) ? [oldRole] : [])])],
    innateTreeIds: (character.innateTreeIds || []).map(tree => tree === oldRole ? role : tree),
    fundamentalPowers: [...new Set([...fundamentals, ...newFundamentals])],
  };
};

export const beginBastet2026Creation = (character, tribe) => {
  if (!BASTET_2026.tribes[tribe]) return character;
  if (isBastet2026(character) && character.subfaction === tribe) return character;
  const sameBreed = isBastet2026(character);
  return updateBastetInnateTrees({
    ...character,
    faction: 'shifter',
    subfaction: tribe,
    shifterRulesVersion: '2026',
    breed: sameBreed ? character.breed : '',
    auspice: sameBreed ? character.auspice : '',
    previousBastetPryios: sameBreed ? character.previousBastetPryios || [] : [],
    rank: sameBreed ? character.rank : '',
    powers: {},
    stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: BASTET_2026.tribes[tribe].rage },
  });
};

export const leaveBastet2026Creation = character => {
  if (!isBastet2026(character)) return character;
  const { shifterRulesVersion, previousBastetPryios, ...remaining } = character;
  return {
    ...remaining,
    breed: '', auspice: '', rank: '', innateTreeIds: [], powers: {},
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
    stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
  };
};

export const ANANASI_2026 = {
  energyType: 'Blood',
  virtueType: null,
  regeneration: 1,
  scorches: ['Fire'],
  fundamentals: ['Bestial Healing', 'Draining', 'Frenzy Control', 'Paralyzing Bite', 'Test Faction', 'War Form'],
  breeds: ['ananasi_homid', 'ananasi_arachnid'],
  roles: ['ananasi_myrmidon', 'ananasi_viskr', 'ananasi_wyrsta'],
  aspects: ['ananasi_tenere', 'ananasi_hatar', 'ananasi_kumoti'],
  purposes: {
    ananasi_tenere: { ananasi_myrmidon: 'Secean', ananasi_viskr: 'Plicare', ananasi_wyrsta: 'Gaderin' },
    ananasi_hatar: { ananasi_myrmidon: 'Agere', ananasi_viskr: 'Anomia', ananasi_wyrsta: 'Malum' },
    ananasi_kumoti: { ananasi_myrmidon: 'Kar', ananasi_viskr: 'Amari Aliquid', ananasi_wyrsta: 'Chymos' },
  },
};

export const ANANASI_2026_TREES = [
  { tree_id: 'ananasi_homid', tree_name: 'Homid (Ananasi)', faction: 'shifter', group: 'breed', level1_powers: 'Sense Item|Forgetful Mind', level2_powers: 'Fabricate Armor', level3_powers: 'Toughness' },
  { tree_id: 'ananasi_arachnid', tree_name: 'Arachnid', faction: 'shifter', group: 'breed', level1_powers: 'Poison Immunity|Venomous Bite', level2_powers: 'Root', level3_powers: 'Meld <Darkness/Shadow>' },
  { tree_id: 'ananasi_myrmidon', tree_name: 'Myrmidon', faction: 'shifter', group: 'auspice', level1_powers: 'Razor Claws', level2_powers: 'Might|Venom', level3_powers: 'Terror' },
  { tree_id: 'ananasi_viskr', tree_name: 'Viskr', faction: 'shifter', group: 'auspice', level1_powers: 'Sense Gnosis|Sense Spirit', level2_powers: 'Telepathy|Visions', level3_powers: 'Absorb Magic' },
  { tree_id: 'ananasi_wyrsta', tree_name: 'Wyrsta', faction: 'shifter', group: 'auspice', level1_powers: 'Wither', level2_powers: 'Body Wrack', level3_powers: 'Aggravated 1|Aggravated Claws' },
  { tree_id: 'ananasi_tenere', tree_name: 'Tenere', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Cloak', level2_powers: 'Read Magic', level3_powers: 'Mimic <Gnosis>' },
  { tree_id: 'ananasi_hatar', tree_name: 'Hatar', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Poison Blood', level2_powers: 'Umbra Sight', level3_powers: 'Disable' },
  { tree_id: 'ananasi_kumoti', tree_name: 'Kumoti', faction: 'shifter', group: 'tribe_gift', level1_powers: 'Healing Touch', level2_powers: 'Beast Mind', level3_powers: 'Cloak Sight' },
];

export const ANANASI_STARTING_RANKS = ['0', '1', '2', '3', '4'];

export const canLearnAnanasiTree = (character, treeId) =>
  !isAnanasi2026(character) || ANANASI_2026_TREES.some(tree => tree.tree_id === treeId);

export const canTakeAnanasiMerit = (character, meritId) =>
  !isAnanasi2026(character) || !['moon_ties', 'umbral_affinity'].includes(meritId);

export const getAnanasiStartingRankStatus = character => {
  const required = ANANASI_STARTING_RANKS.indexOf(String(character.rank));
  const levelThreeGifts = ANANASI_2026_TREES.filter(tree => character.powers?.[tree.tree_id]?.[3]).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const powerTreesForRules = (powerTrees, ananasi2026, bastet2026 = false, grondr2026 = false, gurahl2026 = false, ratkin2026 = false, corax2026 = false) => {
  if (!ananasi2026 && !bastet2026 && !grondr2026 && !gurahl2026 && !ratkin2026 && !corax2026) return powerTrees;
  const existingIds = new Set(powerTrees.map(tree => tree.tree_id));
  const additions = ananasi2026 ? ANANASI_2026_TREES : bastet2026 ? BASTET_2026_TREES : grondr2026 ? GRONDR_2026_TREES : gurahl2026 ? GURAHL_2026_TREES : ratkin2026 ? RATKIN_2026_TREES : CORAX_2026_TREES;
  return [...powerTrees, ...additions.filter(tree => !existingIds.has(tree.tree_id))];
};

export const beginAnanasi2026Creation = character => {
  if (isAnanasi2026(character)) return character;
  return {
    ...character,
    faction: 'shifter',
    subfaction: 'ananasi',
    shifterRulesVersion: '2026',
    breed: '',
    auspice: '',
    ananasiAspect: '',
    rank: '',
    innateTreeIds: [],
    powers: {},
    ananasiPreviousPatron: character.patron || '',
    patron: character.patron || 'Queen Ananasa',
    fundamentalPowers: [...ANANASI_2026.fundamentals, 'Regeneration 1'],
    stats: { ...character.stats, energyType: ANANASI_2026.energyType, virtueType: null, virtue: null },
  };
};

export const updateAnanasiInnateTrees = character => ({
  ...character,
  innateTreeIds: [
    ANANASI_2026.breeds.includes(character.breed) && character.breed,
    ANANASI_2026.roles.includes(character.auspice) && character.auspice,
    ANANASI_2026.aspects.includes(character.ananasiAspect) && character.ananasiAspect,
  ].filter(Boolean),
});

export const getGarouStartingRankStatus = (character, powerTrees = []) => {
  const required = GAROU_STARTING_RANKS.indexOf(character.rank);
  const giftIds = new Set(powerTrees.filter(tree => tree.faction === 'shifter').map(tree => tree.tree_id));
  const levelThreeGifts = Object.entries(character.powers || {}).filter(
    ([treeId, levels]) => giftIds.has(treeId) && levels?.[3]
  ).length;
  return { required, levelThreeGifts, valid: required >= 0 && levelThreeGifts >= required };
};

export const applyGarouTribeFundamentals = (character, subfactionId) => {
  const fundamentals = character.fundamentalPowers || [];
  if (subfactionId === 'bone_gnawer' && !fundamentals.some(power => power.toLowerCase() === 'poison immunity')) {
    return {
      ...character,
      fundamentalPowers: [...fundamentals, 'Poison Immunity'],
      boneGnawerFundamentalGranted: true,
    };
  }
  if (subfactionId !== 'bone_gnawer' && character.boneGnawerFundamentalGranted) {
    const { boneGnawerFundamentalGranted, ...remaining } = character;
    return { ...remaining, fundamentalPowers: fundamentals.filter(power => power !== 'Poison Immunity') };
  }
  return character;
};

export const leaveAnanasi2026Creation = character => {
  if (!isAnanasi2026(character)) return character;
  const { shifterRulesVersion, ananasiAspect, ananasiPreviousPatron, ...remaining } = character;
  return {
    ...remaining,
    breed: '',
    auspice: '',
    rank: '',
    innateTreeIds: [],
    powers: {},
    patron: ananasiPreviousPatron || '',
    fundamentalPowers: ['Bestial Frenzy', 'Bestial Healing', 'Regeneration 2', 'Step Sideways', 'War Form'],
    stats: { ...character.stats, energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 },
  };
};