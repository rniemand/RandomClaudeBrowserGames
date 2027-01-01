// Shared: keeping a save in localStorage without losing progress. Load it before main.js.
//
//   const slot = new SaveSlot('my-game-save');
//   const save = { version: 1, sound: true, best: 0 };
//   // Takes lasting results from stored data, checking each and keeping the better one.
//   function takeResults(data) {
//     if (Number.isInteger(data.best) && data.best > 0) save.best = Math.max(save.best, data.best);
//   }
//   const stored = slot.read();
//   if (stored) { save.sound = stored.sound !== false; takeResults(stored); }
//   const store = () => slot.write(save, takeResults);
//
// read()             the stored object, or null if there is none, it is damaged or storage is blocked.
//                    A damaged save is first copied to '<key>-damaged'.
// write(data, take)  stores `data`. Another tab may have got further since, so what is stored now goes to `take` first,
//                    which should add it to `data`. Returns false if storage is full or blocked; the game can still be played.
// keepDamaged(data)  copies a save that could be read but makes no sense to the game.
// damaged            true once either of the two has found a damaged save, so that the player can be told.
//
// What is read is only known to be an object. The game must check every value in it.

class SaveSlot {
  constructor(key) {
    this.key = key;
    this.damaged = false;
  }
  read() {
    let text = null;
    try {
      text = localStorage.getItem(this.key);
      if (text === null) return null;
      const data = JSON.parse(text);
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch {
      // Blocked storage leaves no text. Anything else is damaged.
    }
    if (text !== null) this.keepDamaged(text);
    return null;
  }
  write(data, take) {
    const stored = take && this.read();
    if (stored) take(stored);
    return this.put(this.key, data);
  }
  keepDamaged(data) {
    this.damaged = true;
    return this.put(`${this.key}-damaged`, data);
  }
  put(key, data) {
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    try {
      localStorage.setItem(key, text);
      return true;
    } catch {
      return false;
    }
  }
}
