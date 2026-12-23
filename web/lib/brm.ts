/** Bhutan Riders Meet dates, in Bhutan time (+06:00). Change them here and the whole site follows. */
export const registrationClosesAt = Date.parse("2027-02-15T00:00:00+06:00"); // the end of 14 February
export const registrationLastDay = "14 February 2027";
export const meetStartsAt = Date.parse("2027-02-21T00:00:00+06:00");
export const meetEndsAt = Date.parse("2027-02-24T00:00:00+06:00"); // the end of 23 February
export const whatsappUrl = "https://wa.me/97517864399";

export const isRegistrationOpen = (now: number) => now < registrationClosesAt;
export const meetPhase = (now: number) => now < meetStartsAt ? "before" as const : now < meetEndsAt ? "live" as const : "over" as const;
