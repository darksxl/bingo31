import "server-only";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "./supabase";

const COOKIE = "bingo_admin";
const COOKIE_VAL = "ok";

export function isAdminPinConfigured(): boolean {
  return Boolean(process.env.ADMIN_PIN);
}

export async function verifyPin(pin: string): Promise<boolean> {
  const expected = process.env.ADMIN_PIN;
  if (!expected) return false;
  return pin.trim() === expected;
}

export async function setAdminSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, COOKIE_VAL, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12, // 12h
  });
}

export async function clearAdminSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function isAdminAuthed(): Promise<boolean> {
  const jar = await cookies();
  const v = jar.get(COOKIE)?.value;
  return v === COOKIE_VAL && Boolean(process.env.ADMIN_PIN);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdminAuthed())) {
    throw new Error("No autorizado");
  }
}

export function getAdminDb() {
  return getSupabaseAdmin();
}
