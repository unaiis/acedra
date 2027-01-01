const zone = "Asia/Kolkata";
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: zone });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: zone });
const longWeekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: zone });
const year = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: zone });
const hourMinute = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });

/** A date without a time, such as 2025-12-15, read as that day in India. */
const asDate = (value: string) => new Date(value.length === 10 ? `${value}T12:00:00+05:30` : value);

export const shortDate = (value: string) => dayMonth.format(asDate(value));
export const dateTime = (value: string) => `${shortDate(value)}, ${hourMinute.format(asDate(value))}`;
export const clock = (value: string) => hourMinute.format(asDate(value));
export const dueDate = (value: string) => `${weekday.format(asDate(value))}, ${shortDate(value)}`;
export const fullDate = (value: string) =>
  `${longWeekday.format(asDate(value))}, ${shortDate(value)} ${year.format(asDate(value))}`;

/** 15 December */
export const longDate = (value: string) => `${Number(shortDate(value).slice(0, 2))} ${monthName(value)}`;

export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const twoDigits = (n: number) => String(n).padStart(2, "0");
export const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

export const channelName: Record<string, string> = { phone: "Phone", whatsapp: "WhatsApp", meeting: "Meeting" };

const month = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: zone });
export const monthName = (value: string) => month.format(asDate(value));
