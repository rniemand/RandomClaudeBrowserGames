// Scenery: what stands along a causeway in the sea. One shape each, coloured by vertex. First made for Crabwise. How to use it: ../README.md.
// Needs: kits/crabwise.js.
Assets.pack('scenery/causeway', {
  'causeway-post': { title: 'Mooring post with a rope to the next', tags: 'sea harbour fence' },
  'causeway-lamp': { title: 'Lamp post', tags: 'sea harbour light' },
  'causeway-wreck': { title: 'Washed up wreck with a barrel and a crate', tags: 'sea ship' },
  'causeway-poles': { title: 'Three poles to hang signs on', tags: 'gate sign', looks: { Wide: [6.6] } },
}, () => {
  const { part, merge, box, tube } = Assets.kit('crabwise');

  return {
    'causeway-post': () => merge([
      part(tube(0.13, 0.17, 1.1, 7), '#6b4d34', { at: [0, 0.5, 0] }),
      part(tube(0.18, 0.18, 0.1, 7), '#f3ede0', { at: [0, 0.9, 0] }),
      part(box(0.05, 0.05, 8), '#d9c7a0', { at: [0, 0.78, 4] }),
    ]),
    // Its light, a ball of 0.2 at a height of 3.2, is the game's.
    'causeway-lamp': () => merge([
      part(tube(0.06, 0.09, 3, 6), '#25364e', { at: [0, 1.5, 0] }),
      part(tube(0.3, 0.12, 0.12, 6), '#25364e', { at: [0, 3.45, 0] }),
    ]),
    'causeway-wreck': () => merge([
      part(box(2.6, 0.9, 1.3), '#7a5a3a', { at: [0, 0.45, 0] }),
      part(box(2.9, 0.16, 1.5), '#5d4229', { at: [0, 0.9, 0], turn: [0, 0, 0.05] }),
      part(tube(0.5, 0.5, 1.1, 9), '#8f6a42', { at: [-0.7, 1.4, 0], turn: [1.57, 0.3, 0] }),
      part(box(0.9, 0.8, 0.9), '#a57f50', { at: [0.65, 1.35, 0], turn: [0, 0.4, 0] }),
      part(tube(0.07, 0.09, 2.6, 6), '#5d4229', { at: [1.1, 1.7, -0.3], turn: [0.2, 0, -0.5] }),
    ]),
    // `half` is how far the outer ones are from the middle.
    'causeway-poles': half => merge([-1, 0, 1].map(s => part(tube(0.12, 0.15, 4, 7), '#f3ede0', { at: [s * (half - 0.15), 2, -0.15] }))),
  };
});
