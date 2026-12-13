import asyncHandler from "../utils/asyncHandler.js";
import {
  registerUser,
  loginUser,
  requestPasswordReset,
  resetPassword,
  updateUserProfile,
} from "../services/auth.service.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
};
const sessionCookieOptions = { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 };

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);

  return res
    .status(201)
    .cookie("accessToken", result.token, sessionCookieOptions)
    .json({
      success: true,
      message: result.message,
      user: result.user,
    });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);

  return res
    .status(200)
    .cookie("accessToken", result.token, sessionCookieOptions)
    .json({
      success: true,
      message: result.message,
      user: result.user,
    });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await requestPasswordReset(req.body?.email);

  return res.status(200).json({
    success: true,
    message: "If an account exists for that email, a reset link will be sent.",
  });
});

export const resetUserPassword = asyncHandler(async (req, res) => {
  const result = await resetPassword(req.body?.token, req.body?.password);

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

export const logout = asyncHandler(async (req, res) => {
  return res
    .clearCookie("accessToken", cookieOptions)
    .status(200)
    .json({
      success: true,
      message: "Logout successful.",
    });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user.id, req.body);
  return res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user,
  });
});
