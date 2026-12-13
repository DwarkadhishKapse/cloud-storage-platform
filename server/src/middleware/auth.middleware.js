import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { userProfile } from "../services/auth.service.js";

const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies.accessToken;

  if (!token) {
    throw new ApiError(401, "Unauthorized.");
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new ApiError(401, "Invalid or expired token.");
  }

  const user = await prisma.user.findUnique({
    where: {
      id: decoded.userId,
    },
    select: { ...userProfile, passwordChangedAt: true },
  });

  if (!user) {
    throw new ApiError(401, "User not found.");
  }

  const { passwordChangedAt, ...safeUser } = user;
  if ((decoded.passwordVersion ?? 0) !== (passwordChangedAt?.getTime() ?? 0)) {
    throw new ApiError(401, "Your session has expired. Sign in again.");
  }

  req.user = safeUser;

  next();
});

export default protect;
