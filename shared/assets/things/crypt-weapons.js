// Things: weapons in seven grades, to hold in a hand. First made for Dead Ringer. How to use it: ../README.md.
// Needs: scene.js, kits/dead-ringer.js.
Assets.pack('things/crypt-weapons', {
  'crypt-weapon': { title: 'Weapon to hold', tags: 'axe maul crossbow wand bow staff sword', looks: { Axe: [{ kind: 'axe', tier: 2, rarity: 0 }], Maul: [{ kind: 'maul', tier: 2, rarity: 0 }], Crossbow: [{ kind: 'crossbow', tier: 2, rarity: 0 }], Bow: [{ kind: 'bow', tier: 2, rarity: 0 }], Wand: [{ kind: 'wand', tier: 2, rarity: 0 }], Staff: [{ kind: 'staff', tier: 2, rarity: 0 }], 'Finest axe': [{ kind: 'axe', tier: 6, rarity: 3 }], 'Finest wand': [{ kind: 'wand', tier: 6, rarity: 3 }] } },
}, () => {
  const { IRON, WOOD, GEM, HOOP, built, MATTER } = Assets.kit('dead-ringer');

  const weaponParts = (kind, tier, rarity) => {
    const metal = [0x8a8580, IRON, 0xa9b4c2, 0xc3cedd, 0xe8d28a, 0x9fd0ea, 0xd8a8f0][tier], wood = [0x8d6a45, WOOD, 0x6b4526, 0x4a2f1c, 0x35222a, 0x26303f, 0x2a1a33][tier], n = 1 + tier * 0.09, turn = [Math.PI / 2, 0, 0];
    const shine = rarity === 3 ? [part(GEM, 0xff9a3d, [0, -0.36, 0.08], [0.05])] : [];
    if (kind === 'axe') return { plain: [part(ROD, wood, [0, -0.36, 0.18], [0.025, 0.72 * n, 0.025], turn), part(BOX, metal, [0, -0.28, 0.46 * n], [0.03, 0.26 * n, 0.13 * n]), part(BOX, metal, [0, -0.13, 0.46 * n], [0.02, 0.07, 0.25 * n]), ...(tier > 2 ? [part(SPIKE, metal, [0, -0.36, 0.63 * n], [0.03, 0.18, 0.03], turn)] : [])], shine };
    if (kind === 'maul') return { plain: [part(ROD, wood, [0, -0.36, 0.2], [0.03, 0.86 * n, 0.03], turn), part(BOX, tier ? metal : wood, [0, -0.36, 0.56 * n], [0.19 * n, 0.36 * n, 0.19 * n]), part(BOX, tier ? wood : metal, [0, -0.36, 0.56 * n], [0.2 * n, 0.09, 0.2 * n]), ...(tier > 3 ? [-1, 1].map(i => part(SPIKE, metal, [0, -0.36 + i * 0.27 * n, 0.56 * n], [0.07, 0.16, 0.07], [i > 0 ? 0 : Math.PI, 0, 0])) : [])], shine };
    if (kind === 'crossbow') return { plain: [part(BOX, wood, [0, -0.36, 0.12], [0.06, 0.08, 0.62 * n]), part(BOX, wood, [0, -0.43, -0.14], [0.05, 0.14, 0.12]), ...[-1, 1].flatMap(i => [part(BOX, tier ? metal : wood, [i * 0.13 * n, -0.34, 0.36 * n], [0.27 * n, 0.045, 0.045], [0, i * 0.35, 0]), part(BOX, 0xe9dfc8, [i * 0.13 * n, -0.33, 0.2 * n], [0.3 * n, 0.012, 0.012], [0, -i * 0.42, 0])]), part(SPIKE, metal, [0, -0.3, 0.42 * n], [0.03, 0.14, 0.03], turn)], shine };
    if (kind === 'wand') return { plain: [part(ROD, wood, [0, -0.36, 0.2], [0.022, 0.5 * n, 0.022], turn), part(ROD, metal, [0, -0.36, 0.06], [0.034, 0.12, 0.034], turn), ...(tier > 1 ? [part(HOOP, metal, [0, -0.36, 0.44 * n], [0.075, 0.075, 0.09])] : [])], shine: [part(GEM, rarity === 3 ? 0xff9a3d : [0xd8d2c4, 0x9ad0ff, 0xb58aff, 0x8affc8, 0xfff1b0, 0x7ad0ff, 0xff8ae0][tier], [0, -0.36, 0.46 * n], [0.06])] };
    if (kind === 'bow') {
      const bend = [-2, -1, 0, 1, 2].map(i => part(BOX, i ? wood : 0x2a1f16, [0, -0.36 + i * 0.15 * n, 0.12 - i * i * 0.028], [0.03, 0.17 * n, 0.04], [-i * 0.33, 0, 0]));
      return { plain: [...bend, part(BOX, 0xe9dfc8, [0, -0.36, 0.0], [0.008, 0.6 * n, 0.008]), ...(tier > 2 ? [part(BOX, metal, [0, -0.36, 0.125], [0.045, 0.1, 0.05])] : [])], shine };
    }
    return { plain: [part(ROD, wood, [0, -0.3, 0.08], [0.028, 1.15 * n, 0.028], [0.12, 0, 0]), ...(tier ? [part(HOOP, metal, [0, 0.32 * n, 0.15], [0.09, 0.09, 0.09])] : [part(SPIKE, 0xc7a64a, [0, -0.86, 0.02], [0.1, 0.24, 0.1])])], shine: [part(GEM, rarity === 3 ? 0xff9a3d : [0xd8d2c4, 0x9ad0ff, 0xb58aff, 0x8affc8, 0xfff1b0, 0x7ad0ff, 0xff8ae0][tier], [0, tier ? 0.32 * n : 0.3, 0.15], [0.055])] };
  };

  function heldWeapon(item) {
    const key = `weapon ${item.kind} ${item.tier} ${item.rarity === 3}`;
    if (!built.has(key)) { const w = weaponParts(item.kind, item.tier, item.rarity); built.set(key, { plain: THREE.mergeGeometries(w.plain), shine: w.shine.length ? THREE.mergeGeometries(w.shine) : null }); }
    const { plain, shine } = built.get(key), g = new THREE.Group(), mesh = new THREE.Mesh(plain, MATTER.plain);
    mesh.castShadow = true;
    g.add(mesh);
    if (shine) g.add(new THREE.Mesh(shine, MATTER.glow));
    // Larger than life, about the hand, so that it can be made out from above.
    g.scale.setScalar(1.35);
    g.position.y = 0.36 * 0.35;
    return g;
  }

  return {
    'crypt-weapon': heldWeapon,
  };
});
