import { Router } from "express";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import path from "node:path";
import {
  AdminAccount, AdminGalleryItem, AdminMember, adminId, appendRecord, clean, defaultGalleryCategories,
  equalSecret, initialMembers, readJson, readLines, removeCloudinaryImage, requireAdmin, saveJson, saveLines,
  consumePasswordReset, savePasswordReset, sessionSecret, signature, uploadImage,
} from "../models/store.js";

const cookieName = "bob_admin";
const router = Router();

router.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body ?? {};
  if (!clean(name, 100) || !clean(email, 200) || !/^\S+@\S+\.\S+$/.test(email) || !clean(message, 3000)) {
    res.status(400).json({ error: "Invalid name, email or message" }); return;
  }
  await appendRecord("messages.jsonl", { id: randomUUID(), name: name.trim(), email: email.trim(), message: message.trim(), read: false, at: new Date().toISOString() });
  res.status(201).json({ ok: true });
});

router.post("/api/brm-registration", async (req, res) => {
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
  await appendRecord("brm-registrations.jsonl", { id: randomUUID(), ...fields, read: false, at: new Date().toISOString() });
  res.status(201).json({ ok: true });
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
  const hash = admin ? scryptSync(suppliedPassword, admin.salt, 64).toString("hex") : scryptSync(suppliedPassword, "invalid-admin-salt", 64).toString("hex");
  if (!admin || !equalSecret(hash, admin.passwordHash)) { res.status(401).json({ error: "Incorrect username or password." }); return; }
  const exp = String(Date.now() + 1000 * 60 * 60 * 8);
  const payload = `${admin.id}.${exp}`;
  res.setHeader("Set-Cookie", `${cookieName}=${encodeURIComponent(`${payload}.${signature(payload)}`)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  res.json({ ok: true });
});
const resetAttempts = new Map<string, { count: number; startedAt: number }>();
router.post("/api/admin/password-reset/request", async (req, res) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const attempt = resetAttempts.get(ip);
  if (attempt && now - attempt.startedAt < 15 * 60 * 1000 && attempt.count >= 5) {
    res.status(429).json({ error: "Too many reset requests. Please try again later." }); return;
  }
  if (!attempt || now - attempt.startedAt >= 15 * 60 * 1000) resetAttempts.set(ip, { count: 1, startedAt: now });
  else attempt.count += 1;

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.EMAIL_FROM;
  const appUrl = process.env.PUBLIC_APP_URL ?? process.env.WEB_ORIGIN ?? "http://localhost:3000";
  if (!apiKey || !sender) { res.status(503).json({ error: "Password recovery email is not configured yet." }); return; }
  let baseUrl: URL;
  try {
    baseUrl = new URL(appUrl);
    if (!["http:", "https:"].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password) throw new Error("Invalid URL");
  } catch { res.status(503).json({ error: "Password recovery email is not configured yet." }); return; }
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email || email.length > 200 || !/^\S+@\S+\.\S+$/.test(email)) { res.status(400).json({ error: "Enter a valid email address." }); return; }

  const admins = await readJson<AdminAccount[]>("admins.json", []);
  const admin = admins.find((item) => item.email?.toLowerCase() === email);
  if (admin) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await savePasswordReset(tokenHash, admin.id, new Date(now + 30 * 60 * 1000));
    const resetUrl = new URL(`/admin/reset-password?token=${token}`, baseUrl).toString();
    try {
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: sender,
          to: [admin.email],
          subject: "Reset your Band of Brothers admin password",
          text: `A password reset was requested for your Club Administration account. This link expires in 30 minutes and can only be used once:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
          html: `<p>A password reset was requested for your Club Administration account.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in 30 minutes and can only be used once. If you did not request this, you can ignore this email.</p>`,
        }),
      });
      if (!sent.ok) throw new Error(`Resend returned ${sent.status}`);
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
  if (admin.primary) {
    let envText: string;
    try { envText = await readFile(".env", "utf8"); }
    catch { res.status(500).json({ error: "The primary password cannot be reset until api/.env is available." }); return; }
    if (/^ADMIN_PASSWORD\s*=/m.test(envText)) envText = envText.replace(/^ADMIN_PASSWORD\s*=.*$/m, () => `ADMIN_PASSWORD=${password}`);
    else envText = `${envText.trimEnd()}\nADMIN_PASSWORD=${password}\n`;
    await writeFile(".env", envText, "utf8");
    process.env.ADMIN_PASSWORD = password;
  }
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
  if (account.primary) {
    let envText: string;
    try { envText = await readFile(".env", "utf8"); }
    catch { res.status(500).json({ error: "Primary password changes need api/.env to be available to the API." }); return; }
    if (/^ADMIN_PASSWORD\s*=/m.test(envText)) envText = envText.replace(/^ADMIN_PASSWORD\s*=.*$/m, `ADMIN_PASSWORD=${newPassword}`);
    else envText = `${envText.trimEnd()}\nADMIN_PASSWORD=${newPassword}\n`;
    await writeFile(".env", envText, "utf8");
    process.env.ADMIN_PASSWORD = newPassword;
  }
  admins[index] = { ...account, salt, passwordHash: scryptSync(newPassword, salt, 64).toString("hex") };
  await saveJson("admins.json", admins);
  res.json({ ok: true });
});
router.get("/api/admin/accounts", requireAdmin, async (_req, res) => {
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  res.json(admins.map(({ id, username, email, displayName, at, primary }) => ({ id, username, email, displayName: displayName ?? username, at, primary: Boolean(primary) })));
});
router.post("/api/admin/accounts", requireAdmin, async (req, res) => {
  const username = clean(req.body?.username, 80); const email = clean(req.body?.email, 200); const password = clean(req.body?.password, 200);
  if (!username || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 10) { res.status(400).json({ error: "Enter a username, valid email and password with at least 10 characters." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  if (admins.some((item) => item.username.toLowerCase() === username.toLowerCase() || item.email.toLowerCase() === email.toLowerCase())) { res.status(409).json({ error: "That username or email is already in use." }); return; }
  const salt = randomBytes(16).toString("hex");
  const item: AdminAccount = { id: randomUUID(), username, email, displayName: username, salt, passwordHash: scryptSync(password, salt, 64).toString("hex"), at: new Date().toISOString() };
  admins.push(item); await saveJson("admins.json", admins); res.status(201).json({ id: item.id, username: item.username, email: item.email, displayName: item.displayName, at: item.at });
});
router.delete("/api/admin/accounts/:id", requireAdmin, async (req, res) => {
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
  const [messages, registrations] = await Promise.all([readLines("messages.jsonl"), readLines("brm-registrations.jsonl")]);
  res.json({ unreadMessages: messages.filter((item) => item.read !== true).length, unreadRegistrations: registrations.filter((item) => item.read !== true).length, registrations: registrations.length });
});
router.get("/api/admin/messages", requireAdmin, async (_req, res) => res.json(await readLines("messages.jsonl")));
router.patch("/api/admin/messages/:id/read", requireAdmin, async (req, res) => {
  const rows = await readLines("messages.jsonl"); const found = rows.some((item) => item.id === req.params.id);
  if (!found) { res.status(404).json({ error: "Message not found." }); return; }
  await saveLines("messages.jsonl", rows.map((item) => item.id === req.params.id ? { ...item, read: true } : item));
  res.json({ ok: true });
});
router.get("/api/admin/brm-registrations", requireAdmin, async (_req, res) => res.json(await readLines("brm-registrations.jsonl")));
router.patch("/api/admin/brm-registrations/:id/read", requireAdmin, async (req, res) => {
  const rows = await readLines("brm-registrations.jsonl"); const found = rows.some((item) => item.id === req.params.id);
  if (!found) { res.status(404).json({ error: "Registration not found." }); return; }
  await saveLines("brm-registrations.jsonl", rows.map((item) => item.id === req.params.id ? { ...item, read: true } : item));
  res.json({ ok: true });
});
router.get("/api/admin/members", requireAdmin, async (_req, res) => res.json(await readJson<AdminMember[]>("members.json", initialMembers)));
router.get("/api/public/members", async (_req, res) => res.json(await readJson<AdminMember[]>("members.json", initialMembers)));
router.put("/api/admin/members", requireAdmin, async (req, res) => {
  if (!Array.isArray(req.body?.members) || req.body.members.length > 300) { res.status(400).json({ error: "Invalid member list." }); return; }
  const members: AdminMember[] = [];
  for (const item of req.body.members) {
    const role = clean(item.role, 100); const name = clean(item.name, 100); const description = clean(item.description, 1000); const image = clean(item.image, 1000, false); const imagePublicId = clean(item.imagePublicId, 300, false);
    if (!role || !name || !description || image === null || imagePublicId === null) { res.status(400).json({ error: "Each member needs a role, name and description." }); return; }
    members.push({ id: typeof item.id === "string" ? item.id : randomUUID(), role, name, description, ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) });
  }
  await saveJson("members.json", members); res.json(members);
});
router.post("/api/admin/members", requireAdmin, async (req, res) => {
  const role = clean(req.body?.role, 100); const name = clean(req.body?.name, 100); const description = clean(req.body?.description, 1000); const image = clean(req.body?.image, 1000, false); const imagePublicId = clean(req.body?.imagePublicId, 300, false);
  if (!role || !name || !description || image === null || imagePublicId === null) { res.status(400).json({ error: "Each member needs a role, name and description." }); return; }
  const members = await readJson<AdminMember[]>("members.json", initialMembers);
  const member: AdminMember = { id: randomUUID(), role, name, description, ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) };
  members.push(member); await saveJson("members.json", members); res.status(201).json(member);
});
router.put("/api/admin/members/:id", requireAdmin, async (req, res) => {
  const role = clean(req.body?.role, 100); const name = clean(req.body?.name, 100); const description = clean(req.body?.description, 1000); const image = clean(req.body?.image, 1000, false); const imagePublicId = clean(req.body?.imagePublicId, 300, false);
  if (!role || !name || !description || image === null) { res.status(400).json({ error: "Each member needs a role, name and description." }); return; }
  const members = await readJson<AdminMember[]>("members.json", initialMembers); const index = members.findIndex((item) => item.id === req.params.id);
  if (index < 0) { res.status(404).json({ error: "Member not found." }); return; }
  const oldPublicId = members[index].imagePublicId;
  members[index] = { id: members[index].id, role, name, description, ...(image ? { image } : {}), ...(imagePublicId ? { imagePublicId } : {}) };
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
router.get("/api/admin/gallery", requireAdmin, async (_req, res) => res.json({ items: await readJson<AdminGalleryItem[]>("gallery.json", []), hiddenIds: await readJson<string[]>("hidden-gallery.json", []) }));
router.get("/api/public/gallery", async (_req, res) => res.json({ items: await readJson<AdminGalleryItem[]>("gallery.json", []), hiddenIds: await readJson<string[]>("hidden-gallery.json", []) }));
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
router.delete("/api/admin/gallery/:id", requireAdmin, async (req, res) => {
  const id = req.params.id;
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
