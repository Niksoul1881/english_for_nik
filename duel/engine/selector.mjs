export function selectQuestion(bank, input, rng = Math.random) {
  const {unlocked, current, due = [], weak = [], used = [], retry = [], previous = [], weights, types} = input;
  const eligible = bank.filter(q => q.unlock_lesson <= unlocked && types.includes(q.type));
  const exclude = new Set(used);
  const fresh = eligible.filter(q => !exclude.has(q.id));
  if (!eligible.length) return null;
  const priorities = new Map(retry.map((id, i) => [id, i]));
  const rematch = fresh.filter(q => priorities.has(q.id)).sort((a, b) => priorities.get(a.id) - priorities.get(b.id));
  if (rematch.length) return rematch[0];
  const past=new Set(previous);
  const newForRematch=fresh.filter(q=>!past.has(q.id));
  const available=newForRematch.length?newForRematch:fresh.length?fresh:eligible;
  const dueIds = new Set(due), errorTags = new Set(weak);
  const pools = {
    due: available.filter(q => (q.tags || []).some(tag => dueIds.has(tag))),
    recent: available.filter(q => q.unlock_lesson >= current - 1),
    weak: available.filter(q => [q.error_type, ...(q.tags || [])].some(tag => errorTags.has(tag)))
  };
  const sw = Object.entries(weights).filter(([key, weight]) => weight > 0 && pools[key]?.length);
  let draw = rng() * sw.reduce((total, [, weight]) => total + weight, 0);
  const chosen = sw.find(([, weight]) => (draw -= weight) < 0);
  const pool = chosen ? pools[chosen[0]] : available;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}
