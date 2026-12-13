import { Router } from "express";
import protect from "../middleware/auth.middleware.js";
import {
  register,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  resetUserPassword,
} from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetUserPassword);
router.get("/me", protect, getCurrentUser);

export default router;
