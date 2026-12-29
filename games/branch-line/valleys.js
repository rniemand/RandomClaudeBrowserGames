// Branch Line: the valleys. Maps are 28 wide and 15 high. x is right, y is down.
//
// nodes     id: [x, y, turn]. Track passes through a node along `turn`, in degrees: 0 is right, 90 is down.
//           Its front side is '+' and its back is '-'. Trains leave a place by its '+' side.
// places    which nodes trains come from and go to. `sign` picks the shape and colour.
// track     'A+ B-' is a stretch from the front of A to the back of B. Two stretches on one side make points;
//           the first one listed is how they lie at the start.
// fixed     points that the player cannot move: which of the two stretches they lead to, 0 or 1.
// signals   'A>B' stands at the B end of the stretch, for trains going from A to B. 'A' stands at the mouth of place A.
// services  [from, to, kind, how often, first train that may be one].
// day       which of the many possible days this is. The check knows which ones are fair.
// gap       seconds between trains, at the start and the end of the day.
//
// look      colours of the land and its trees, and water as [x, y, half its width, half its height].
//
// Never change a valley's `id`: saves use it. Changing track, services or gaps changes its day, so run the check.

const VALLEYS = [
  {
    id: 'nettlecombe', name: 'Nettlecombe', about: 'One tunnel, three stations, and a kettle in the signal box.',
    tips: ['Each train shows the sign of the station it wants. Press a white circle to turn the yellow arrow that way.', 'The ring round a sign runs down. Get the train home before it is empty.'],
    look: { ground: 0x8fbf5a, field: [0xa9cc66, 0x7db04e, 0xd9cf6a], tree: [0x4f8f3e, 0x6aa548], water: [[15, 13.2, 3.4, 1.5]] },
    day: 1, trains: 16, gap: [7.5, 4],
    places: { W: { name: 'Up Tunnel', sign: 'ring', hall: 'tunnel' }, A: { name: 'Church End', sign: 'disc' }, B: { name: 'Mill Lane', sign: 'square' }, C: { name: 'Goosewater', sign: 'peak' } },
    nodes: { W: [0.6, 8, 0], J: [8, 8, 0], K: [15.5, 5, -12], A: [27.4, 2.2, 180], B: [27.4, 7.2, 180], C: [27.4, 12.8, 180] },
    track: ['W+ J-', 'J+ K-', 'J+ C+', 'K+ A+', 'K+ B+'],
    fixed: {}, signals: [],
    services: [['W', 'A', 'local', 3], ['W', 'B', 'local', 3], ['W', 'C', 'local', 3]],
  },
  {
    id: 'long-sallow', name: 'Long Sallow', about: 'One track, two directions, and one place to pass.',
    tips: ['Trains going opposite ways can only pass in the middle. Set a signal to red to hold one there.', 'Trains going the same way queue up by themselves. Only head-on meetings go wrong.'],
    look: { ground: 0xb3b85c, field: [0xc9c66a, 0x9aa84e, 0xe0cf78], tree: [0x7a9440, 0x9aa948], water: [[6, 4.2, 4.2, 1.9]] },
    day: 4, trains: 16, gap: [10, 8],
    places: { W: { name: 'Sallow Foot', sign: 'disc' }, E: { name: 'Sallow Head', sign: 'square' } },
    nodes: { W: [0.6, 11.5, 0], L: [9, 8.5, -15], T: [14, 6, -15], B: [14, 8.2, -15], R: [19.5, 5.7, -15], E: [27.4, 3.5, 180] },
    track: ['W+ L-', 'L+ T-', 'L+ B-', 'T+ R-', 'B+ R-', 'R+ E+'],
    fixed: { L: 0, R: 1 }, signals: ['T>R', 'B>L'],
    services: [['W', 'E', 'local', 1], ['E', 'W', 'local', 1]],
  },
  {
    id: 'cuckoo-fork', name: 'Cuckoo Fork', about: 'The line splits at the big oak. So does opinion about who goes first.',
    tips: ['Points and signals together: check the way is set and that nothing is coming down it.', 'A train at a station waits by itself if another is already on the way in.'],
    look: { ground: 0x86b765, field: [0x9cc673, 0x73a655, 0xb9d17c], tree: [0x3f7f45, 0x5b9a4c, 0xe79ab0], water: [[24, 7.5, 2.8, 1.5]] },
    day: 7, trains: 18, gap: [10, 8],
    places: { W: { name: 'Up Tunnel', sign: 'ring', hall: 'tunnel' }, N: { name: 'Cuckoo Hill', sign: 'peak' }, S: { name: 'Nether Oak', sign: 'square' } },
    nodes: { W: [0.6, 7.5, 0], L: [5.5, 7.5, 0], T: [9.8, 6.4, 0], B: [9.8, 8.6, 0], R: [14, 7.5, 0], J: [17, 7.5, 0], N: [27.4, 2.6, 180], S: [27.4, 12.4, 180] },
    track: ['W+ L-', 'L+ T-', 'L+ B-', 'T+ R-', 'B+ R-', 'R+ J-', 'J+ N+', 'J+ S+'],
    fixed: { L: 0, R: 1 }, signals: ['T>R', 'B>L', 'N', 'S'],
    services: [['W', 'N', 'local', 3], ['W', 'S', 'local', 3], ['N', 'W', 'local', 2], ['S', 'W', 'local', 2]],
  },
  {
    id: 'harrowgap', name: 'Harrowgap', about: 'Four stations share one gap in the hills.',
    tips: ['Four corners, one gap. Hold trains outside until the middle has room for them.', 'Look at the bubbles over the stations: they show what is about to come out.'],
    look: { ground: 0xc9a65c, field: [0xd9b96c, 0xb8914c, 0xe5c77f], tree: [0xc7672c, 0xdb8f35, 0x9c4a2a], water: [] },
    day: 6, trains: 20, gap: [10.5, 8.5],
    places: { A: { name: 'High Harrow', sign: 'peak' }, B: { name: 'Low Harrow', sign: 'disc' }, C: { name: 'Eastgap', sign: 'square' }, D: { name: 'Quay Road', sign: 'gem' } },
    nodes: { A: [0.6, 2.6, 0], B: [0.6, 12.4, 0], J: [8.2, 7.5, 0], L: [9.8, 7.5, 0], T: [14, 6.4, 0], U: [14, 8.6, 0], R: [18.2, 7.5, 0], K: [19.8, 7.5, 0], C: [27.4, 2.6, 180], D: [27.4, 12.4, 180] },
    track: ['A+ J-', 'B+ J-', 'J+ L-', 'L+ T-', 'L+ U-', 'T+ R-', 'U+ R-', 'R+ K-', 'K+ C+', 'K+ D+'],
    fixed: { L: 0, R: 1 }, signals: ['A', 'B', 'T>R', 'U>L', 'C', 'D'],
    services: [['A', 'C', 'local', 2], ['A', 'D', 'local', 2], ['B', 'C', 'local', 2], ['B', 'D', 'local', 2], ['C', 'A', 'local', 2], ['C', 'B', 'local', 2], ['D', 'A', 'local', 2], ['D', 'B', 'local', 2]],
  },
  {
    id: 'slatehollow', name: 'Slatehollow', about: 'Slate goes slowly. The boat train does not.',
    tips: ['Goods trains are long and slow. Turn one into the siding, hold it, and let a faster train past.', 'Expresses run out of patience sooner than anybody.'],
    look: { ground: 0x93a487, field: [0xa3b394, 0x84967c, 0xb5bda0], tree: [0x47694f, 0x5a7f5e], water: [[20, 13, 4, 1.4]] },
    day: 1, trains: 20, gap: [10, 8],
    places: { W: { name: 'Hollow Tunnel', sign: 'ring', hall: 'tunnel' }, Q: { name: 'The Quarry', sign: 'gem' }, C: { name: 'Slate Wharf', sign: 'square' }, D: { name: 'Boat Pier', sign: 'peak' } },
    nodes: { W: [0.6, 4.6, 0], O: [3, 4.6, 0], V: [13, 3, 0], Q: [0.6, 12.6, 0], M: [6.4, 8.8, 10], G: [7.6, 9, 5], X: [11.2, 7.8, 0], Y: [11.2, 10.6, 0], X2: [16, 7.8, 0], Y2: [16, 10.4, -5], H: [20, 8.2, -15], F: [21.2, 7.3, -25], K: [22.6, 6.7, -10], C: [27.4, 3, 180], D: [27.4, 10.4, 180] },
    track: ['W+ O-', 'O+ M-', 'O+ V-', 'Q+ M-', 'M+ G-', 'G+ X-', 'G+ Y-', 'X+ X2-', 'Y+ Y2-', 'X2+ H-', 'Y2+ H-', 'H+ F-', 'V+ F-', 'F+ K-', 'K+ C+', 'K+ D+'],
    fixed: { O: 0, F: 1 }, signals: ['Q', 'X2>H', 'Y2>H', 'V>O', 'C', 'D'],
    services: [['W', 'C', 'local', 2], ['W', 'D', 'local', 2], ['Q', 'C', 'goods', 3, 2], ['W', 'D', 'express', 3, 5], ['C', 'W', 'local', 2], ['D', 'W', 'local', 2]],
  },
  {
    id: 'saltmarsh', name: 'Saltmarsh Cross', about: 'Two railways cross on the level. Neither will admit it was second.',
    tips: ['Where tracks cross, nobody gives way. Hold one line at its signal while the other goes over.', 'Every track in the middle is one way only, so just watch the crossings ahead of each train.'],
    look: { ground: 0xb7bf83, field: [0xc7cb92, 0xa3b178, 0xd8d3a0], tree: [0x6f8f55, 0x88a35f], water: [[5.2, 12, 3.6, 1.7], [5, 2.6, 3.4, 1.4], [20.5, 12.6, 2.4, 1.3], [20.4, 2.4, 2.4, 1.2]] },
    day: 4, trains: 24, gap: [8, 5.5],
    places: { W: { name: 'Marsh End', sign: 'disc' }, N: { name: 'Salt Pans', sign: 'gem' }, S: { name: 'Heron Staithe', sign: 'peak' }, C: { name: 'Eastgate', sign: 'square' }, D: { name: 'Sluice Road', sign: 'star' } },
    nodes: { W: [0.6, 7.3, 0], O: [2.4, 7.3, 0], P: [8.6, 6.1, 0], P2: [18, 6.1, 0], F: [23, 7.3, 0], K: [24, 7.3, 0], Q: [17.2, 8.5, 0], Q2: [9, 8.5, 0], C: [27.4, 2.6, 180], D: [27.4, 12, 180],
      N: [13, 0.6, 90], No: [13, 1.8, 90], a: [10.4, 4.5, 95], b: [10.4, 10.1, 85], S: [13, 14.4, -90], So: [13, 13.2, -90], c: [15.6, 10.1, -85], d: [15.6, 4.5, -95] },
    track: ['W+ O-', 'O+ P-', 'P+ P2-', 'P2+ F-', 'O+ Q2-', 'Q2+ Q-', 'Q+ F-', 'F+ K-', 'K+ C+', 'K+ D+', 'N+ No-', 'No+ a-', 'a+ b-', 'b+ So+', 'S+ So-', 'So+ c-', 'c+ d-', 'd+ No+'],
    fixed: { O: 0, F: 1, No: 0, So: 1 }, signals: ['O>P', 'F>Q', 'N', 'S', 'C', 'D'],
    services: [['W', 'C', 'local', 2], ['W', 'D', 'local', 2], ['C', 'W', 'local', 2], ['D', 'W', 'local', 2], ['N', 'S', 'local', 3], ['S', 'N', 'local', 3]],
  },
  {
    id: 'ringmere', name: 'Ringmere', about: 'The line goes round the lake. Some passengers have been round it for years.',
    tips: ['Everything goes round the lake the same way. Set the points to let a train off, then set them back.', 'Missed one? It will come round again, but its passengers are counting the laps.'],
    look: { ground: 0x7fb56e, field: [0x93c37b, 0x6da55f, 0xa9cf86], tree: [0x35734a, 0x4d8e52], water: [[14, 7.5, 5.2, 2.9]] },
    day: 6, trains: 26, gap: [6.5, 4],
    places: { A: { name: 'Lilypad', sign: 'peak' }, B: { name: 'Boathouse', sign: 'disc' }, C: { name: 'Swanwick', sign: 'square' }, D: { name: 'Mere Mouth', sign: 'gem' } },
    nodes: {
      C: [27.4, 2.4, 180], Cj: [23.4, 2.9, 168], Cx: [17.29, 3.35, 19.65], Cz: [20.79, 6.36, 69.63],
      D: [27.4, 12.6, 180], Dj: [23.4, 12.1, 192], Dx: [20.79, 8.64, 110.37], Dz: [17.29, 11.65, 160.35],
      B: [0.6, 12.6, 0], Bj: [4.6, 12.1, -12], Bx: [10.71, 11.65, -160.35], Bz: [7.21, 8.64, -110.37],
      A: [0.6, 2.4, 0], Aj: [4.6, 2.9, 12], Ax: [7.21, 6.36, -69.63], Az: [10.71, 3.35, -19.65],
    },
    track: ['A+ Aj-', 'Aj+ Az-', 'B+ Bj-', 'Bj+ Bz-', 'C+ Cj-', 'Cj+ Cz-', 'D+ Dj-', 'Dj+ Dz-', 'Az+ Cx-', 'Cx+ Cz-', 'Cz+ Dx-', 'Dx+ Dz-', 'Dz+ Bx-', 'Bx+ Bz-', 'Bz+ Ax-', 'Ax+ Az-', 'Ax+ Aj+', 'Bx+ Bj+', 'Cx+ Cj+', 'Dx+ Dj+'],
    fixed: { Aj: 0, Bj: 0, Cj: 0, Dj: 0 }, signals: [],
    services: [['A', 'B', 'local', 1], ['A', 'C', 'local', 1], ['A', 'D', 'local', 1], ['B', 'A', 'local', 1], ['B', 'C', 'local', 1], ['B', 'D', 'local', 1], ['C', 'A', 'local', 1], ['C', 'B', 'local', 1], ['C', 'D', 'local', 1], ['D', 'A', 'local', 1], ['D', 'B', 'local', 1], ['D', 'C', 'local', 1]],
  },
  {
    id: 'tidewater', name: 'Tidewater', about: 'The whole company meets the sea here, usually all at once.',
    tips: ['Everything you know, in one box. Look first at whatever is about to meet head-on.', 'Trains for the Lighthouse cut across the other track. Hold whoever is coming the other way.'],
    look: { ground: 0xd3bf85, field: [0xb9bf74, 0xe2d19b, 0xa7b56a], tree: [0x5f8f5a, 0x7ba564], water: [[43, 8, 17.4, 22]] },
    day: 4, trains: 26, gap: [9.5, 7],
    places: { W: { name: 'Down Tunnel', sign: 'ring', hall: 'tunnel' }, V: { name: 'Fishwives', sign: 'disc' }, N: { name: 'Lighthouse', sign: 'star' }, C: { name: 'Grand Pier', sign: 'square' }, D: { name: 'Coal Hythe', sign: 'gem' } },
    nodes: { W: [0.6, 3.6, 0], V: [0.6, 13.4, 0], J: [4.8, 8.6, 0], O: [5.8, 8.6, 0], P: [11, 7.4, 0], Z: [15.8, 7.4, 0], Xs: [16.1, 9.8, 0], X: [13.9, 9.8, 0], X2: [9.6, 9.8, 0], F: [22.4, 8.6, 0], K: [23.6, 8.6, 0], N: [13, 0.6, 90], No: [13, 2.4, 90], C: [27.4, 4.2, 180], D: [27.4, 13, 180] },
    track: ['W+ J-', 'V+ J-', 'J+ O-', 'O+ P-', 'P+ Z-', 'Z+ F-', 'O+ X2-', 'X2+ X-', 'X+ Xs-', 'Xs+ F-', 'F+ K-', 'K+ C+', 'K+ D+', 'N+ No-', 'No+ Z-', 'X- No+'],
    fixed: { O: 0, F: 1, No: 0 }, signals: ['W', 'V', 'O>P', 'F>Xs', 'N', 'C', 'D'],
    services: [['W', 'C', 'local', 3], ['V', 'D', 'local', 3], ['W', 'D', 'express', 3, 8], ['V', 'C', 'local', 3], ['C', 'W', 'local', 2], ['N', 'D', 'goods', 2, 5], ['C', 'V', 'local', 2], ['D', 'N', 'local', 5], ['C', 'N', 'local', 5], ['N', 'C', 'local', 2], ['D', 'V', 'local', 2]],
  },
];
