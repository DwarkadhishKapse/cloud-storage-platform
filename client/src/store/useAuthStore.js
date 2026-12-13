import { create } from "zustand";
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  updateProfile as updateProfileApi,
} from "../services/auth.service";

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  loading: true,
  sessionError: "",

  register: async (userData) => {
    const response = await registerUser(userData);
    set({ user: response.user, isAuthenticated: true, loading: false, sessionError: "" });
    return response;
  },

  login: async (userData) => {
    const response = await loginUser(userData);

    set({
      user: response.user,
      isAuthenticated: true,
      loading: false,
      sessionError: "",
    });

    return response;
  },

  updateProfile: async (profile) => {
    const response = await updateProfileApi(profile);
    set({ user: response.user });
    return response;
  },

  logout: async () => {
    await logoutUser();

    set({
      user: null,
      isAuthenticated: false,
    });
  },

  checkAuth: async () => {
    set({ loading: true, sessionError: "" });
    try {
      const response = await getCurrentUser();

      set({
        user: response.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (error) {
      set({
        user: null,
        isAuthenticated: false,
        loading: false,
        sessionError: error.response?.status === 401 ? "" : "Could not connect to ClouD. Try again.",
      });
    }
  },
}));

export default useAuthStore;
