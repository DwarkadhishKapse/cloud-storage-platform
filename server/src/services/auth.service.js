import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import prisma from "../lib/prisma.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";

export const userProfile = {
  id: true, username: true, email: true, firstName: true, lastName: true,
  phoneNumber: true, gender: true, dateOfBirth: true, createdAt: true, updatedAt: true,
};

const validEmail = (email) => typeof email === "string" && email.length <= 254
  && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPassword = (password) => typeof password === "string"
  && password.length >= 8 && Buffer.byteLength(password) <= 72;

export const registerUser = async (userData) => {
  const email = typeof userData?.email === "string" ? userData.email.trim().toLowerCase() : "";
  const password = userData?.password;
  const profile = Object.fromEntries(
    ["username", "firstName", "lastName", "phoneNumber"].map((field) => [
      field, typeof userData?.[field] === "string" ? userData[field].trim() : "",
    ]),
  );

  if (Object.values(profile).some((value) => !value || value.length > 50)) {
    throw new ApiError(400, "Name, username, and phone fields are required and limited to 50 characters.");
  }
  if (!validEmail(email)) throw new ApiError(400, "Enter a valid email address.");
  if (!validPassword(password)) throw new ApiError(400, "Use a password of at least 8 characters and at most 72 bytes.");

  const existingEmail = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingEmail) throw new ApiError(409, "Email already exists.");

  let user;
  try {
    user = await prisma.user.create({
      data: { ...profile, email, password: await bcrypt.hash(password, 10) },
      select: userProfile,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new ApiError(409, "Email, username, or phone number already exists.");
    }
    throw error;
  }

  return {
    message: "User registered successfully.",
    token: generateToken(user.id),
    user,
  };
};

const findAccount = async (email, select) => {
  const exact = await prisma.user.findUnique({ where: { email }, select });
  if (exact) return exact;
  const matches = await prisma.user.findMany({
    where: { email: { equals: email, mode: "insensitive" } },
    select,
    take: 2,
  });
  return matches.length === 1 ? matches[0] : null;
};

export const loginUser = async (userData) => {
  const { email, password } = userData ?? {};
  if (typeof email !== "string" || !email.trim() || email.length > 254
    || typeof password !== "string" || !password || password.length > 1024) {
    throw new ApiError(400, "Email and password are required.");
  }

  const user = await findAccount(email.trim(), {
    ...userProfile, password: true, passwordChangedAt: true,
  });
  if (!user || !await bcrypt.compare(password, user.password)) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const { password: _, passwordChangedAt, ...safeUser } = user;
  return {
    message: "Login successful.",
    token: generateToken(user.id, passwordChangedAt?.getTime()),
    user: safeUser,
  };
};

export const updateUserProfile = async (userId, userData) => {
  if (!userData || typeof userData !== "object" || Array.isArray(userData)) {
    throw new ApiError(400, "Profile details are required.");
  }

  const profile = Object.fromEntries(
    ["firstName", "lastName", "username", "phoneNumber"].map((field) => [
      field, typeof userData[field] === "string" ? userData[field].trim() : "",
    ]),
  );
  if (Object.values(profile).some((value) => !value || value.length > 50)) {
    throw new ApiError(400, "Name, username, and phone fields are required and limited to 50 characters.");
  }

  try {
    return await prisma.user.update({
      where: { id: userId },
      data: profile,
      select: userProfile,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new ApiError(409, "Username or phone number already exists.");
    }
    throw error;
  }
};

const hashResetToken = (token) => createHash("sha256").update(token).digest("hex");
const resetLifetime = 30 * 60 * 1000;

export const requestPasswordReset = async (email) => {
  if (typeof email !== "string" || !validEmail(email.trim())) {
    throw new ApiError(400, "Enter a valid email address.");
  }
  const { RESEND_API_KEY, PASSWORD_RESET_FROM, PASSWORD_RESET_URL } = process.env;
  if (!RESEND_API_KEY || !PASSWORD_RESET_FROM || !PASSWORD_RESET_URL) {
    throw new ApiError(503, "Password reset email is currently unavailable.");
  }

  const user = await findAccount(email.trim(), { id: true, email: true });
  if (!user) return;

  const token = randomBytes(32).toString("hex");
  const passwordResetTokenHash = hashResetToken(token);
  const now = Date.now();
  const link = new URL("/reset-password", PASSWORD_RESET_URL);
  link.hash = new URLSearchParams({ token }).toString();

  const { count } = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [
        { passwordResetExpiresAt: null },
        { passwordResetExpiresAt: { lte: new Date(now + resetLifetime - 5 * 60 * 1000) } },
      ],
    },
    data: { passwordResetTokenHash, passwordResetExpiresAt: new Date(now + resetLifetime) },
  });
  if (!count) return;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: PASSWORD_RESET_FROM,
        to: [user.email],
        subject: "Reset your ClouD password",
        text: "Reset your ClouD password within 30 minutes: " + link.href
          + "\n\nIf you did not request a reset, you can ignore this email.",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Email provider returned HTTP " + response.status);
  } catch (error) {
    console.error("Password reset email failed:", error.message);
    await prisma.user.updateMany({
      where: { id: user.id, passwordResetTokenHash },
      data: { passwordResetTokenHash: null, passwordResetExpiresAt: null },
    });
  }
};

export const resetPassword = async (token, password) => {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "This reset link is invalid or expired.");
  }
  if (!validPassword(password)) throw new ApiError(400, "Use a password of at least 8 characters and at most 72 bytes.");
  const passwordResetTokenHash = hashResetToken(token);
  const account = await prisma.user.findUnique({
    where: { passwordResetTokenHash },
    select: { id: true, passwordResetExpiresAt: true },
  });
  if (!account?.passwordResetExpiresAt || account.passwordResetExpiresAt <= new Date()) {
    throw new ApiError(400, "This reset link is invalid or expired.");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const { count } = await prisma.user.updateMany({
    where: { id: account.id, passwordResetTokenHash, passwordResetExpiresAt: { gt: new Date() } },
    data: {
      password: hashedPassword,
      passwordChangedAt: new Date(),
      passwordResetTokenHash: null,
      passwordResetExpiresAt: null,
    },
  });
  if (!count) throw new ApiError(400, "This reset link is invalid or expired.");
  return { message: "Password updated. Sign in with your new password." };
};
