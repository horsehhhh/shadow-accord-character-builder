import { canShareShifterTree, FALLEN_FERA_2026, isFallenFera2026, beginFallenFera2026Creation, leaveFallenFera2026Creation, ANANASI_2026, ANANASI_2026_TREES, BASTET_2026, BASTET_2026_TREES, CORAX_2026, CORAX_2026_TREES, CORAX_STARTING_RANKS, GRONDR_2026, GRONDR_2026_TREES, GURAHL_2026, GURAHL_2026_TREES, GURAHL_STARTING_RANKS, RATKIN_2026, RATKIN_2026_TREES, RATKIN_STARTING_RANKS, SHIFTER_CHANGING_BREEDS, applyGarouTribeFundamentals, beginAnanasi2026Creation, beginRatkin2026Creation, beginBastet2026Creation, beginGrondr2026Creation, beginGurahl2026Creation, beginCorax2026Creation, canAddGiftLevel, canLearnAnanasiTree, canLearnBastetTree, canLearnGrondrTree, canTakeAnanasiMerit, canTakeBastetMerit, canTakeGrondrMerit, changeBastetPryio, changingBreedForSubfaction, getAnanasiStartingRankStatus, getBastetFundamentals, getBastetScorches, getBastetStartingRankStatus, getBastetYava, getGarouStartingRankStatus, getGrondrStartingRankStatus, getGurahlStartingRankStatus, isAnanasi2026, isBastet2026, isBreedAvailableForTribe, isGrondr2026, isGrondrInnateBane, isGurahl2026, isCorax2026, leaveAnanasi2026Creation, leaveBastet2026Creation, leaveGrondr2026Creation, powerTreesForRules, updateAnanasiInnateTrees, updateBastetInnateTrees, updateBastetUmbralAffinity, updateGrondrInnateTrees, updateGurahlInnateTrees, updateRatkinInnateTrees, updateCoraxInnateTrees } from './shifterRules';
import { powersData } from './powersData';

describe('Shifter breed restrictions', () => {
  test('groups Shifter subfactions under one changing breed', () => {
    expect(changingBreedForSubfaction('fianna')).toBe('garou');
    expect(changingBreedForSubfaction('khan')).toBe('bastet');
    expect(changingBreedForSubfaction('ananasi')).toBe('ananasi');
    expect(changingBreedForSubfaction('corax')).toBe('corax');
    expect(changingBreedForSubfaction('fallen_fera')).toBe('fallen_fera');
    const subfactions = SHIFTER_CHANGING_BREEDS.flatMap(group => group.subfactions);
    expect(new Set(subfactions).size).toBe(subfactions.length);
  });

  test('covers every Bastet tribe and identifies unfinished changing breeds', () => {
    const bastet = SHIFTER_CHANGING_BREEDS.find(group => group.id === 'bastet');
    expect(bastet.subfactions.slice().sort()).toEqual(Object.keys(BASTET_2026.tribes).sort());
    expect(SHIFTER_CHANGING_BREEDS.find(group => group.id === 'grondr').unavailable).not.toBe(true);
    expect(SHIFTER_CHANGING_BREEDS.find(group => group.id === 'gurahl').unavailable).not.toBe(true);
    expect(SHIFTER_CHANGING_BREEDS.find(group => group.id === 'corax').legacy).not.toBe(true);
    expect(SHIFTER_CHANGING_BREEDS.find(group => group.id === 'ratkin').legacy).not.toBe(true);
  });
  test.each([
    ['red_talon', 'homid', false],
    ['red_talon', 'lupus', true],
    ['red_talon', 'natus', true],
    ['ananasi', 'natus', false],
    ['corax', 'natus', false],
    ['gurahl', 'natus', false],
    ['fianna', 'natus', true],
  ])('%s and %s availability is %s', (tribe, breed, expected) => {
    expect(isBreedAvailableForTribe(tribe, breed)).toBe(expected);
  });
});

describe('Shifter gift pyramid', () => {
  test.each([
    [{}, 1, true],
    [{}, 2, false],
    [{ first: { 1: true } }, 2, true],
    [{ first: { 1: true } }, 3, false],
    [{ first: { 1: true, 2: true } }, 3, true],
    [{ first: { 3: true } }, 1, true],
    [{ first: { 1: true, 3: true } }, 2, true],
    [{ first: { 1: true, 3: true } }, 3, false],
    [{ first: { 1: true, 3: true } }, 1, false],
  ])('checks level %s against the gift pyramid', (powers, level, expected) => {
    expect(canAddGiftLevel(powers, level)).toBe(expected);
  });
});

describe('Garou starting ranks', () => {
  const trees = [
    { tree_id: 'homid', faction: 'shifter' },
    { tree_id: 'ahroun', faction: 'shifter' },
    { tree_id: 'celerity', faction: 'vampire' },
  ];
  const powers = { homid: { 3: true }, celerity: { 3: true } };

  test.each([
    ['cub', true],
    ['cliath', true],
    ['fostern', false],
    ['adren', false],
    ['athro', false],
    ['elder', false],
  ])('%s eligibility counts only Shifter gifts', (rank, valid) => {
    expect(getGarouStartingRankStatus({ rank, powers }, trees)).toEqual({
      required: ['cub', 'cliath', 'fostern', 'adren', 'athro'].indexOf(rank),
      levelThreeGifts: 1,
      valid,
    });
  });

  test('counts individually owned level-three gifts', () => {
    const status = getGarouStartingRankStatus({ rank: 'fostern', powers: { ...powers, ahroun: { 3: true } } }, trees);
    expect(status.valid).toBe(true);
    expect(status.levelThreeGifts).toBe(2);
  });
});

describe('Garou tribe fundamentals', () => {
  test('grants Bone Gnawers Poison Immunity and removes the grant after switching tribes', () => {
    const original = { fundamentalPowers: ['War Form'] };
    const selected = applyGarouTribeFundamentals(original, 'bone_gnawer');
    expect(selected.fundamentalPowers).toEqual(['War Form', 'Poison Immunity']);
    expect(applyGarouTribeFundamentals(selected, 'fianna')).toEqual(original);
    expect(original.fundamentalPowers).toEqual(['War Form']);
  });

  test('preserves Poison Immunity when the character already had it', () => {
    const original = { fundamentalPowers: ['Poison Immunity'] };
    expect(applyGarouTribeFundamentals(original, 'bone_gnawer')).toBe(original);
    expect(applyGarouTribeFundamentals(original, 'fianna')).toBe(original);
  });

  test('does not duplicate Poison Immunity on repeated selection', () => {
    const selected = applyGarouTribeFundamentals({ fundamentalPowers: [] }, 'bone_gnawer');
    expect(applyGarouTribeFundamentals(selected, 'bone_gnawer')).toBe(selected);
  });
});

describe('2026 Ananasi data', () => {
  test('identifies only explicitly marked 2026 Ananasi', () => {
    expect(isAnanasi2026({ faction: 'shifter', subfaction: 'ananasi', shifterRulesVersion: '2026' })).toBe(true);
    expect(isAnanasi2026({ faction: 'shifter', subfaction: 'ananasi' })).toBe(false);
    expect(isAnanasi2026({ faction: 'human', subfaction: 'ananasi', shifterRulesVersion: '2026' })).toBe(false);
    expect(isAnanasi2026(null)).toBe(false);
  });

  test('provides new gift trees only to marked Ananasi', () => {
    const oldTrees = [{ tree_id: 'ananasi_gift' }];
    const legacy = { faction: 'shifter', subfaction: 'ananasi' };
    const updated = { ...legacy, shifterRulesVersion: '2026' };
    expect(powerTreesForRules(oldTrees, isAnanasi2026(legacy))).toBe(oldTrees);
    expect(powerTreesForRules(oldTrees, isAnanasi2026(updated))).toEqual([...oldTrees, ...ANANASI_2026_TREES]);
    expect(powerTreesForRules([...oldTrees, ...ANANASI_2026_TREES], true)).toHaveLength(9);
    expect(oldTrees).toHaveLength(1);
  });

  test('initializes a separate Ananasi draft without mutating its input', () => {
    const original = { faction: 'shifter', subfaction: 'fianna', stats: { energyType: 'Gnosis', virtue: 7 }, powers: { homid: { 1: true } } };
    const draft = beginAnanasi2026Creation(original);
    expect(draft.stats).toEqual({ energyType: 'Blood', virtueType: null, virtue: null });
    expect(draft.fundamentalPowers).toContain('Regeneration 1');
    expect(draft.fundamentalPowers).not.toContain('Step Sideways');
    expect(draft.patron).toBe('Queen Ananasa');
    expect(draft.powers).toEqual({});
    expect(original.powers.homid[1]).toBe(true);
    expect(beginAnanasi2026Creation(draft)).toBe(draft);
  });

  test('restores Shifter stats and the previous patron when leaving an Ananasi draft', () => {
    const draft = beginAnanasi2026Creation({ stats: { energyType: 'Gnosis', virtue: 7 }, patron: 'Wolf' });
    const restored = leaveAnanasi2026Creation(draft);
    expect(restored.stats).toEqual({ energyType: 'Gnosis', virtueType: 'Rage', virtue: 7 });
    expect(restored.patron).toBe('Wolf');
    expect(restored.fundamentalPowers).toContain('Step Sideways');
    expect(restored.shifterRulesVersion).toBeUndefined();
  });

  test('assigns only valid Ananasi breed, role, and aspect trees', () => {
    const draft = { breed: 'ananasi_arachnid', auspice: 'ananasi_viskr', ananasiAspect: 'ananasi_tenere' };
    expect(updateAnanasiInnateTrees(draft).innateTreeIds).toEqual(['ananasi_arachnid', 'ananasi_viskr', 'ananasi_tenere']);
    expect(updateAnanasiInnateTrees({ ...draft, breed: 'natus' }).innateTreeIds).toEqual(['ananasi_viskr', 'ananasi_tenere']);
  });

  test('limits marked Ananasi to Ananasi gifts without restricting legacy characters', () => {
    const updated = { faction: 'shifter', subfaction: 'ananasi', shifterRulesVersion: '2026' };
    expect(canLearnAnanasiTree(updated, 'ananasi_homid')).toBe(true);
    expect(canLearnAnanasiTree(updated, 'ahroun')).toBe(false);
    expect(canLearnAnanasiTree({ faction: 'shifter', subfaction: 'ananasi' }, 'ahroun')).toBe(true);
  });

  test.each(['moon_ties', 'umbral_affinity'])('blocks %s for marked Ananasi only', merit => {
    expect(canTakeAnanasiMerit({ faction: 'shifter', subfaction: 'ananasi', shifterRulesVersion: '2026' }, merit)).toBe(false);
    expect(canTakeAnanasiMerit({ faction: 'shifter', subfaction: 'ananasi' }, merit)).toBe(true);
  });

  test.each([['0', true], ['1', true], ['2', false], ['5', false]])(
    'checks numeric starting rank %s against level-three gifts', (rank, valid) => {
      const character = { rank, powers: { ananasi_viskr: { 3: true }, celerity: { 3: true } } };
      expect(getAnanasiStartingRankStatus(character).valid).toBe(valid);
    }
  );
  test('defines each breed, role and aspect with three gift levels', () => {
    const ids = [...ANANASI_2026.breeds, ...ANANASI_2026.roles, ...ANANASI_2026.aspects];
    expect(new Set(ids).size).toBe(8);
    expect(ANANASI_2026_TREES.map(tree => tree.tree_id)).toEqual(ids);
    ANANASI_2026_TREES.forEach(tree => {
      expect(tree.level1_powers).toBeTruthy();
      expect(tree.level2_powers).toBeTruthy();
      expect(tree.level3_powers).toBeTruthy();
    });
  });

  test('every Ananasi gift resolves to a shared power entry', () => {
    const powerNames = new Set(powersData.map(power => power.name));
    ANANASI_2026_TREES.forEach(tree => {
      [tree.level1_powers, tree.level2_powers, tree.level3_powers].forEach(level => {
        level.split('|').forEach(name => {
          expect(powerNames.has(name.replace(/\s*<[^>]+>$/, '').toUpperCase())).toBe(true);
        });
      });
    });
  });

  test('defines a purpose for all nine role and aspect combinations', () => {
    const purposes = ANANASI_2026.aspects.flatMap(aspect =>
      ANANASI_2026.roles.map(role => ANANASI_2026.purposes[aspect][role])
    );
    expect(new Set(purposes).size).toBe(9);
    expect(purposes).toContain('Amari Aliquid');
  });

  test('uses Blood and has no Virtue', () => {
    expect(ANANASI_2026.energyType).toBe('Blood');
    expect(ANANASI_2026.virtueType).toBeNull();
    expect(ANANASI_2026.regeneration).toBe(1);
  });

  test('Poison Blood is available under its new name and searchable by its legacy name', () => {
    const power = powersData.find(entry => entry.name === 'POISON BLOOD');
    expect(power.sources).toBe('S1');
    expect(power.searchableText).toContain('venom blood');
  });

  test.each([
    ['AGGRAVATED CLAWS', 'S3'],
    ['POISON IMMUNITY', 'S1'],
    ['VENOMOUS BITE', 'S1'],
    ['ABSORB MAGIC', 'S3'],
  ])('%s has the Ananasi Shifter source %s', (name, source) => {
    const power = powersData.find(entry => entry.name === name);
    expect(power.sources.split(' ')).toContain(source);
  });
});

describe('2026 cross-breed sharing', () => {
  test('allows Shifters to learn other Shifter breed and tribe gifts', () => {
    expect(canShareShifterTree({ faction: 'shifter', subfaction: 'corax', shifterRulesVersion: '2026' }, { faction: 'shifter', group: 'tribe_gift', tree_id: 'gurahl_river_keeper' })).toBe(true);
    expect(canShareShifterTree({ faction: 'shifter', subfaction: 'gurahl', shifterRulesVersion: '2026' }, { faction: 'shifter', group: 'breed', tree_id: 'ratkin_homid' })).toBe(true);
  });

  test('blocks Gaian Role and Auspice trees from cross-breed learning', () => {
    const corax = { faction: 'shifter', subfaction: 'corax', auspice: 'apex', shifterRulesVersion: '2026' };
    expect(canShareShifterTree(corax, { faction: 'shifter', group: 'auspice', tree_id: 'ahroun' })).toBe(false);
    expect(canShareShifterTree(corax, { faction: 'shifter', group: 'auspice', tree_id: 'apex' })).toBe(true);
  });

  test('keeps Nagah gift unavailable for learning', () => {
    expect(canShareShifterTree({ faction: 'shifter', subfaction: 'corax' }, { faction: 'shifter', group: 'fera_gift', tree_id: 'nagah_gift' })).toBe(false);
  });
});

describe('2026 Gurahl data', () => {
  test('defines both breeds, five auspices, and two tribes', () => {
    expect(GURAHL_2026.breeds).toEqual(['gurahl_homid', 'gurahl_ursine']);
    expect(GURAHL_2026.auspices).toEqual(['arcas', 'uzmati', 'kojubat', 'kieh', 'rishi']);
    expect(Object.keys(GURAHL_2026.tribes)).toEqual(['ice_stalker', 'river_keeper']);
  });

  test('isolates Gurahl and creates valid innate trees', () => {
    const draft = beginGurahl2026Creation({ faction: 'shifter', subfaction: '', stats: {} });
    expect(isGurahl2026(draft)).toBe(true);
    const selected = updateGurahlInnateTrees({ ...draft, breed: 'gurahl_homid', auspice: 'uzmati', gurahlTribe: 'ice_stalker' });
    expect(selected.innateTreeIds).toEqual(['gurahl_homid', 'uzmati', 'gurahl_ice_stalker']);
    expect(isGurahl2026({ faction: 'shifter', subfaction: 'gurahl' })).toBe(false);
  });

  test('lists every Gurahl rank and earlier Auspice requirements', () => {
    expect(GURAHL_STARTING_RANKS).toEqual(['0', '1', '2', '3', '4']);
    expect(GURAHL_2026.ranks['4']).toBe('Talchwi');
    expect(GURAHL_2026.auspiceRequirements.rishi).toEqual(['arcas', 'uzmati', 'kojubat', 'kieh']);
  });

  test('every Gurahl gift resolves to the power index', () => {
    const powerNames = new Set(powersData.map(power => power.name));
    GURAHL_2026_TREES.forEach(tree => {
      [tree.level1_powers, tree.level2_powers, tree.level3_powers].forEach(level => {
        level.split('|').forEach(name => {
          const canonical = name.toUpperCase().replace(/^HERO’S/, "HERO'S").replace(/\s*<[^>]+>$/, '');
          expect(powerNames.has(canonical) || powerNames.has(name.toUpperCase())).toBe(true);
        });
      });
    });
  });

  test('checks Gurahl rank level-three requirements', () => {
    expect(getGurahlStartingRankStatus({ rank: '2', powers: { arcas: { 3: true } } }).valid).toBe(false);
    expect(getGurahlStartingRankStatus({ rank: '2', powers: { arcas: { 3: true }, uzmati: { 3: true } } }).valid).toBe(true);
  });
});

describe('2026 Ratkin data', () => {
  test('defines three breeds, four aspects, and Children of Rat', () => {
    expect(RATKIN_2026.breeds).toEqual(['ratkin_homid', 'ratkin_rodens', 'ratkin_natus']);
    expect(RATKIN_2026.aspects).toEqual(['knife_skulker', 'shadow_seer', 'tunnel_runner', 'warrior_ratkin']);
    expect(RATKIN_2026_TREES.find(tree => tree.tree_id === 'children_of_rat').level3_powers).toBe('Agg 1');
  });

  test('Pups have only their breed innate tree', () => {
    const character = beginRatkin2026Creation({ faction: 'shifter', subfaction: '', stats: {} });
    const pup = updateRatkinInnateTrees({ ...character, breed: 'ratkin_homid', rank: '0', auspice: '', selfNerfs: [] });
    expect(pup.innateTreeIds).toEqual(['ratkin_homid']);
  });

  test('Rakka and higher have breed, aspect, and Children of Rat innate trees', () => {
    const character = beginRatkin2026Creation({ faction: 'shifter', subfaction: '', stats: {} });
    const rakka = updateRatkinInnateTrees({ ...character, breed: 'ratkin_natus', rank: '1', auspice: 'knife_skulker' });
    expect(rakka.innateTreeIds).toEqual(['ratkin_natus', 'knife_skulker', 'children_of_rat']);
  });

  test('lists Ratkin ranks and fundamentals', () => {
    expect(RATKIN_STARTING_RANKS).toEqual(['0', '1', '2', '3', '4']);
    expect(RATKIN_2026.ranks['4']).toBe('Teppen');
    expect(RATKIN_2026.fundamentals).toContain('Poison Immunity');
  });

  test('every Ratkin gift resolves to the power index', () => {
    const powerNames = new Set(powersData.map(power => power.name));
    RATKIN_2026_TREES.forEach(tree => {
      [tree.level1_powers, tree.level2_powers, tree.level3_powers].forEach(level => {
        level.split('|').forEach(name => {
          const upper = name.toUpperCase().replace(/^<TAINTED> /, '').replace(/\s*<[^>]+>$/, '').replace(/^AGG CLAWS$/, 'AGGRAVATED CLAWS').replace(/^AGG 1$/, 'AGGRAVATED 1');
          expect(powerNames.has(upper) || powerNames.has(name.toUpperCase())).toBe(true);
        });
      });
    });
  });
});

describe('2026 Fallen Fera data', () => {
  test('isolates marked Fallen Fera conversion characters', () => {
    const character = beginFallenFera2026Creation({ faction: 'shifter', subfaction: '', stats: {}, selfNerfs: [] });
    expect(isFallenFera2026(character)).toBe(true);
    expect(isFallenFera2026({ faction: 'shifter', subfaction: 'fallen_fera' })).toBe(false);
  });

  test('records original tribe and special Fallen subfaction names', () => {
    expect(FALLEN_FERA_2026.originalTribes).toContain('ratkin');
    expect(FALLEN_FERA_2026.fallenNames.ananasi).toBe('Antara');
    expect(FALLEN_FERA_2026.fallenNames.bastet).toBe('Histpah');
  });

  test('leaving Fallen Fera clears conversion-only fields and derangements', () => {
    const character = beginFallenFera2026Creation({ faction: 'shifter', subfaction: '', stats: {}, selfNerfs: [{ source: 'fallen_fera' }] });
    character.fallenFeraOriginalTribe = 'corax';
    const left = leaveFallenFera2026Creation(character);
    expect(left.shifterRulesVersion).toBeUndefined();
    expect(left.fallenFeraOriginalTribe).toBeUndefined();
  });
});

describe('2026 Corax data', () => {
  test('defines breeds, solar phases, archetypes, and ranks', () => {
    expect(CORAX_2026.breeds).toEqual(['corax_homid', 'corax_corvid']);
    expect(CORAX_2026.solarPhases).toEqual(['rising', 'apex', 'setting', 'eclipse']);
    expect(Object.keys(CORAX_2026.archetypes)).toEqual(['morrigan', 'lycius', 'hrafnar', 'orev']);
    expect(CORAX_STARTING_RANKS).toEqual(['0', '1', '2', '3', '4']);
  });

  test('creates isolated Corax innates', () => {
    const character = beginCorax2026Creation({ faction: 'shifter', subfaction: '', stats: {} });
    expect(isCorax2026(character)).toBe(true);
    const selected = updateCoraxInnateTrees({ ...character, breed: 'corax_corvid', auspice: 'apex', coraxArchetype: 'lycius' });
    expect(selected.innateTreeIds).toEqual(['corax_corvid', 'apex', 'lycius']);
  });

  test('every Corax gift resolves to the power index', () => {
    const powerNames = new Set(powersData.map(power => power.name));
    CORAX_2026_TREES.forEach(tree => {
      [tree.level1_powers, tree.level2_powers, tree.level3_powers].forEach(level => {
        level.split('|').forEach(name => {
          const upper = name.toUpperCase().replace(/^<TAINTED> /, '').replace(/^<FIRE> /, 'FIRE ').replace(/\s*<[^>]+>$/, '').replace(/^<FIRE>$/, 'FIRE').replace(/^<SKY>$/, 'SKY').replace(/^<GNOSIS>$/, 'GNOSIS');
          expect(powerNames.has(upper) || powerNames.has(name.toUpperCase())).toBe(true);
        });
      });
    });
  });
});

describe('2026 Bastet data', () => {
  test.each([
    ['CLAWS', 'S1'],
    ['<TYPE> CLAWS', 'S2'],
    ['MASS HALLUCINATION', 'S3'],
    ['SENSE FAE', 'S1'],
  ])('%s is available as a Shifter power', (name, source) => {
    const power = powersData.find(entry => entry.name === name);
    expect(power.sources.split(' ')).toContain(source);
    expect(power.description).not.toMatch(/^NPC Only/i);
  });
  test('keeps new Bastet rules separate from legacy characters', () => {
    expect(isBastet2026({ faction: 'shifter', subfaction: 'bagheera', shifterRulesVersion: '2026' })).toBe(true);
    expect(isBastet2026({ faction: 'shifter', subfaction: 'bagheera' })).toBe(false);
    expect(isBastet2026({ faction: 'shifter', subfaction: 'ananasi', shifterRulesVersion: '2026' })).toBe(false);
  });

  test('defines all breed, Pryio, and tribe gift trees', () => {
    const ids = [...BASTET_2026.breeds, ...BASTET_2026.roles, ...Object.values(BASTET_2026.tribes).map(tribe => tribe.tree)];
    expect(new Set(ids).size).toBe(12);
    expect(BASTET_2026_TREES.map(tree => tree.tree_id)).toEqual(ids);
    BASTET_2026_TREES.forEach(tree => {
      expect(tree.level1_powers).toBeTruthy();
      expect(tree.level2_powers).toBeTruthy();
      expect(tree.level3_powers).toBeTruthy();
    });
  });

  test('every Bastet gift resolves to the shared power index', () => {
    const powerNames = new Set(powersData.map(power => power.name));
    const aliases = { '<FIRE> WEAPON': 'FIRE WEAPON', '<LIGHT> CLAWS': '<TYPE> CLAWS' };
    BASTET_2026_TREES.forEach(tree => {
      [tree.level1_powers, tree.level2_powers, tree.level3_powers].forEach(level => {
        level.split('|').forEach(name => {
          const upper = name.toUpperCase();
          const canonical = aliases[upper] || upper.replace(/\s*<[^>]+>$/, '');
          expect(powerNames.has(canonical)).toBe(true);
        });
      });
    });
  });

  test('combines breed-wide, tribe, and Pryio fundamentals', () => {
    expect(getBastetFundamentals('bagheera', 'bastet_twilight')).toEqual([
      'Bestial Frenzy', 'Bestial Healing', 'War Form', 'Regeneration 1', 'Escape', 'Umbra Strike', 'Release Spirit',
    ]);
    expect(getBastetFundamentals('ceilican', 'bastet_night')).toContain('Disable');
    expect(getBastetFundamentals('ceilican', 'bastet_night')).not.toContain('Step Sideways');
  });

  test('records tribe-specific Rage and weaknesses', () => {
    expect(BASTET_2026.tribes.khan.rage).toBe(8);
    expect(BASTET_2026.tribes.bubasti.rage).toBe(4);
    expect(BASTET_2026.tribes.ceilican.scorches).toEqual([{ type: 'Sonic', weakness: 1 }, { type: 'Iron', weakness: 2 }]);
    Object.values(BASTET_2026.tribes).forEach(tribe => expect(tribe.yava).toHaveLength(2));
  });

  test('applies Averted Yava only to the first weakness', () => {
    expect(getBastetScorches({ subfaction: 'ceilican', merits: {} })).toEqual(['<Fire>', '<Silver>', '<Sonic>', '<Iron>']);
    expect(getBastetScorches({ subfaction: 'ceilican', merits: { averted_yava: true } })).toEqual(['<Fire>', '<Silver>', '<Iron>']);
    expect(getBastetScorches({ subfaction: 'bagheera', merits: { averted_yava: true } })).toContain('<Salt>');
    expect(getBastetYava({ subfaction: 'bagheera', merits: { averted_yava: true } }).map(yava => yava.active)).toEqual([false, true]);
  });

  test('restricts Bastet-specific merits without changing legacy builds', () => {
    const bastet = { faction: 'shifter', subfaction: 'bagheera', shifterRulesVersion: '2026' };
    expect(canTakeBastetMerit(bastet, 'averted_yava')).toBe(true);
    expect(canTakeBastetMerit(bastet, 'moon_ties')).toBe(false);
    expect(canTakeBastetMerit({ faction: 'shifter', subfaction: 'bagheera' }, 'averted_yava')).toBe(false);
  });

  test('limits Pryio advancement to current or prior Pryio and excludes legacy Fera trees', () => {
    const bastet = { faction: 'shifter', subfaction: 'bagheera', shifterRulesVersion: '2026', freebieWizardComplete: true, innateTreeIds: ['bastet_daylight'], previousBastetPryios: ['bastet_twilight'] };
    const tree = id => BASTET_2026_TREES.find(entry => entry.tree_id === id);
    expect(canLearnBastetTree(bastet, tree('bastet_daylight'))).toBe(true);
    expect(canLearnBastetTree(bastet, tree('bastet_twilight'))).toBe(true);
    expect(canLearnBastetTree(bastet, tree('bastet_night'))).toBe(false);
    expect(canLearnBastetTree({ ...bastet, freebieWizardComplete: false }, tree('bastet_night'))).toBe(true);
    expect(canLearnBastetTree(bastet, { tree_id: 'ahroun', faction: 'shifter', group: 'auspice' })).toBe(false);
    expect(canLearnBastetTree(bastet, { tree_id: 'corax_gift', faction: 'shifter', group: 'fera_gift' })).toBe(false);
  });

  test('changing Pryio retains the old role and unrelated fundamentals', () => {
    const draft = beginBastet2026Creation({ stats: {} }, 'bagheera');
    const initial = updateBastetInnateTrees({ ...draft, breed: 'bastet_feline', auspice: 'bastet_daylight' });
    const character = { ...initial, fundamentalPowers: [...initial.fundamentalPowers, 'Step Sideways'] };
    const changed = changeBastetPryio(character, 'bastet_twilight');
    expect(changed.previousBastetPryios).toContain('bastet_daylight');
    expect(changed.innateTreeIds).toEqual(['bastet_feline', 'bastet_twilight', 'bastet_bagheera']);
    expect(changed.fundamentalPowers).toContain('Step Sideways');
    expect(changed.fundamentalPowers).toContain('Umbra Strike');
    expect(changed.fundamentalPowers).not.toContain('Might');
    expect(character.auspice).toBe('bastet_daylight');
  });

  test('adds and removes only the Step Sideways grant from Umbral Affinity', () => {
    const bastet = { faction: 'shifter', subfaction: 'bagheera', shifterRulesVersion: '2026', fundamentalPowers: ['War Form'] };
    const granted = updateBastetUmbralAffinity(bastet, true);
    expect(granted.fundamentalPowers).toEqual(['War Form', 'Step Sideways']);
    expect(updateBastetUmbralAffinity(granted, false).fundamentalPowers).toEqual(['War Form']);
    const existing = { ...bastet, fundamentalPowers: ['War Form', 'Step Sideways'] };
    expect(updateBastetUmbralAffinity(existing, true)).toBe(existing);
    expect(updateBastetUmbralAffinity(existing, false)).toBe(existing);
  });

  test('creates a Bastet draft and updates selected innate trees', () => {
    const original = { faction: 'shifter', stats: { energyType: 'Gnosis', virtue: 7 }, powers: { homid: { 1: true } } };
    const draft = beginBastet2026Creation(original, 'bagheera');
    expect(draft.stats.virtue).toBe(5);
    expect(draft.innateTreeIds).toEqual(['bastet_bagheera']);
    const selected = updateBastetInnateTrees({ ...draft, breed: 'bastet_feline', auspice: 'bastet_twilight' });
    expect(selected.innateTreeIds).toEqual(['bastet_feline', 'bastet_twilight', 'bastet_bagheera']);
    expect(selected.fundamentalPowers).toContain('Umbra Strike');
    expect(original.powers.homid[1]).toBe(true);
    expect(leaveBastet2026Creation(selected).stats.virtue).toBe(7);
  });

  test('checks Bastet rank using only Shifter gifts', () => {
    const trees = [{ tree_id: 'bastet_homid', faction: 'shifter' }, { tree_id: 'celerity', faction: 'vampire' }];
    const character = { rank: 'akaa', powers: { bastet_homid: { 3: true }, celerity: { 3: true } } };
    expect(getBastetStartingRankStatus(character, trees)).toEqual({ required: 2, levelThreeGifts: 1, valid: false });
  });

  test('exposes Bastet trees only when selected', () => {
    const legacy = [{ tree_id: 'homid' }];
    expect(powerTreesForRules(legacy, false, false)).toBe(legacy);
    expect(powerTreesForRules(legacy, false, true)).toEqual([...legacy, ...BASTET_2026_TREES]);
  });
});

describe('2026 Grondr data', () => {
  test('defines the Grondr breed and innate gift trees', () => {
    expect(GRONDR_2026_TREES.map(tree => tree.tree_id)).toEqual([...GRONDR_2026.breeds, GRONDR_2026.innateTree]);
    expect(GRONDR_2026.baneTrees).toEqual(['cunning', 'defiling', 'fear', 'strength']);
    expect(GRONDR_2026.fundamentals).toContain('Resist Taint');
    expect(GRONDR_2026.scorches).toEqual(['Fire', 'Silver']);
  });

  test('only exempts the selected innate Grondr Bane tree', () => {
    const character = { faction: 'shifter', subfaction: 'grondr', shifterRulesVersion: '2026', grondrBaneTree: 'strength', innateTreeIds: ['strength'] };
    expect(isGrondr2026(character)).toBe(true);
    expect(isGrondrInnateBane(character, 'strength')).toBe(true);
    expect(isGrondrInnateBane(character, 'fear')).toBe(false);
    expect(isGrondrInnateBane({ ...character, innateTreeIds: [] }, 'strength')).toBe(false);
    expect(isGrondrInnateBane({ ...character, shifterRulesVersion: '' }, 'strength')).toBe(false);
  });

  test('Grondr cannot learn other changing breeds Gaian roles or Moon Ties', () => {
    const character = { faction: 'shifter', subfaction: 'grondr', shifterRulesVersion: '2026' };
    expect(canLearnGrondrTree(character, { faction: 'shifter', group: 'auspice' })).toBe(false);
    expect(canLearnGrondrTree(character, { faction: 'shifter', group: 'wyrm_gift' })).toBe(true);
    expect(canLearnGrondrTree(character, GRONDR_2026_TREES[0])).toBe(true);
    expect(canTakeGrondrMerit(character, 'moon_ties')).toBe(false);
    expect(canTakeGrondrMerit(character, 'umbral_affinity')).toBe(true);
  });

  test('Mass Body Wrack is available as a level-three Shifter power', () => {
    const power = powersData.find(entry => entry.name === 'MASS BODY WRACK');
    expect(power.sources.split(' ')).toContain('S3');
    expect(power.cost).toBe('4 Energy');
  });

  test('creates a Grondr draft and assigns only a valid Bane tree', () => {
    const original = { stats: { virtue: 4 }, powers: { homid: { 1: true } } };
    const draft = beginGrondr2026Creation(original);
    expect(draft.stats.virtue).toBe(7);
    expect(draft.innateTreeIds).toEqual(['grondr_gift']);
    const selected = updateGrondrInnateTrees({ ...draft, breed: 'grondr_natus', grondrBaneTree: 'strength' });
    expect(selected.innateTreeIds).toEqual(['grondr_natus', 'grondr_gift', 'strength']);
    expect(isGrondrInnateBane(selected, 'strength')).toBe(true);
    expect(updateGrondrInnateTrees({ ...selected, grondrBaneTree: 'corruption' }).innateTreeIds).not.toContain('corruption');
    expect(leaveGrondr2026Creation(selected).shifterRulesVersion).toBeUndefined();
    expect(original.powers.homid[1]).toBe(true);
  });

  test('isolates Grondr trees and checks numeric starting rank', () => {
    const legacy = [{ tree_id: 'strength', faction: 'shifter' }];
    const trees = powerTreesForRules(legacy, false, false, true);
    expect(trees).toEqual([...legacy, ...GRONDR_2026_TREES]);
    expect(powerTreesForRules(legacy, false, false)).toBe(legacy);
    expect(getGrondrStartingRankStatus({ rank: '1', powers: { strength: { 3: true } } }, trees).valid).toBe(true);
    expect(getGrondrStartingRankStatus({ rank: '2', powers: { strength: { 3: true } } }, trees).valid).toBe(false);
    expect(getGrondrStartingRankStatus({ rank: '5', powers: {} }, trees).valid).toBe(false);
  });
});