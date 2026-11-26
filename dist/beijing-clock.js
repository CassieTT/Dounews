const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});
export function beijingTime(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` };
}
export function updateBeijingClock() {
  const now = new Date();
  const value = beijingTime(now);
  document.querySelectorAll('[data-beijing-date]').forEach(el => {
    if (el.textContent !== value.date) el.textContent = value.date;
    el.dateTime = value.date;
  });
  document.querySelectorAll('[data-beijing-time]').forEach(el => {
    if (el.textContent !== value.time) el.textContent = value.time;
    el.dateTime = now.toISOString();
  });
}
