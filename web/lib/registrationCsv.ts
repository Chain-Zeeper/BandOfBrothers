export type RegistrationRow = { name: string; email: string; phone: string; cidNumber: string; dzongkhag: string; motorcycle: string; emergencyContact: string; experience: string; bloodGroup: string; mealPreference: string; shirtSize: string; affiliation: string; pillion: string; at: string };

const columns: [heading: string, value: (row: RegistrationRow) => string][] = [
  ["Name", (row) => row.name],
  ["Phone", (row) => row.phone],
  ["Email", (row) => row.email],
  ["CID", (row) => row.cidNumber],
  ["Dzongkhag", (row) => row.dzongkhag],
  ["Motorcycle", (row) => row.motorcycle],
  ["Emergency contact", (row) => row.emergencyContact],
  ["Blood group", (row) => row.bloodGroup],
  ["Meal", (row) => row.mealPreference],
  ["T-shirt", (row) => row.shirtSize],
  ["Pillion", (row) => row.pillion],
  ["Experience", (row) => row.experience],
  ["Club / affiliation", (row) => row.affiliation],
  ["Registered (Bhutan time)", (row) => new Date(row.at).toLocaleString("en-GB", { timeZone: "Asia/Thimphu" })],
];

function cell(value: string | undefined) {
  let text = value ?? "";
  // Phone and CID numbers stay text, so Excel keeps leading zeros and does not show 1.01E+10.
  if (/^\+?[\d\s()-]{7,}$/.test(text)) text = `="${text}"`;
  // Riders type these values, so never let one run as a spreadsheet formula.
  else if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Rider list sorted by name. The leading BOM makes Excel read it as UTF-8. */
export function registrationsToCsv(rows: RegistrationRow[]) {
  const sorted = [...rows].sort((a, b) => a.name.localeCompare(b.name));
  const lines = [columns.map(([heading]) => cell(heading)), ...sorted.map((row) => columns.map(([, value]) => cell(value(row))))];
  return `\uFEFF${lines.map((line) => line.join(",")).join("\r\n")}\r\n`;
}
