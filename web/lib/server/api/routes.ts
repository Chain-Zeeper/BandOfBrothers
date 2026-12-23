import { Router, type NextFunction, type Request, type Response } from "express";
import { unlink } from "node:fs/promises";
import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import path from "node:path";
import {
  AdminAccount, AdminGalleryItem, AdminMember, StoryPost, adminId, appendRecord, clean, defaultGalleryCategories,
  equalSecret, initialMembers, readJson, readLines, removeCloudinaryImage, requireAdmin, saveJson, saveLines,
  clearLimits, consumePasswordReset, getPublishedStories, getPublishedStory, savePasswordReset, sessionSecret, signature, uploadImage,
} from "./store";
import { isRegistrationOpen, registrationLastDay, whatsappUrl } from "@/lib/brm";
import { botError, day, hour, isBot, limitKey, minute, overLimit, sendTooMany, visitorKey } from "./rateLimit";

const cookieName = "bob_admin";
const router = Router();
let registrationWriteLock: Promise<void> = Promise.resolve();
let joinRequestWriteLock: Promise<void> = Promise.resolve();

type JoinRequest = { id: string; name: string; email: string; phone: string; motorcycle: string; experience: string; bloodGroup: string; reason: string; image?: string; imagePublicId?: string; status: "pending" | "accepted" | "rejected"; at: string; reviewedAt?: string; memberId?: string; emailStatus?: "pending" | "sent" | "failed" };
type ClubMember = { id: string; requestId: string; name: string; email: string; phone: string; motorcycle: string; experience: string; bloodGroup: string; reason: string; image?: string; imagePublicId?: string; joinedAt: string; welcomeEmailStatus?: "pending" | "sent" | "failed" };

function withJoinRequestLock<T>(task: () => Promise<T>): Promise<T> {
  const operation = joinRequestWriteLock.then(task, task);
  joinRequestWriteLock = operation.then(() => undefined, () => undefined);
  return operation;
}

function getEmailSender() {
  const configured = process.env.EMAIL_FROM?.trim() ?? "";
  const formatted = configured.match(/^(.*?)\s*<([^<>]+)>$/);
  const email = formatted ? formatted[2].trim() : configured;
  const name = formatted?.[1].trim() || "Band of Brothers MC Bhutan";
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Set EMAIL_FROM to a valid Brevo sender email, for example Band of Brothers <admin@your-verified-domain.com>.");
  return { email, name };
}

async function sendEmail(to: string, subject: string, text: string, html?: string, signal?: AbortSignal) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error("Brevo email is not configured. Set BREVO_API_KEY in the deployment environment.");
  const sender = getEmailSender();
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", signal, headers: { "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text, ...(html ? { htmlContent: html } : {}) }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail = typeof body.message === "string" ? body.message : typeof body.error === "string" ? body.error : `Brevo returned ${response.status}.`;
    throw new Error(detail);
  }
}

// Leaves out CID, emergency contact and blood group, because email is not a safe place for them.
async function sendRegistrationEmail(rider: { name: string; email: string; motorcycle: string; shirtSize: string; mealPreference: string }) {
  const line = (value: string) => value.replace(/\s+/g, " ");
  const text = `Hello ${line(rider.name)},

Thank you for registering for the Bhutan Riders Meet, 21–23 February 2027 in Panbang. We've received your details.

Motorcycle: ${line(rider.motorcycle)}
T-shirt size: ${line(rider.shirtSize)}
Meal: ${line(rider.mealPreference)}

We'll email you the final schedule, meeting point and fees once they're confirmed.

If anything above is wrong, or you have a question, message us on WhatsApp: ${whatsappUrl}

Band of Brothers MC Bhutan`;
  await sendEmail(rider.email, "We've received your Bhutan Riders Meet registration", text, undefined, AbortSignal.timeout(10_000));
}

function withRegistrationLock<T>(task: () => Promise<T>): Promise<T> {
  const operation = registrationWriteLock.then(task, task);
  registrationWriteLock = operation.then(() => undefined, () => undefined);
  return operation;
}

async function requirePrimaryAdmin(req: Request, res: Response, next: NextFunction) {
  const id = adminId(req);
  if (!id) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const current = admins.find((item) => item.id === id);
  if (!current) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  if (!current.primary) { res.status(403).json({ error: "Only the primary administrator can manage account access." }); return; }
  next();
}

router.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body ?? {};
  if (!clean(name, 100) || !clean(email, 200) || !/^\S+@\S+\.\S+$/.test(email) || !clean(message, 3000)) {
    res.status(400).json({ error: "Invalid name, email or message" }); return;
  }
  if (isBot(req.body)) { res.status(400).json({ error: botError }); return; }
  const wait = await overLimit(visitorKey("contact", req), 10, hour);
  if (wait) { sendTooMany(res, wait, "messages"); return; }
  await appendRecord("messages.jsonl", { id: randomUUID(), name: name.trim(), email: email.trim(), message: message.trim(), read: false, at: new Date().toISOString() });
  res.status(201).json({ ok: true });
});

router.post("/api/join-requests", async (req, res) => {
  const input = req.body ?? {};
  const name = clean(input.name, 100); const email = clean(input.email, 200); const phone = clean(input.phone, 30);
  const motorcycle = clean(input.motorcycle, 120); const experience = clean(input.experience, 120); const reason = clean(input.reason, 3000);
  const bloodGroup = clean(input.bloodGroup, 30); const imageData = input.imageData;
  const phoneKey = (phone ?? "").replace(/\D/g, "");
  const bloodGroups = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Prefer not to say"];
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email) || !phone || phoneKey.length < 7 || phoneKey.length > 15 || !motorcycle || !experience || !bloodGroup || !bloodGroups.includes(bloodGroup) || !reason || (imageData !== undefined && typeof imageData !== "string")) {
    res.status(400).json({ error: "Please complete every field and choose a valid blood group, email address, and phone number." }); return;
  }
  if (typeof imageData === "string" && imageData) {
    const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP profile photo up to 5 MB." }); return; }
  }
  if (isBot(input)) { res.status(400).json({ error: botError }); return; }
  const wait = await overLimit(visitorKey("join", req), 10, hour);
  if (wait) { sendTooMany(res, wait, "membership requests"); return; }
  await withJoinRequestLock(async () => {
    const [requests, members, profiles] = await Promise.all([
      readJson<JoinRequest[]>("join-requests.json", []), readJson<ClubMember[]>("club-members.json", []), readJson<AdminMember[]>("members.json", initialMembers),
    ]);
    const emailKey = email.toLowerCase();
    const duplicate = requests.some((item) => item.email.toLowerCase() === emailKey || item.phone.replace(/\D/g, "") === phoneKey)
      || members.some((item) => item.email.toLowerCase() === emailKey || item.phone.replace(/\D/g, "") === phoneKey)
      || profiles.some((item) => item.email?.toLowerCase() === emailKey);
    if (duplicate) { res.status(409).json({ error: "This email address or phone number has already been used for a membership request or member account." }); return; }
    let image: string | undefined; let imagePublicId: string | undefined;
    if (typeof imageData === "string" && imageData) {
      try { const uploaded = await uploadImage(imageData, "band-of-brothers/members"); image = uploaded.url; imagePublicId = uploaded.publicId; }
      catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Profile photo upload failed." }); return; }
    }
    const request: JoinRequest = { id: randomUUID(), name, email, phone, motorcycle, experience, bloodGroup, reason, ...(image ? { image, imagePublicId } : {}), status: "pending", at: new Date().toISOString() };
    await saveJson("join-requests.json", [...requests, request]);
    res.status(201).json({ ok: true });
  });
});

router.post("/api/brm-registration", async (req, res) => {
  if (!isRegistrationOpen(Date.now())) { res.status(403).json({ error: `Registration for the Bhutan Riders Meet closed at the end of ${registrationLastDay}.` }); return; }
  const input = req.body ?? {};
  const fields = {
    name: clean(input.name, 100), email: clean(input.email, 200), phone: clean(input.phone, 30),
    cidNumber: clean(input.cidNumber, 11), dzongkhag: clean(input.dzongkhag, 80), motorcycle: clean(input.motorcycle, 100),
    emergencyContact: clean(input.emergencyContact, 160), experience: clean(input.experience, 40),
    bloodGroup: clean(input.bloodGroup, 20, false), mealPreference: clean(input.mealPreference, 40),
    shirtSize: clean(input.shirtSize, 10), affiliation: clean(input.affiliation, 120, false), pillion: clean(input.pillion, 3),
  };
  const valid = Object.values(fields).every((value) => value !== null) && /^\S+@\S+\.\S+$/.test(fields.email ?? "")
    && /^\d{11}$/.test(fields.cidNumber ?? "") && (fields.phone ?? "").replace(/\D/g, "").length >= 7
    && ["Yes", "No"].includes(fields.pillion ?? "") && input.bhutaneseRider === "yes" && input.safetyAgreement === "yes" && input.ownRisk === "yes";
  if (!valid) { res.status(400).json({ error: "Please check your details and confirm all three event requirements." }); return; }
  if (isBot(input)) { res.status(400).json({ error: botError }); return; }
  // Generous, because riders on one Wi-Fi or mobile network can share an address.
  const wait = await overLimit(visitorKey("brm", req), 30, hour);
  if (wait) { sendTooMany(res, wait, "registrations"); return; }
  const saved = await withRegistrationLock(async () => {
    const registrations = await readLines("brm-registrations.jsonl");
    const emailKey = (fields.email ?? "").trim().toLowerCase();
    const phoneKey = (fields.phone ?? "").replace(/\D/g, "");
    const alreadyRegistered = registrations.some((item) =>
      (typeof item.email === "string" && item.email.trim().toLowerCase() === emailKey)
      || (typeof item.phone === "string" && item.phone.replace(/\D/g, "") === phoneKey),
    );
    if (alreadyRegistered) {
      res.status(409).json({ error: "This email address or phone number is already registered for the Bhutan Riders Meet." });
      return false;
    }
    await appendRecord("brm-registrations.jsonl", { id: randomUUID(), ...fields, read: false, at: new Date().toISOString() });
    return true;
  });
  if (!saved) return;
  // The registration is already saved, so a failed email must not look like a failed registration.
  let emailSent = false;
  try {
    // Keeps part of Brevo's daily allowance free for password resets, welcomes and announcements.
    if (await overLimit(limitKey("brm-email", "all"), 200, day)) throw new Error("Daily limit of 200 confirmation emails reached.");
    await sendRegistrationEmail({ name: fields.name!, email: fields.email!, motorcycle: fields.motorcycle!, shirtSize: fields.shirtSize!, mealPreference: fields.mealPreference! });
    emailSent = true;
  } catch (error) { console.error("BRM confirmation email failed:", error instanceof Error ? error.message : "Unknown email error."); }
  res.status(201).json({ ok: true, emailSent });
});

router.post("/api/admin/login", async (req, res) => {
  const configuredUser = process.env.ADMIN_USERNAME ?? process.env.ADMIN_EMAIL ?? "";
  const configuredEmail = process.env.ADMIN_EMAIL ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!sessionSecret || !configuredUser || !password) { res.status(503).json({ error: "Admin credentials are not configured on the server." }); return; }
  const identity = typeof req.body?.identity === "string" ? req.body.identity.trim() : "";
  const suppliedPassword = typeof req.body?.password === "string" ? req.body.password : "";
  if (identity.length > 200 || suppliedPassword.length > 200) { res.status(401).json({ error: "Incorrect username or password." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const admin = admins.find((item) => equalSecret(identity.toLowerCase(), item.username.toLowerCase()) || Boolean(item.email && equalSecret(identity.toLowerCase(), item.email.toLowerCase())));
  // Counted before the password is checked, so many guesses sent at once are still limited.
  const visitorLimit = visitorKey("login", req); const accountLimit = limitKey("login-account", admin?.id ?? identity.toLowerCase());
  const wait = await overLimit(visitorLimit, 10, 15 * minute) || await overLimit(accountLimit, 30, 15 * minute);
  if (wait) { sendTooMany(res, wait, "login attempts"); return; }
  const hash = admin ? scryptSync(suppliedPassword, admin.salt, 64).toString("hex") : scryptSync(suppliedPassword, "invalid-admin-salt", 64).toString("hex");
  if (!admin || !equalSecret(hash, admin.passwordHash)) { res.status(401).json({ error: "Incorrect username or password." }); return; }
  await clearLimits([visitorLimit, accountLimit]);
  const exp = String(Date.now() + 1000 * 60 * 60 * 8);
  const payload = `${admin.id}.${exp}`;
  res.setHeader("Set-Cookie", `${cookieName}=${encodeURIComponent(`${payload}.${signature(payload)}`)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  res.json({ ok: true });
});
router.post("/api/admin/password-reset/request", async (req, res) => {
  const now = Date.now();
  const wait = await overLimit(visitorKey("reset", req), 5, 15 * minute);
  if (wait) { sendTooMany(res, wait, "reset requests"); return; }

  const appUrl = process.env.PUBLIC_APP_URL ?? process.env.WEB_ORIGIN ?? "http://localhost:3000";
  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_FROM) { res.status(503).json({ error: "Password recovery email is not configured yet. Set BREVO_API_KEY and EMAIL_FROM in the deployment environment." }); return; }
  let baseUrl: URL;
  try {
    baseUrl = new URL(appUrl);
    if (!["http:", "https:"].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password) throw new Error("Invalid URL");
  } catch { res.status(503).json({ error: "Password recovery email is not configured yet." }); return; }
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email || email.length > 200 || !/^\S+@\S+\.\S+$/.test(email)) { res.status(400).json({ error: "Enter a valid email address." }); return; }

  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const admin = admins.find((item) => item.email?.toLowerCase() === email);
  // Over this limit the reply stays the same, so it does not reveal which emails belong to administrators.
  if (admin && !await overLimit(limitKey("reset-account", admin.id), 5, hour)) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await savePasswordReset(tokenHash, admin.id, new Date(now + 30 * 60 * 1000));
    const resetUrl = new URL(`/admin/reset-password?token=${token}`, baseUrl).toString();
    try {
      await sendEmail(admin.email, "Reset your Band of Brothers admin password", `A password reset was requested for your Club Administration account. This link expires in 30 minutes and can only be used once:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`, `<p>A password reset was requested for your Club Administration account.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in 30 minutes and can only be used once. If you did not request this, you can ignore this email.</p>`);
    } catch (error) {
      await consumePasswordReset(tokenHash);
      console.error("Password reset email could not be sent:", error instanceof Error ? error.message : "Unknown email error");
      res.json({ ok: true, message: "If an administrator account uses that email, a reset link has been sent." }); return;
    }
  }
  res.json({ ok: true, message: "If an administrator account uses that email, a reset link has been sent." });
});
router.post("/api/admin/password-reset/complete", async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const password = req.body?.password;
  const confirmPassword = req.body?.confirmPassword;
  if (!/^[a-f0-9]{64}$/.test(token) || typeof password !== "string" || password.length < 10 || password.length > 200 || password !== password.trim() || /[\r\n]/.test(password) || typeof confirmPassword !== "string") {
    res.status(400).json({ error: "Use a valid reset link and enter a password of at least 10 characters." }); return;
  }
  if (password !== confirmPassword) { res.status(400).json({ error: "The new passwords do not match." }); return; }
  const adminIdFromToken = await consumePasswordReset(createHash("sha256").update(token).digest("hex"));
  if (!adminIdFromToken) { res.status(400).json({ error: "This reset link is invalid or has expired. Request a new one." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const index = admins.findIndex((item) => item.id === adminIdFromToken);
  if (index < 0) { res.status(400).json({ error: "This reset link is no longer valid. Request a new one." }); return; }
  const admin = admins[index];
  const salt = randomBytes(16).toString("hex");
  admins[index] = { ...admin, salt, passwordHash: scryptSync(password, salt, 64).toString("hex") };
  await saveJson("admins.json", admins);
  res.json({ ok: true, message: "Password changed. You can now sign in with your new password." });
});
router.post("/api/admin/logout", (_req, res) => { res.setHeader("Set-Cookie", `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`); res.json({ ok: true }); });
router.get("/api/admin/session", requireAdmin, (_req, res) => res.json({ ok: true }));
router.get("/api/admin/me", requireAdmin, async (req, res) => {
  const id = adminId(req); const admins = await readJson<AdminAccount[]>("admins.json", []); const admin = admins.find((item) => item.id === id);
  if (!admin) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  res.json({ id: admin.id, username: admin.username, email: admin.email, displayName: admin.displayName ?? admin.username, primary: Boolean(admin.primary) });
});
router.put("/api/admin/me", requireAdmin, async (req, res) => {
  const id = adminId(req); const admins = await readJson<AdminAccount[]>("admins.json", []); const index = admins.findIndex((item) => item.id === id);
  if (index < 0) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  const current = admins[index]; const displayName = clean(req.body?.displayName, 100);
  if (!displayName) { res.status(400).json({ error: "Enter a profile name." }); return; }
  if (current.primary) {
    admins[index] = { ...current, displayName };
  } else {
    const username = clean(req.body?.username, 80); const email = clean(req.body?.email, 200); const password = clean(req.body?.password, 200, false);
    if (!username || !email || !/^\S+@\S+\.\S+$/.test(email) || password === null || (password && password.length < 10)) { res.status(400).json({ error: "Enter a username, a valid email, and if changing your password use at least 10 characters." }); return; }
    if (admins.some((item, i) => i !== index && (item.username.toLowerCase() === username.toLowerCase() || item.email.toLowerCase() === email.toLowerCase()))) { res.status(409).json({ error: "That username or email is already in use." }); return; }
    const salt = password ? randomBytes(16).toString("hex") : current.salt;
    admins[index] = { ...current, displayName, username, email, salt, ...(password ? { passwordHash: scryptSync(password, salt, 64).toString("hex") } : {}) };
  }
  await saveJson("admins.json", admins); const updated = admins[index];
  res.json({ id: updated.id, username: updated.username, email: updated.email, displayName: updated.displayName ?? updated.username, primary: Boolean(updated.primary) });
});
router.put("/api/admin/me/password", requireAdmin, async (req, res) => {
  const id = adminId(req); const admins = await readJson<AdminAccount[]>("admins.json", []); const index = admins.findIndex((item) => item.id === id);
  if (index < 0) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  const currentPassword = req.body?.currentPassword;
  const newPassword = req.body?.newPassword;
  const confirmPassword = req.body?.confirmPassword;
  if (typeof currentPassword !== "string" || currentPassword.length > 200 || typeof newPassword !== "string" || newPassword.length < 10 || newPassword.length > 200 || newPassword !== newPassword.trim() || /[\r\n]/.test(newPassword) || typeof confirmPassword !== "string") {
    res.status(400).json({ error: "Enter your current password and a new password of at least 10 characters." }); return;
  }
  const account = admins[index];
  const currentMatches = account.primary
    ? equalSecret(currentPassword, process.env.ADMIN_PASSWORD ?? "")
    : equalSecret(scryptSync(currentPassword, account.salt, 64).toString("hex"), account.passwordHash);
  if (!currentMatches) { res.status(400).json({ error: "Current password is incorrect." }); return; }
  if (newPassword !== confirmPassword) { res.status(400).json({ error: "The new passwords do not match." }); return; }
  const salt = randomBytes(16).toString("hex");
  admins[index] = { ...account, salt, passwordHash: scryptSync(newPassword, salt, 64).toString("hex") };
  await saveJson("admins.json", admins);
  res.json({ ok: true });
});
router.get("/api/admin/accounts", requirePrimaryAdmin, async (_req, res) => {
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  res.json(admins.map(({ id, username, email, displayName, at, primary }) => ({ id, username, email, displayName: displayName ?? username, at, primary: Boolean(primary) })));
});
router.post("/api/admin/accounts", requirePrimaryAdmin, async (req, res) => {
  const username = clean(req.body?.username, 80); const email = clean(req.body?.email, 200); const password = clean(req.body?.password, 200);
  if (!username || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 10) { res.status(400).json({ error: "Enter a username, valid email and password with at least 10 characters." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  if (admins.some((item) => item.username.toLowerCase() === username.toLowerCase() || item.email.toLowerCase() === email.toLowerCase())) { res.status(409).json({ error: "That username or email is already in use." }); return; }
  const salt = randomBytes(16).toString("hex");
  const item: AdminAccount = { id: randomUUID(), username, email, displayName: username, salt, passwordHash: scryptSync(password, salt, 64).toString("hex"), at: new Date().toISOString() };
  admins.push(item); await saveJson("admins.json", admins); res.status(201).json({ id: item.id, username: item.username, email: item.email, displayName: item.displayName, at: item.at });
});
router.delete("/api/admin/accounts/:id", requirePrimaryAdmin, async (req, res) => {
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const target = admins.find((item) => item.id === req.params.id);
  if (target?.primary) { res.status(400).json({ error: "The primary administrator account cannot be removed." }); return; }
  if (req.params.id === adminId(req)) { res.status(400).json({ error: "You cannot remove the account you are signed in with." }); return; }
  if (admins.length <= 1) { res.status(400).json({ error: "At least one administrator account must remain." }); return; }
  const next = admins.filter((item) => item.id !== req.params.id);
  if (next.length === admins.length) { res.status(404).json({ error: "Administrator not found." }); return; }
  await saveJson("admins.json", next); res.json({ ok: true });
});
router.get("/api/admin/summary", requireAdmin, async (_req, res) => {
  const [messages, registrations, members, joinRequests] = await Promise.all([
    readLines("messages.jsonl"), readLines("brm-registrations.jsonl"), readJson<AdminMember[]>("members.json", initialMembers), readJson<JoinRequest[]>("join-requests.json", []),
  ]);
  res.json({ totalMessages: messages.length, unreadMessages: messages.filter((item) => item.read !== true).length, unreadRegistrations: registrations.filter((item) => item.read !== true).length, registrations: registrations.length, pendingJoinRequests: joinRequests.filter((item) => item.status === "pending").length, members: members.length });
});
router.get("/api/admin/messages", requireAdmin, async (_req, res) => res.json(await readLines("messages.jsonl")));
router.patch("/api/admin/messages/:id/read", requireAdmin, async (req, res) => {
  const rows = await readLines("messages.jsonl"); const found = rows.some((item) => item.id === req.params.id);
  if (!found) { res.status(404).json({ error: "Message not found." }); return; }
  await saveLines("messages.jsonl", rows.map((item) => item.id === req.params.id ? { ...item, read: true } : item));
  res.json({ ok: true });
});
router.patch("/api/admin/messages/:id/important", requireAdmin, async (req, res) => {
  if (typeof req.body?.important !== "boolean") { res.status(400).json({ error: "Choose whether this message is important." }); return; }
  const id = String(req.params.id); const rows = await readLines("messages.jsonl"); const found = rows.some((item) => item.id === id);
  if (!found) { res.status(404).json({ error: "Message not found." }); return; }
  await saveLines("messages.jsonl", rows.map((item) => item.id === id ? { ...item, important: req.body.important } : item));
  res.json({ ok: true, important: req.body.important });
});
router.delete("/api/admin/messages/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id); const rows = await readLines("messages.jsonl"); const next = rows.filter((item) => item.id !== id);
  if (next.length === rows.length) { res.status(404).json({ error: "Message not found." }); return; }
  await saveLines("messages.jsonl", next); res.json({ ok: true });
});
router.get("/api/admin/brm-registrations", requireAdmin, async (_req, res) => res.json(await readLines("brm-registrations.jsonl")));
router.patch("/api/admin/brm-registrations/:id/read", requireAdmin, async (req, res) => {
  await withRegistrationLock(async () => {
    const rows = await readLines("brm-registrations.jsonl"); const found = rows.some((item) => item.id === req.params.id);
    if (!found) { res.status(404).json({ error: "Registration not found." }); return; }
    await saveLines("brm-registrations.jsonl", rows.map((item) => item.id === req.params.id ? { ...item, read: true } : item));
    res.json({ ok: true });
  });
});
router.delete("/api/admin/brm-registrations/:id", requireAdmin, async (req, res) => {
  await withRegistrationLock(async () => {
    const rows = await readLines("brm-registrations.jsonl"); const next = rows.filter((item) => item.id !== req.params.id);
    if (next.length === rows.length) { res.status(404).json({ error: "Registration not found." }); return; }
    await saveLines("brm-registrations.jsonl", next); res.json({ ok: true });
  });
});
router.get("/api/admin/join-requests", requireAdmin, async (_req, res) => {
  const pending = await withJoinRequestLock(async () => {
    const allRequests = await readJson<JoinRequest[]>("join-requests.json", []);
    const openRequests = allRequests.filter((item) => item.status === "pending");
    const accepted = allRequests.filter((item) => item.status === "accepted");
    if (openRequests.length !== allRequests.length) {
      const members = await readJson<ClubMember[]>("club-members.json", []);
      const migratedMembers = members.map((member) => {
        const priorRequest = accepted.find((item) => item.memberId === member.id || item.id === member.requestId);
        return priorRequest && !member.welcomeEmailStatus ? { ...member, welcomeEmailStatus: priorRequest.emailStatus ?? "failed" as const } : member;
      });
      if (migratedMembers.some((item, index) => item !== members[index])) await saveJson("club-members.json", migratedMembers);
      await saveJson("join-requests.json", openRequests);
    }
    return openRequests;
  });
  res.json(pending);
});
router.get("/api/admin/club-members", requireAdmin, async (_req, res) => res.json(await readJson<ClubMember[]>("club-members.json", [])));
router.post("/api/admin/join-requests/:id/accept", requireAdmin, async (req, res) => {
  const result = await withJoinRequestLock(async () => {
    const id = String(req.params.id);
    const [requests, members] = await Promise.all([readJson<JoinRequest[]>("join-requests.json", []), readJson<ClubMember[]>("club-members.json", [])]);
    const application = requests.find((item) => item.id === id);
    if (!application) return { error: "Membership request not found.", status: 404 } as const;
    if (application.status !== "pending") return { error: "This membership request has already been reviewed.", status: 409 } as const;
    let member = members.find((item) => item.requestId === application.id);
    if (!member) {
      const emailKey = application.email.toLowerCase(); const phoneKey = application.phone.replace(/\D/g, "");
      if (members.some((item) => item.email.toLowerCase() === emailKey || item.phone.replace(/\D/g, "") === phoneKey)) return { error: "A member with this email or phone number already exists.", status: 409 } as const;
      member = { id: randomUUID(), requestId: application.id, name: application.name, email: application.email, phone: application.phone, motorcycle: application.motorcycle, experience: application.experience, bloodGroup: application.bloodGroup ?? "Prefer not to say", reason: application.reason, ...(application.image ? { image: application.image, imagePublicId: application.imagePublicId } : {}), joinedAt: new Date().toISOString(), welcomeEmailStatus: "pending" };
      await saveJson("club-members.json", [...members, member]);
    }
    await saveJson("join-requests.json", requests.filter((item) => item.id !== id));
    return { application, member } as const;
  });
  if ("error" in result) { res.status(result.status ?? 500).json({ error: result.error }); return; }
  let emailSent = false;
  let emailError = "";
  try {
    await sendEmail(result.member.email, "Welcome to Band of Brothers MC Bhutan", `Hello ${result.member.name},\n\nYour membership request has been accepted. Welcome to Band of Brothers Motorcycle Club Bhutan.\n\nAn administrator will be in touch with the next steps. We look forward to riding together.\n\nBand of Brothers MC Bhutan`);
    emailSent = true;
  } catch (error) { emailError = error instanceof Error ? error.message : "Unknown email error."; console.error("Membership acceptance email failed:", emailError); }
  const members = await readJson<ClubMember[]>("club-members.json", []);
  await saveJson("club-members.json", members.map((item) => item.id === result.member.id ? { ...item, welcomeEmailStatus: emailSent ? "sent" : "failed" } : item));
  res.json({ ok: true, emailSent, ...(emailError ? { emailError } : {}) });
});
router.post("/api/admin/join-requests/:id/reject", requireAdmin, async (req, res) => {
  const result = await withJoinRequestLock(async () => {
    const id = String(req.params.id); const requests = await readJson<JoinRequest[]>("join-requests.json", []);
    const application = requests.find((item) => item.id === id);
    if (!application) return { error: "Membership request not found.", status: 404 } as const;
    if (application.status !== "pending") return { error: "This membership request has already been reviewed.", status: 409 } as const;
    await saveJson("join-requests.json", requests.filter((item) => item.id !== id));
    return { ok: true, imagePublicId: application.imagePublicId } as const;
  });
  if ("error" in result) { res.status(result.status ?? 500).json({ error: result.error }); return; }
  if (result.imagePublicId) await removeCloudinaryImage(result.imagePublicId).catch(() => undefined);
  res.json({ ok: true });
});
router.post("/api/admin/club-members/:id/resend-acceptance", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const members = await readJson<ClubMember[]>("club-members.json", []);
  const member = members.find((item) => item.id === id);
  if (!member) { res.status(404).json({ error: "Club member not found." }); return; }
  try {
    await sendEmail(member.email, "Welcome to Band of Brothers MC Bhutan", `Hello ${member.name},\n\nYour membership request has been accepted. Welcome to Band of Brothers Motorcycle Club Bhutan.\n\nAn administrator will be in touch with the next steps. We look forward to riding together.\n\nBand of Brothers MC Bhutan`);
    await saveJson("club-members.json", members.map((item) => item.id === id ? { ...item, welcomeEmailStatus: "sent" } : item));
    res.json({ ok: true, emailSent: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error.";
    console.error("Membership acceptance email failed:", message);
    res.status(503).json({ error: `The member is saved, but the welcome email failed: ${message}` });
  }
});
router.delete("/api/admin/club-members/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id); const members = await readJson<ClubMember[]>("club-members.json", []);
  const next = members.filter((item) => item.id !== id);
  if (next.length === members.length) { res.status(404).json({ error: "Club member not found." }); return; }
  const removed = members.find((item) => item.id === id);
  await saveJson("club-members.json", next); await removeCloudinaryImage(removed?.imagePublicId).catch(() => undefined); res.json({ ok: true });
});
function announcementRecipients(audience: string, registrations: Record<string, unknown>[], members: { name: string; email?: string }[]) {
  const candidates = [
    ...(audience === "brm" || audience === "both" ? registrations.map((item) => ({ name: typeof item.name === "string" ? item.name : "Rider", email: item.email })) : []),
    ...(audience === "members" || audience === "both" ? members.map((item) => ({ name: item.name, email: item.email })) : []),
  ];
  const seen = new Set<string>();
  return candidates.flatMap((item) => {
    if (typeof item.email !== "string") return [];
    const email = item.email.trim(); const key = email.toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email) || seen.has(key)) return [];
    seen.add(key); return [{ name: item.name, email }];
  });
}
router.get("/api/admin/announcement-recipients", requireAdmin, async (_req, res) => {
  const [registrations, profiles, clubMembers] = await Promise.all([
    readLines("brm-registrations.jsonl"), readJson<AdminMember[]>("members.json", initialMembers), readJson<ClubMember[]>("club-members.json", []),
  ]);
  const members = [...profiles, ...clubMembers];
  res.json({ brm: announcementRecipients("brm", registrations, members).length, members: announcementRecipients("members", registrations, members).length, both: announcementRecipients("both", registrations, members).length });
});
router.post("/api/admin/announcements", requireAdmin, async (req, res) => {
  const subject = clean(req.body?.subject, 160); const message = clean(req.body?.message, 10000); const audience = req.body?.audience;
  if (!subject || /[\r\n]/.test(subject) || !message || !["brm", "members", "both"].includes(audience)) { res.status(400).json({ error: "Choose recipients and enter a subject and message." }); return; }
  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_FROM) { res.status(503).json({ error: "Announcement email is not configured. Set BREVO_API_KEY and EMAIL_FROM in the deployment environment." }); return; }
  const [registrations, profiles, clubMembers] = await Promise.all([
    readLines("brm-registrations.jsonl"), readJson<AdminMember[]>("members.json", initialMembers), readJson<ClubMember[]>("club-members.json", []),
  ]);
  const members = [...profiles, ...clubMembers];
  const recipients = announcementRecipients(audience, registrations, members);
  if (!recipients.length) { res.status(400).json({ error: "There are no valid email addresses in the selected group." }); return; }
  let sent = 0; let failed = 0;
  for (let start = 0; start < recipients.length; start += 5) {
    const batch = recipients.slice(start, start + 5);
    const results = await Promise.all(batch.map(async (recipient) => {
      try {
        await sendEmail(recipient.email, subject, `Hello ${recipient.name},\n\n${message}\n\nBand of Brothers MC Bhutan`);
        return true;
      } catch (error) {
        console.error("Announcement email delivery failed:", error instanceof Error ? error.message : "Unknown email error");
        return false;
      }
    }));
    sent += results.filter(Boolean).length; failed += results.length - results.filter(Boolean).length;
  }
  res.json({ sent, failed, recipientCount: recipients.length });
});
router.get("/api/admin/members", requireAdmin, async (_req, res) => res.json(await readJson<AdminMember[]>("members.json", initialMembers)));
router.get("/api/public/members", async (_req, res) => {
  const members = await readJson<AdminMember[]>("members.json", initialMembers);
  res.json(members.map(({ email: _privateEmail, ...member }) => member));
});
router.put("/api/admin/members", requireAdmin, async (req, res) => {
  if (!Array.isArray(req.body?.members) || req.body.members.length > 300) { res.status(400).json({ error: "Invalid member list." }); return; }
  const members: AdminMember[] = [];
  for (const item of req.body.members) {
    const role = clean(item.role, 100); const name = clean(item.name, 100); const description = clean(item.description, 1000); const email = clean(item.email, 200, false); const image = clean(item.image, 1000, false); const imagePublicId = clean(item.imagePublicId, 300, false);
    if (!role || !name || !description || email === null || (email && !/^\S+@\S+\.\S+$/.test(email)) || image === null || imagePublicId === null) { res.status(400).json({ error: "Each member needs a role, name and description, with a valid email if provided." }); return; }
    members.push({ id: typeof item.id === "string" ? item.id : randomUUID(), role, name, description, ...(email ? { email } : {}), ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) });
  }
  await saveJson("members.json", members); res.json(members);
});
router.post("/api/admin/members", requireAdmin, async (req, res) => {
  const role = clean(req.body?.role, 100); const name = clean(req.body?.name, 100); const description = clean(req.body?.description, 1000); const email = clean(req.body?.email, 200, false); const image = clean(req.body?.image, 1000, false); const imagePublicId = clean(req.body?.imagePublicId, 300, false);
  if (!role || !name || !description || email === null || (email && !/^\S+@\S+\.\S+$/.test(email)) || image === null || imagePublicId === null) { res.status(400).json({ error: "Each member needs a role, name and description, with a valid email if provided." }); return; }
  const members = await readJson<AdminMember[]>("members.json", initialMembers);
  const member: AdminMember = { id: randomUUID(), role, name, description, ...(email ? { email } : {}), ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) };
  members.push(member); await saveJson("members.json", members); res.status(201).json(member);
});
router.put("/api/admin/members/:id", requireAdmin, async (req, res) => {
  const role = clean(req.body?.role, 100); const name = clean(req.body?.name, 100); const description = clean(req.body?.description, 1000); const email = clean(req.body?.email, 200, false); const image = clean(req.body?.image, 1000, false); const imagePublicId = clean(req.body?.imagePublicId, 300, false);
  if (!role || !name || !description || email === null || (email && !/^\S+@\S+\.\S+$/.test(email)) || image === null) { res.status(400).json({ error: "Each member needs a role, name and description, with a valid email if provided." }); return; }
  const members = await readJson<AdminMember[]>("members.json", initialMembers); const index = members.findIndex((item) => item.id === req.params.id);
  if (index < 0) { res.status(404).json({ error: "Member not found." }); return; }
  const oldPublicId = members[index].imagePublicId;
  members[index] = { id: members[index].id, role, name, description, ...(email ? { email } : {}), ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) };
  await saveJson("members.json", members); res.json(members[index]);
  if (oldPublicId && oldPublicId !== imagePublicId) await removeCloudinaryImage(oldPublicId).catch(() => undefined);
});
router.delete("/api/admin/members/:id", requireAdmin, async (req, res) => {
  const members = await readJson<AdminMember[]>("members.json", initialMembers); const removed = members.find((item) => item.id === req.params.id); const next = members.filter((item) => item.id !== req.params.id);
  if (next.length === members.length) { res.status(404).json({ error: "Member not found." }); return; }
  await saveJson("members.json", next); await removeCloudinaryImage(removed?.imagePublicId).catch(() => undefined); res.json({ ok: true });
});
router.post("/api/admin/member-image", requireAdmin, async (req, res) => {
  const imageData = req.body?.imageData;
  if (typeof imageData !== "string") { res.status(400).json({ error: "Choose an image to upload." }); return; }
  const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP image up to 5 MB." }); return; }
  try {
    const uploaded = await uploadImage(imageData, "band-of-brothers/members");
    res.status(201).json({ image: uploaded.url, imagePublicId: uploaded.publicId });
  } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Cloudinary image upload failed." }); }
});
function storySlug(value: unknown, fallbackTitle: string) {
  const raw = typeof value === "string" && value.trim() ? value : fallbackTitle;
  return raw.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}
function storyInput(body: any) {
  return {
    title: clean(body?.title, 160), excerpt: clean(body?.excerpt, 360), body: clean(body?.body, 30000),
    category: clean(body?.category, 40), location: clean(body?.location, 120, false) ?? "",
    author: clean(body?.author, 100) ?? "Band of Brothers MC", coverAlt: clean(body?.coverAlt, 200),
    slug: storySlug(body?.slug, String(body?.title ?? "")), status: body?.status === "published" ? "published" as const : "draft" as const,
  };
}
router.get("/api/admin/stories", requireAdmin, async (_req, res) => res.json(await readJson<StoryPost[]>("stories.json", [])));
router.get("/api/public/stories", async (_req, res) => res.json(await getPublishedStories()));
router.get("/api/public/stories/:slug", async (req, res) => {
  const story = await getPublishedStory(req.params.slug);
  if (!story) { res.status(404).json({ error: "Story not found." }); return; }
  res.json(story);
});
router.post("/api/admin/stories", requireAdmin, async (req, res) => {
  const input = storyInput(req.body); const imageData = req.body?.imageData;
  if (!input.title || !input.slug || !input.excerpt || !input.body || !input.category || !input.coverAlt || typeof imageData !== "string") { res.status(400).json({ error: "Add a title, URL slug, excerpt, story, category, image description and cover photo." }); return; }
  const stories = await readJson<StoryPost[]>("stories.json", []);
  if (stories.some((item) => item.slug === input.slug)) { res.status(409).json({ error: "That story URL is already in use." }); return; }
  const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP cover photo up to 5 MB." }); return; }
  try {
    const uploaded = await uploadImage(imageData, "band-of-brothers/stories"); const now = new Date().toISOString();
    const item: StoryPost = { ...input, title: input.title!, excerpt: input.excerpt!, body: input.body!, category: input.category!, coverAlt: input.coverAlt!, id: randomUUID(), coverImage: uploaded.url, coverImagePublicId: uploaded.publicId, createdAt: now, updatedAt: now, ...(input.status === "published" ? { publishedAt: now } : {}) };
    stories.push(item); await saveJson("stories.json", stories); res.status(201).json(item);
  } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Story cover upload failed." }); }
});
router.put("/api/admin/stories/:id", requireAdmin, async (req, res) => {
  const input = storyInput(req.body); const imageData = req.body?.imageData;
  if (!input.title || !input.slug || !input.excerpt || !input.body || !input.category || !input.coverAlt) { res.status(400).json({ error: "Add a title, URL slug, excerpt, story, category and image description." }); return; }
  const id = String(req.params.id); const stories = await readJson<StoryPost[]>("stories.json", []); const index = stories.findIndex((item) => item.id === id);
  if (index < 0) { res.status(404).json({ error: "Story not found." }); return; }
  if (stories.some((item) => item.id !== id && item.slug === input.slug)) { res.status(409).json({ error: "That story URL is already in use." }); return; }
  let uploaded: { url: string; publicId: string } | undefined;
  if (typeof imageData === "string" && imageData) {
    const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP cover photo up to 5 MB." }); return; }
    try { uploaded = await uploadImage(imageData, "band-of-brothers/stories"); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Story cover upload failed." }); return; }
  }
  const current = stories[index]; const now = new Date().toISOString();
  const updated: StoryPost = { ...current, ...input, title: input.title!, excerpt: input.excerpt!, body: input.body!, category: input.category!, coverAlt: input.coverAlt!, ...(uploaded ? { coverImage: uploaded.url, coverImagePublicId: uploaded.publicId } : {}), updatedAt: now, ...(input.status === "published" ? { publishedAt: current.publishedAt ?? now } : {}) };
  stories[index] = updated; await saveJson("stories.json", stories);
  if (uploaded && current.coverImagePublicId) await removeCloudinaryImage(current.coverImagePublicId).catch(() => undefined);
  res.json(updated);
});
router.delete("/api/admin/stories/:id", requireAdmin, async (req, res) => {
  const stories = await readJson<StoryPost[]>("stories.json", []); const removed = stories.find((item) => item.id === req.params.id);
  if (!removed) { res.status(404).json({ error: "Story not found." }); return; }
  await saveJson("stories.json", stories.filter((item) => item.id !== req.params.id));
  if (removed.coverImagePublicId) await removeCloudinaryImage(removed.coverImagePublicId).catch(() => undefined);
  res.json({ ok: true });
});
router.get("/api/admin/gallery", requireAdmin, async (_req, res) => res.json({ items: await readJson<AdminGalleryItem[]>("gallery.json", []), overrides: await readJson<AdminGalleryItem[]>("gallery-overrides.json", []), hiddenIds: await readJson<string[]>("hidden-gallery.json", []) }));
router.get("/api/public/gallery", async (_req, res) => res.json({ items: await readJson<AdminGalleryItem[]>("gallery.json", []), overrides: await readJson<AdminGalleryItem[]>("gallery-overrides.json", []), hiddenIds: await readJson<string[]>("hidden-gallery.json", []) }));
router.get("/api/admin/categories", requireAdmin, async (_req, res) => res.json(await readJson<string[]>("gallery-categories.json", defaultGalleryCategories)));
router.get("/api/public/categories", async (_req, res) => res.json(await readJson<string[]>("gallery-categories.json", defaultGalleryCategories)));
router.post("/api/admin/categories", requireAdmin, async (req, res) => {
  const name = clean(req.body?.name, 40);
  if (!name || name.length < 2) { res.status(400).json({ error: "Category names must be at least 2 characters." }); return; }
  const categories = await readJson<string[]>("gallery-categories.json", defaultGalleryCategories);
  if (categories.some((item) => item.toLowerCase() === name.toLowerCase())) { res.status(409).json({ error: "That gallery category already exists." }); return; }
  categories.push(name); await saveJson("gallery-categories.json", categories); res.status(201).json({ name });
});
router.post("/api/admin/gallery", requireAdmin, async (req, res) => {
  const title = clean(req.body?.title, 160); const description = clean(req.body?.description, 1200); const category = clean(req.body?.category, 40); const imageData = req.body?.imageData;
  const ratios = ["0.8", "0.9", "1.2", "1.35", "1.4", "1.45", "1.5", "1.55", "1.65"];
  const categories = await readJson<string[]>("gallery-categories.json", defaultGalleryCategories);
  if (!title || !description || !categories.some((item) => item === category) || typeof imageData !== "string") { res.status(400).json({ error: "Add a title, description, valid category and image." }); return; }
  const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP image up to 5 MB." }); return; }
  try {
    const uploaded = await uploadImage(imageData, "band-of-brothers/gallery");
    const items = await readJson<AdminGalleryItem[]>("gallery.json", []);
    const item: AdminGalleryItem = { id: randomUUID(), title, description, category: category!, image: uploaded.url, imagePublicId: uploaded.publicId, ratio: ratios.includes(String(req.body?.ratio)) ? String(req.body.ratio) : "1.4", at: new Date().toISOString() };
    items.push(item); await saveJson("gallery.json", items); res.status(201).json(item);
  } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Cloudinary image upload failed." }); }
});
router.put("/api/admin/gallery/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const title = clean(req.body?.title, 160); const description = clean(req.body?.description, 1200); const category = clean(req.body?.category, 40); const imageData = req.body?.imageData;
  const categories = await readJson<string[]>("gallery-categories.json", defaultGalleryCategories);
  if (!title || !description || !categories.some((item) => item === category)) { res.status(400).json({ error: "Add a title, description and valid category." }); return; }
  const items = await readJson<AdminGalleryItem[]>("gallery.json", []);
  const index = items.findIndex((item) => item.id === id);
  const overrides = await readJson<AdminGalleryItem[]>("gallery-overrides.json", []);
  const overrideIndex = overrides.findIndex((item) => item.id === id);
  if (index < 0 && !id.startsWith("seed-")) { res.status(404).json({ error: "Gallery post not found." }); return; }
  let uploaded: { url: string; publicId: string } | undefined;
  if (typeof imageData === "string" && imageData) {
    const match = imageData.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match || Buffer.byteLength(match[2], "base64") > 5 * 1024 * 1024) { res.status(400).json({ error: "Use a PNG, JPG or WebP image up to 5 MB." }); return; }
    try { uploaded = await uploadImage(imageData, "band-of-brothers/gallery"); }
    catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "Cloudinary image upload failed." }); return; }
  }
  const current = index >= 0 ? items[index] : overrides[overrideIndex];
  const updated: AdminGalleryItem = { ...(current ?? { id, image: "", ratio: String(req.body?.ratio ?? "1.4"), at: new Date().toISOString() }), title, description, category: category!, ...(uploaded ? { image: uploaded.url, imagePublicId: uploaded.publicId } : {}) };
  if (index >= 0) {
    items[index] = updated;
    await saveJson("gallery.json", items);
  } else {
    if (overrideIndex >= 0) overrides[overrideIndex] = updated; else overrides.push(updated);
    await saveJson("gallery-overrides.json", overrides);
  }
  if (uploaded && current?.imagePublicId) await removeCloudinaryImage(current.imagePublicId).catch(() => undefined);
  else if (uploaded && current?.image?.startsWith("/uploads/")) await unlink(path.resolve("../web/public", `.${current.image}`)).catch(() => undefined);
  res.json(updated);
});
router.delete("/api/admin/gallery/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const items = await readJson<AdminGalleryItem[]>("gallery.json", []); const removed = items.find((item) => item.id === id);
  if (removed) {
    await saveJson("gallery.json", items.filter((item) => item.id !== id));
    if (removed.imagePublicId) await removeCloudinaryImage(removed.imagePublicId).catch(() => undefined);
    else if (removed.image.startsWith("/uploads/")) await unlink(path.resolve("../web/public", `.${removed.image}`)).catch(() => undefined);
    res.json({ ok: true }); return;
  }
  if (!id.startsWith("seed-")) { res.status(404).json({ error: "Gallery post not found." }); return; }
  const hiddenIds = await readJson<string[]>("hidden-gallery.json", []);
  if (!hiddenIds.includes(id)) hiddenIds.push(id);
  await saveJson("hidden-gallery.json", hiddenIds); res.json({ ok: true });
});

export default router;
