import { appendFile, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { Pool } from "pg";
import { v2 as cloudinary } from "cloudinary";

export type AdminMember = { id: string; role: string; name: string; description: string; email?: string; image?: string; imagePublicId?: string };
export type AdminGalleryItem = { id: string; title: string; description: string; category: string; image: string; imagePublicId?: string; ratio: string; at: string };
export type StoryPost = { id: string; slug: string; title: string; excerpt: string; body: string; category: string; location: string; author: string; coverImage: string; coverImagePublicId?: string; coverAlt: string; status: "draft" | "published"; createdAt: string; updatedAt: string; publishedAt?: string };
export type AdminAccount = { id: string; username: string; email: string; displayName?: string; salt: string; passwordHash: string; at: string; primary?: boolean };

export const initialMembers: AdminMember[] = [
  { id: "chief", role: "Chief", name: "Sonam Tshering", description: "Guides the club, chairs meetings and oversees approved ride plans." },
  { id: "vice-chief", role: "Vice Chief", name: "Otoko", description: "Supports the Chief and carries out those duties in their absence." },
  { id: "chief-advisor", role: "Chief Advisor", name: "Sailesh", description: "Advises the club on key decisions, direction and the road ahead." },
  { id: "general-secretary", role: "General Secretary", name: "Bhu", description: "Keeps meeting records, correspondence and club administration." },
  { id: "sergeant-at-arms", role: "Sergeant-at-Arms", name: "Giant", description: "Upholds the club's code of conduct and group riding rules." },
  { id: "treasurer", role: "Treasurer", name: "SRK", description: "Maintains records of club funds and transactions." },
  { id: "tail-gunner", role: "Tail Gunner", name: "Pizza", description: "Rides at the rear, watching over the group and assisting riders on the road." },
];
export const defaultGalleryCategories = ["Club", "Rides", "Community", "BRM"];

const dataDir = path.resolve("data");
const cookieName = "bob_admin";
let database: Pool | null = null;
export let sessionSecret = "";
export function configureModels() {
  sessionSecret = process.env.ADMIN_SESSION_SECRET ?? "";
  const connectionString = process.env.DATABASE_URL?.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/i, "$1verify-full");
  database = connectionString ? new Pool({ connectionString, max: 10 }) : null;
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
}

export async function readJson<T>(file: string, fallback: T): Promise<T> {
  if (database) {
    const result = await database.query("SELECT data FROM bob_store WHERE collection = $1", [file]);
    return (result.rows[0]?.data as T | undefined) ?? fallback;
  }
  try { return JSON.parse(await readFile(path.join(dataDir, file), "utf8")) as T; } catch { return fallback; }
}
export async function saveJson(file: string, data: unknown) {
  if (database) {
    await database.query("INSERT INTO bob_store (collection, data) VALUES ($1, $2::jsonb) ON CONFLICT (collection) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()", [file, JSON.stringify(data)]);
    return;
  }
  await mkdir(dataDir, { recursive: true });
  const target = path.join(dataDir, file); const temp = `${target}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(data, null, 2), "utf8"); await rename(temp, target);
}
export async function readLines(file: string): Promise<Record<string, unknown>[]> {
  if (database) {
    const result = await database.query("SELECT data FROM bob_store WHERE collection = $1", [file]);
    return Array.isArray(result.rows[0]?.data) ? result.rows[0].data as Record<string, unknown>[] : [];
  }
  try { return (await readFile(path.join(dataDir, file), "utf8")).split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)); } catch { return []; }
}
export async function appendRecord(file: string, record: Record<string, unknown>) {
  if (database) {
    await database.query("INSERT INTO bob_store (collection, data) VALUES ($1, jsonb_build_array($2::jsonb)) ON CONFLICT (collection) DO UPDATE SET data = bob_store.data || EXCLUDED.data, updated_at = NOW()", [file, JSON.stringify(record)]);
    return;
  }
  await mkdir(dataDir, { recursive: true }); await appendFile(path.join(dataDir, file), JSON.stringify(record) + "\n");
}
export async function saveLines(file: string, rows: Record<string, unknown>[]) {
  if (database) { await saveJson(file, rows); return; }
  await mkdir(dataDir, { recursive: true });
  await writeFile(path.join(dataDir, file), rows.map((row) => JSON.stringify(row)).join("\n") + (rows.length ? "\n" : ""), "utf8");
}
async function migrateLocalFile(file: string, lines = false) {
  if (!database) return;
  const exists = await database.query("SELECT 1 FROM bob_store WHERE collection = $1", [file]);
  if (exists.rowCount) return;
  try {
    const raw = await readFile(path.join(dataDir, file), "utf8");
    const value = lines ? raw.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)) : JSON.parse(raw);
    await database.query("INSERT INTO bob_store (collection, data) VALUES ($1, $2::jsonb) ON CONFLICT (collection) DO NOTHING", [file, JSON.stringify(value)]);
  } catch { /* No local collection exists to migrate. */ }
}
export async function initializeDatabase() {
  if (!database) return;
  await database.query("CREATE TABLE IF NOT EXISTS bob_store (collection TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  for (const file of ["admins.json", "members.json", "club-members.json", "join-requests.json", "gallery.json", "hidden-gallery.json", "gallery-categories.json", "stories.json"]) await migrateLocalFile(file);
  for (const file of ["messages.jsonl", "brm-registrations.jsonl"]) await migrateLocalFile(file, true);
  await database.query("CREATE TABLE IF NOT EXISTS admin_password_resets (token_hash TEXT PRIMARY KEY, admin_id TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  await database.query("CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at TIMESTAMPTZ NOT NULL)");
}
const memoryLimits = new Map<string, { count: number; resetAt: number }>();
/** Adds one to a counter that starts again after its window. One query, so parallel requests cannot slip past. */
export async function bumpLimit(key: string, windowSeconds: number): Promise<{ count: number; secondsLeft: number }> {
  if (database) {
    if (Math.random() < 0.02) await database.query("DELETE FROM rate_limits WHERE reset_at <= NOW()");
    const result = await database.query(`INSERT INTO rate_limits (key, count, reset_at) VALUES ($1, 1, NOW() + $2::int * INTERVAL '1 second')
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
        reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
      RETURNING count, CEIL(EXTRACT(EPOCH FROM reset_at - NOW()))::int AS seconds_left`, [key, windowSeconds]);
    return { count: result.rows[0].count, secondsLeft: result.rows[0].seconds_left };
  }
  const now = Date.now();
  for (const [name, entry] of memoryLimits) if (entry.resetAt <= now) memoryLimits.delete(name);
  const entry = memoryLimits.get(key) ?? { count: 0, resetAt: now + windowSeconds * 1000 };
  entry.count += 1; memoryLimits.set(key, entry);
  return { count: entry.count, secondsLeft: Math.ceil((entry.resetAt - now) / 1000) };
}
export async function clearLimits(keys: string[]) {
  if (database) { await database.query("DELETE FROM rate_limits WHERE key = ANY($1::text[])", [keys]); return; }
  for (const key of keys) memoryLimits.delete(key);
}
export async function savePasswordReset(tokenHash: string, adminId: string, expiresAt: Date) {
  if (database) {
    await database.query("DELETE FROM admin_password_resets WHERE admin_id = $1 OR expires_at <= NOW()", [adminId]);
    await database.query("INSERT INTO admin_password_resets (token_hash, admin_id, expires_at) VALUES ($1, $2, $3)", [tokenHash, adminId, expiresAt]);
    return;
  }
  const records = await readJson<{ tokenHash: string; adminId: string; expiresAt: string }[]>("password-reset-tokens.json", []);
  await saveJson("password-reset-tokens.json", [...records.filter((item) => item.adminId !== adminId && Date.parse(item.expiresAt) > Date.now()), { tokenHash, adminId, expiresAt: expiresAt.toISOString() }]);
}
export async function consumePasswordReset(tokenHash: string): Promise<string | null> {
  if (database) {
    const result = await database.query("DELETE FROM admin_password_resets WHERE token_hash = $1 AND expires_at > NOW() RETURNING admin_id", [tokenHash]);
    return result.rows[0]?.admin_id ?? null;
  }
  const records = await readJson<{ tokenHash: string; adminId: string; expiresAt: string }[]>("password-reset-tokens.json", []);
  const token = records.find((item) => item.tokenHash === tokenHash && Date.parse(item.expiresAt) > Date.now());
  await saveJson("password-reset-tokens.json", records.filter((item) => item.tokenHash !== tokenHash && Date.parse(item.expiresAt) > Date.now()));
  return token?.adminId ?? null;
}
export async function uploadImage(imageData: string, folder: string) {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) throw new Error("Cloudinary is not configured. Add its cloud name, API key and API secret to web/.env.local or the deployment environment.");
  const result = await cloudinary.uploader.upload(imageData, { folder, resource_type: "image" });
  return { url: result.secure_url, publicId: result.public_id };
}
export async function removeCloudinaryImage(publicId?: string) {
  if (!publicId || !process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return;
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}
export function equalSecret(a: string, b: string) {
  const aa = Buffer.from(a); const bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export function signature(payload: string) { return createHmac("sha256", sessionSecret).update(payload).digest("hex"); }
export function adminId(req: Request): string | null {
  if (!sessionSecret) return null;
  const cookie = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!cookie) return null;
  const [id, exp, sig] = decodeURIComponent(cookie).split("."); const payload = `${id}.${exp}`;
  return id && exp && sig && Number(exp) > Date.now() && equalSecret(signature(payload), sig) ? id : null;
}
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const id = adminId(req);
  if (!id) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []);
  if (!admins.some((item) => item.id === id)) { res.status(401).json({ error: "Please sign in as an administrator." }); return; }
  next();
}
export const clean = (value: unknown, max: number, required = true): string | null => {
  if (typeof value !== "string") return required ? null : "";
  const result = value.trim(); return result.length <= max && (!required || result.length > 0) ? result : null;
};

export async function syncPrimaryAdminFromEnv() {
  const username = process.env.ADMIN_USERNAME ?? process.env.ADMIN_EMAIL ?? ""; const email = process.env.ADMIN_EMAIL ?? ""; const password = process.env.ADMIN_PASSWORD ?? "";
  if (!username || !password) { console.warn("Admin primary account is not configured. Set ADMIN_USERNAME or ADMIN_EMAIL and ADMIN_PASSWORD in web/.env.local or the deployment environment."); return; }
  const admins = await readJson<AdminAccount[]>("admins.json", []); const existingPrimary = admins.find((item) => item.primary);
  if (existingPrimary) return;
  const primary = admins[0];
  const salt = primary?.salt ?? randomBytes(16).toString("hex");
  const updated: AdminAccount = { id: primary?.id ?? randomUUID(), username, email, displayName: primary?.displayName ?? username, salt, passwordHash: scryptSync(password, salt, 64).toString("hex"), at: primary?.at ?? new Date().toISOString(), primary: true };
  const next: AdminAccount[] = admins.filter((item) => item.id !== primary?.id).map((item) => ({ ...item, primary: false })); next.unshift(updated);
  const unchanged = primary?.username === updated.username && primary.email === updated.email && primary.passwordHash === updated.passwordHash && primary.primary === true;
  if (!unchanged) await saveJson("admins.json", next);
}

export async function getPublishedStories(): Promise<StoryPost[]> {
  const stories = await readJson<StoryPost[]>("stories.json", []);
  return stories
    .filter((item) => item.status === "published")
    .sort((a, b) => Date.parse(b.publishedAt ?? b.updatedAt) - Date.parse(a.publishedAt ?? a.updatedAt));
}

export async function getPublishedStory(slug: string): Promise<StoryPost | null> {
  const stories = await readJson<StoryPost[]>("stories.json", []);
  return stories.find((item) => item.slug === slug && item.status === "published") ?? null;
}
