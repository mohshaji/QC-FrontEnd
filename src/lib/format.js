export const SHIFTS = {
  morning: "Morning (06:00–14:00)",
  evening: "Evening (14:00–22:00)",
  night: "Night (22:00–06:00)",
};
export const shiftName = (shift) => (shift ? shift[0].toUpperCase() + shift.slice(1) : "No shift");

export const formatDay = (day) =>
  day ? new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" }) : "—";

export const formatDateTime = (iso, timeZone) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short", timeZone }) : "—";

const time = (iso, timeZone, zoneName) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone, ...(zoneName ? { timeZoneName: "short" } : {}),
  });
/** The zone name keeps the repeated hour of a DST change distinct. */
export const formatWindow = (start, end, timeZone) =>
  start ? `${time(start, timeZone)}–${time(end, timeZone, true)}` : "—";

export const weight = (value) => `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 })} LB`;

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
