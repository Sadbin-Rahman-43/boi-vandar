/**
 * Zustand auth store — persisted to localStorage so the session survives
 * page reloads. Holds current user, JWT, and derived isAuthenticated flag.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      /**
       * Store user + token after successful login/register.
       * @param {object} user
       * @param {string} token
       */
      login: (user, token) => set({ user, token, isAuthenticated: true }),

      /** Clear auth state (logout, or auto-logout on 401). */
      logout: () => set({ user: null, token: null, isAuthenticated: false }),

      /**
       * Merge partial updates into the current user object
       * (e.g. after profile edit or token balance change).
       * @param {object} data
       */
      updateProfile: (data) => {
        const current = get().user
        if (!current) return
        set({ user: { ...current, ...data } })
      },
    }),
    {
      name: 'boi-vandar-auth', // localStorage key
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
)
