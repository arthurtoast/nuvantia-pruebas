/**
 * Agenda: a week of appointments on a board, the way Turni keeps it. Six days
 * run along x, seven hours along y. A booked hour is a low tile; a free hour
 * is a dashed outline on the board. The pointer picks a day: its tiles rise,
 * staggered outward from the hour under the pointer, and the nearest booked
 * one takes the bright stroke. At rest today stands a little raised, its next
 * visit bright. The slider is how far the day rises.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, ringAt, unproj, poly,
  tween, tset, tval, tdone, mk, pointer, put, register, disposer, solid,
} = HL;

const DAYS = 6, HOURS = 7, CELL = 15, TILE = 12, HB = 3, PB = 5, TODAY = 2;
const EXTX = DAYS * CELL, EXTY = HOURS * CELL;
const BOOK = ["1101100", "0111011", "1110110", "1011101", "1110111", "1111011"];
const NAMES = ["lun", "mar", "mié", "jue", "vie", "sáb"];
const booked = (d, h) => BOOK[d][h] === "1";

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-6, -6, -PB], [EXTX + 6, EXTY + 6, -PB], [EXTX + 6, -6, -PB], [-6, EXTY + 6, -PB], [0, 0, HB + 28]], 200, 170);
  const P = proj(C), front = facing(C);
  let RISE = value, day = -1, at = -1;

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-6, -6, EXTX + 6, EXTY + 6, 8, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));
  const tiles = [];
  // Diagonal by diagonal from the far corner, so appending paints back to front.
  for (let s = 0; s <= DAYS + HOURS - 2; s++) for (let d = 0; d < DAYS; d++) {
    const h = s - d;
    if (h < 0 || h >= HOURS) continue;
    const x0 = d * CELL + (CELL - TILE) / 2, y0 = h * CELL + (CELL - TILE) / 2;
    const [ring, inner] = rings(x0, y0, x0 + TILE, y0 + TILE, 2.4, 0.9);
    if (!booked(d, h)) { mk("path", { class: "dash nf", d: poly(ringAt(P, ring, 0)) }, g); continue; }
    tiles.push({ d, h, ring, inner, tw: tween(0), el: solid(g), drawn: NaN });
  }
  const next = tiles.find((t) => t.d === TODAY && t.h === 3) || tiles.find((t) => t.d === TODAY);
  let lit = null;

  function draw(t, z) {
    if (z === t.drawn) return;
    t.drawn = z;
    put(t.el, prism(P, front, t.ring, t.inner, 0, HB + z));
  }
  function light(t) {
    if (t === lit) return;
    if (lit) lit.el.sil.classList.remove("hi");
    lit = t;
    if (lit) lit.el.sil.classList.add("hi");
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of tiles) { draw(t, tval(t.tw, now)); if (!tdone(t.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    for (const t of tiles) {
      const up = day < 0 ? (t.d === TODAY ? RISE * 0.4 : 0) : (t.d === day ? RISE : 0);
      const from = day < 0 ? 3 : at;
      tset(t.tw, up, now, Math.abs(t.h - from) * 40);
    }
    if (day < 0) { light(next); read.textContent = "rest"; }
    else {
      const mine = tiles.filter((t) => t.d === day);
      light(mine.reduce((a, b) => (Math.abs(b.h - at) < Math.abs(a.h - at) ? b : a), mine[0]));
      read.textContent = `${NAMES[day]} ${9 + at}:00${booked(day, at) ? "" : " libre"}`;
    }
    B.wake();
  }

  /** The cell under the pointer on the plane at height z, or null off the board. */
  function cell(p, z) {
    const [x, y] = unproj(C, p[0], p[1], z);
    if (x < -4 || y < -4 || x > EXTX + 4 || y > EXTY + 4) return null;
    return [clamp(Math.floor(x / CELL), 0, DAYS - 1), clamp(Math.floor(y / CELL), 0, HOURS - 1)];
  }
  bag.add(pointer(stage, {
    move: (p) => {
      // Test the chosen day in its target pose first (rule 01), then the rest tops.
      const up = day >= 0 ? cell(p, HB + RISE) : null;
      const c = up && up[0] === day ? up : cell(p, HB);
      if (!c) { day = -1; at = -1; } else { day = c[0]; at = c[1]; }
      retarget();
    },
    leave: () => { day = -1; at = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();

  return {
    set: (v) => { RISE = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "agenda",
  means: "A week of visits on a board: the day under the pointer rises, hour by hour, from where the pointer is.",
  rules: [1, 2, 4, 5],
  range: [10, 18, 28],
  tour: [[150, 150], [250, 200], [200, 120], null],
  mount,
});
