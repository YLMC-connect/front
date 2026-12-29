import { create } from "zustand";
import type { Member } from "../types/common";
import type { AuthStatus, LoginNotice } from "../types/auth";

interface AuthState {
  currentUser: Member | null;
  isLoggedIn: boolean;
  status: AuthStatus;
  /** 로그인 화면에 보일 안내(로그인 만료·가입 완료). 없으면 null */
  loginNotice: LoginNotice | null;
  setRestoring: () => void;
  setAuthenticated: (member: Member) => void;
  setAnonymous: (notice?: LoginNotice) => void;
  setUnavailable: () => void;
  updateProfile: (patch: Partial<Member>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: null,
  isLoggedIn: false,
  status: "restoring",
  loginNotice: null,
  setRestoring: () => set({ status: "restoring" }),
  setAuthenticated: (member) =>
    set((state) => ({
      currentUser: {
        ...member,
        // 토큰 재발급 응답에는 승인 상태가 없다. 같은 사람이면 알던 값을 지킨다.
        ...(member.approval === undefined &&
        state.currentUser?.id === member.id &&
        state.currentUser.approval
          ? { approval: state.currentUser.approval }
          : {}),
      },
      isLoggedIn: true,
      status: "authenticated",
      loginNotice: null,
    })),
  setAnonymous: (notice) =>
    set({
      currentUser: null,
      isLoggedIn: false,
      status: "anonymous",
      loginNotice: notice ?? null,
    }),
  setUnavailable: () =>
    set({ currentUser: null, isLoggedIn: false, status: "unavailable" }),
  updateProfile: (patch) =>
    set((state) => ({
      currentUser: state.currentUser
        ? { ...state.currentUser, ...patch }
        : state.currentUser,
    })),
}));
