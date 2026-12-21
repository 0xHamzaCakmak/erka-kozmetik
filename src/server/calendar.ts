// Istanbul (UTC+03). No deadline before a calendar has been configured.
export function deadlines(created: Date, env = process.env) {
  const { WORK_WEEK, WORK_OPEN, WORK_CLOSE, HOLIDAYS } = env;
  if (!WORK_WEEK || !WORK_OPEN || !WORK_CLOSE || HOLIDAYS === undefined)
    return [null, null];
  const minutes = (s: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw Error("calendar");
    const [h, m] = s.split(":").map(Number);
    return 60 * h + m;
  };
  const open = minutes(WORK_OPEN),
    close = minutes(WORK_CLOSE),
    week = WORK_WEEK.split(",").map(Number),
    off = HOLIDAYS.split(",");
  if (open >= close || !week.some((x) => x >= 0 && x <= 6))
    throw Error("calendar");
  function due(n: number) {
    const offset = 3 * 3600000,
      start = created.getTime() + offset;
    const d = new Date(start);
    d.setUTCHours(0, 0, 0, 0);
    for (let day = 0; day < 366; day++, d.setUTCDate(d.getUTCDate() + 1)) {
      if (
        !week.includes(d.getUTCDay()) ||
        off.includes(d.toISOString().slice(0, 10))
      )
        continue;
      const from = Math.max(start, d.getTime() + open * 60000);
      const available = Math.max(0, d.getTime() + close * 60000 - from);
      if (available >= n) return new Date(from + n - offset);
      n -= available;
    }
    throw Error("calendar");
  }
  return [due(90 * 60000), due(120 * 60000)];
}
