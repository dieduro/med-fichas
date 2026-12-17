export function localIsoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Compares calendar dates as text parts, so time zones cannot shift a birthday.
export function ageOn(dob: string, today: string): number | null {
  const [year, month, day] = dob.split("-").map(Number);
  const [thisYear, thisMonth, thisDay] = today.split("-").map(Number);

  if (!year || !month || !day) return null;
  const age =
    thisYear - year - (thisMonth < month || (thisMonth === month && thisDay < day) ? 1 : 0);

  return age >= 0 ? age : null;
}
