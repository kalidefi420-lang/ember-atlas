// Ember Atlas — the 5-floor branching map of the Ashen Archive.
// Floors 0-3 hold 3 rooms each with edges to the next floor; floor 4 is
// the boss. Room kinds are seeded, with rest/treasure guaranteed to
// appear so route choice is a real decision.
export function generateMap(rng) {
  const floors = [];
  const kindsPool = ["fight", "fight", "elite", "event", "rest", "treasure", "fight", "event"];
  const shuffled = rng.shuffle(kindsPool);
  let cursor = 0;
  for (let f = 0; f < 4; f++) {
    const nodes = [];
    for (let i = 0; i < 3; i++) {
      let kind = f === 0 ? "fight" : shuffled[cursor++ % shuffled.length];
      if (f === 3 && i === 1) kind = "rest"; // a breather before the boss
      nodes.push({ floor: f, idx: i, kind, x: 0, y: 0, edges: [], visited: false });
    }
    floors.push(nodes);
  }
  floors.push([{ floor: 4, idx: 0, kind: "boss", x: 0, y: 0, edges: [], visited: false }]);
  // Edges: each node links to the nearest one or two nodes above it.
  for (let f = 0; f < 4; f++) {
    for (const node of floors[f]) {
      const above = floors[f + 1];
      if (above.length === 1) { node.edges = [0]; continue; }
      const near = above.map((a) => a.idx).filter((i) => Math.abs(i - node.idx) <= 1);
      node.edges = rng.next() < 0.55 && near.length > 1 ? near : [node.idx];
    }
  }
  // Layout: floors run left to right like a road, rooms stacked in each
  // column (also used by input hit zones).
  for (let f = 0; f < 5; f++) {
    const nodes = floors[f];
    nodes.forEach((node, i) => {
      node.x = 235 + f * 205;
      node.y = nodes.length === 1 ? 262 : 168 + i * 94;
    });
  }
  return floors;
}
// Nodes the player may enter next: floor 0 at run start, else the
// current node's edges on the following floor.
export function reachableNodes(run) {
  if (run.floor < 0) return run.map[0];
  if (run.floor >= 4) return [];
  const cur = run.map[run.floor][run.nodeIdx];
  return cur.edges.map((i) => run.map[run.floor + 1][i]);
}
