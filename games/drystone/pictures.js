// Drystone: paints the picture for each side of a block. Every picture joins up with itself.

const PIX = 64;

// Draws one picture on a small canvas. `rand` gives the same numbers every time.
function paintPicture(name) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIX;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  let n = 0;
  const rand = () => hash(PICTURES.indexOf(name) + 40, n++, 0) / 4294967296;
  const pick = list => list[Math.floor(rand() * list.length)];
  const fill = color => { c.fillStyle = color; c.fillRect(0, 0, PIX, PIX); };
  // Draws nine times over, so that whatever crosses one edge comes back in at the other.
  const wrap = draw => {
    for (const x of [-PIX, 0, PIX]) for (const y of [-PIX, 0, PIX]) { c.save(); c.translate(x, y); draw(); c.restore(); }
  };
  const blobs = (count, colors, [small, large], squash = 1) => {
    for (let i = 0; i < count; i++) {
      const [x, y, r, color, turn] = [rand() * PIX, rand() * PIX, small + rand() * (large - small), pick(colors), rand() * 3];
      wrap(() => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, r * squash, squash === 1 ? 0 : turn, 0, 7); c.fill(); });
    }
  };
  const blades = (count, colors, long, from = PIX) => {
    c.lineWidth = 1.6;
    c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const [x, y, lean, color] = [rand() * PIX, rand() * from, rand() * 5 - 2.5, pick(colors)];
      wrap(() => { c.strokeStyle = color; c.beginPath(); c.moveTo(x, y); c.lineTo(x + lean, y - long * (0.6 + 0.4 * Math.abs(lean) / 2.5)); c.stroke(); });
    }
  };
  const stone = (x, y, w, h, color) => {
    const bend = [0, 1, 2, 3].map(() => 2.5 + rand() * 3.5);
    const tilt = rand() * 1.6 - 0.8;
    wrap(() => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x + 1.2, y + 1.2 + tilt / 2, w - 2.4, h - 2.4, bend);
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#ffffff30';
      c.fillRect(x, y, w, 3.4);
      c.fillStyle = '#1d182026';
      c.fillRect(x, y + h - 4.6, w, 4);
      c.restore();
    });
  };
  const peat = () => { fill('#5b4237'); blobs(46, ['#6a4e40', '#4d372f', '#634a3c', '#554036'], [2, 6], 0.6); blobs(9, ['#8a7466', '#7a6353'], [1, 2.2]); };
  // Growth hanging over the edge of the soil.
  const fringe = colors => {
    peat();
    c.fillStyle = colors[0];
    c.fillRect(0, 0, PIX, 9);
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {
      const [x, long, color] = [i * 1.6, 9 + rand() * 11, pick(colors)];
      for (const at of [x, x - PIX, x + PIX]) { c.strokeStyle = color; c.beginPath(); c.moveTo(at, 2); c.lineTo(at + rand() * 2 - 1, long); c.stroke(); }
    }
  };

  ({
    bedrock() { fill('#3a3a44'); blobs(30, ['#45454f', '#31313b', '#4d4c57'], [4, 11], 0.5); blobs(12, ['#5d5b66'], [1, 2]); },
    granite() { fill('#8f8b8d'); blobs(34, ['#9a9596', '#858186', '#a19a98'], [3, 9], 0.6); blobs(80, ['#6c686f', '#b9afa9', '#c9a89c', '#77737a'], [0.6, 1.5]); },
    peat,
    turf() { fill('#7b9a4b'); blobs(26, ['#86a453', '#6f8f45', '#90ab59'], [4, 10]); blades(110, ['#93b05a', '#668740', '#a2b965', '#7b9a4b'], 7); },
    turfSide() { fringe(['#7b9a4b', '#6f8f45', '#86a453', '#668740']); },
    sand() { fill('#dcc79a'); blobs(22, ['#e4d1a8', '#d3bd8f'], [5, 12], 0.35); blobs(50, ['#c2ab7f', '#f0e2c0', '#b59f78'], [0.5, 1.1]); },
    water() { fill('#3f7f8c'); blobs(20, ['#46899480', '#38768480', '#4f929c80'], [7, 15], 0.4); },
    birch() {
      fill('#e6ded0');
      blobs(16, ['#eee8dc', '#d9d0c1'], [4, 10], 0.5);
      for (let i = 0; i < 15; i++) {
        const [x, y, w, h] = [rand() * PIX, rand() * PIX, 5 + rand() * 13, 1.2 + rand() * 2.2];
        wrap(() => { c.fillStyle = i % 4 ? '#4b4343' : '#93877c'; c.beginPath(); c.ellipse(x, y, w / 2, h, 0, 0, 7); c.fill(); });
      }
    },
    birchEnd() {
      fill('#e6ded0');
      c.fillStyle = '#d9b98a';
      c.beginPath(); c.roundRect(5, 5, 54, 54, 16); c.fill();
      c.strokeStyle = '#b8935f';
      c.lineWidth = 2;
      for (const r of [22, 16, 10, 4.5]) { c.beginPath(); c.ellipse(32 + rand() * 2, 32 + rand() * 2, r, r * 0.93, 0, 0, 7); c.stroke(); }
    },
    leaves() { fill('#8a7a2c'); blobs(80, ['#b8942f', '#a3862d', '#cda53a', '#8f8a37', '#75692a'], [3, 5.5], 0.6); blobs(26, ['#dfbb4e', '#c98a35'], [2, 3.4], 0.6); },
    heather() { fill('#6b6a48'); blades(60, ['#7c7b50', '#5a5a3f'], 7); blobs(120, ['#9a6391', '#b47aa8', '#84527f', '#c795bb'], [1.3, 2.9]); },
    heatherSide() { fringe(['#6b6a48', '#84527f', '#9a6391', '#5a5a3f']); },
    planks() {
      for (let i = 0; i < 4; i++) {
        const y = i * 16, colors = ['#b98b57', '#c39662', '#ae8250', '#bd9160'];
        c.fillStyle = colors[i];
        c.fillRect(0, y, PIX, 16);
        c.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          const [at, sway] = [y + 3 + k * 3.3, rand() * 3 - 1.5];
          c.strokeStyle = k % 2 ? '#a5773f90' : '#d3a87390';
          c.beginPath(); c.moveTo(0, at); c.bezierCurveTo(20, at + sway, 44, at - sway, PIX, at); c.stroke();
        }
        c.fillStyle = '#6e4d2e';
        c.fillRect(0, y + 14.6, PIX, 1.4);
        const joint = [18, 50, 34, 8][i];
        c.fillRect(joint, y, 1.4, 16);
        for (const side of [-4, 5]) { c.beginPath(); c.arc(joint + side, y + 7.5, 1.1, 0, 7); c.fill(); }
      }
    },
    drystone() {
      fill('#48434a');
      const colors = ['#a59c92', '#968e88', '#b3a99b', '#8b8683', '#a3958a', '#9da09a'];
      const rows = [[0, 15, [19, 27, 18], 5], [15, 18, [26, 14, 24], 14], [33, 13, [16, 22, 26], 1], [46, 18, [23, 25, 16], 19]];
      for (const [y, h, widths, shift] of rows) {
        let x = shift;
        for (const w of widths) { stone(x, y, w, h, pick(colors)); x += w; }
      }
      blobs(9, ['#c5bf8acc', '#d6d2bbcc'], [1, 2.6], 0.7);
    },
    slate() {
      fill('#2f3844');
      for (let row = 0; row < 4; row++) for (let i = -1; i < 4; i++) {
        const x = i * 21.33 + (row % 2) * 10.67, y = row * 16;
        const shade = ['#566476', '#4d5a6b', '#5f6c7c', '#526071'][hash(i === 3 ? 0 : i + (row % 2 && i === -1 ? 3 : 0), row, 7) % 4];
        c.fillStyle = shade;
        c.fillRect(x + 0.7, y, 20, 14.6);
        c.fillStyle = '#ffffff1c';
        c.fillRect(x + 0.7, y + 11.8, 20, 1.6);
      }
    },
    limewash() { fill('#efe9dc'); blobs(26, ['#f5f0e6', '#e8e1d2', '#f2ecdf'], [5, 13], 0.5); blobs(14, ['#d9d0bf'], [0.7, 1.6], 0.5); },
    glass() {
      c.strokeStyle = '#5c4a3a';
      c.lineWidth = 7;
      c.strokeRect(0, 0, PIX, PIX);
      c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(32, 0); c.lineTo(32, PIX); c.moveTo(0, 32); c.lineTo(PIX, 32); c.stroke();
      c.strokeStyle = '#eef6f4';
      c.lineWidth = 2.2;
      for (const [x, y] of [[9, 20], [41, 52], [46, 17]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9, y - 9); c.stroke(); }
    },
    lantern() {
      fill('#ffd98c');
      const wash = c.createRadialGradient(32, 34, 2, 32, 34, 32);
      wash.addColorStop(0, '#fffbe6');
      wash.addColorStop(0.5, '#ffdf94');
      wash.addColorStop(1, '#f0a94c');
      c.fillStyle = wash;
      c.fillRect(0, 0, PIX, PIX);
      c.strokeStyle = '#4a3a34';
      c.lineWidth = 12;
      c.strokeRect(0, 0, PIX, PIX);
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(22, 0); c.lineTo(22, PIX); c.moveTo(42, 0); c.lineTo(42, PIX); c.stroke();
    },
    lanternTop() { fill('#4a3a34'); c.fillStyle = '#6a544a'; c.fillRect(8, 8, 48, 48); c.fillStyle = '#ffd98c'; c.beginPath(); c.arc(32, 32, 8, 0, 7); c.fill(); },
  })[name]();
  return canvas;
}

const pictures = PICTURES.map(paintPicture);

// All the pictures one after another, as the graphics card wants them.
function pictureData() {
  const data = new Uint8Array(PIX * PIX * 4 * pictures.length);
  pictures.forEach((canvas, i) => data.set(canvas.getContext('2d').getImageData(0, 0, PIX, PIX).data, i * PIX * PIX * 4));
  // Clear parts take the colour of the frame, so its edges do not go black in the distance.
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) data.set([0x5c, 0x4a, 0x3a], i);
  return data;
}

// A small drawing of a block for the hotbar.
function drawBlock(canvas, b) {
  const s = canvas.width / 64;
  const c = canvas.getContext('2d');
  const [top, side] = BLOCKS[b].faces.map(name => pictures[PICTURES.indexOf(name)]);
  const k = 27 / PIX;
  for (const [picture, shade, ...at] of [
    [top, 0, k, k / 2, -k, k / 2, 32, 4],
    [side, 0.14, k, k / 2, 0, k * 1.12, 5, 17.5],
    [side, 0.34, k, -k / 2, 0, k * 1.12, 32, 31],
  ]) {
    c.setTransform(...at.map(v => v * s));
    if (b === B.glass) { c.fillStyle = '#a9c8cc'; c.fillRect(0, 0, PIX, PIX); } // Or the panes would show nothing.
    c.drawImage(picture, 0, 0);
    c.fillStyle = `rgba(20, 18, 30, ${shade})`;
    c.globalCompositeOperation = 'source-atop';
    c.fillRect(0, 0, PIX, PIX);
    c.globalCompositeOperation = 'source-over';
  }
}
