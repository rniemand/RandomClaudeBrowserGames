// Kit: the roof shapes and the height of a beam in a small town at night. Made for Lamplighter, and used by its packs.
Assets.kit('lamplighter', () => {
  const HIP = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);

  const BEAM_Y = 0.5; // how high the light travels, which is also the middle of every mirror and lantern

  return { HIP, BEAM_Y };
});
