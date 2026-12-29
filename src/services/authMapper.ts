import { isRecord, readString } from "../lib/parse";
import { ApiError } from "../lib/apiClient";
import type { AuthSession } from "../types/auth";
import type {
  AuthTokenResponse,
  MemberDuplicateResponse,
  MemberMeResponse,
} from "../types/authApi";
import {
  USER_ROLES,
  type Member,
  type MemberApproval,
  type UserRole,
} from "../types/common";

function mapMemberRole(role: string | undefined): UserRole {
  const normalizedRole = role?.trim().toUpperCase();
  return USER_ROLES.includes(normalizedRole as UserRole)
    ? (normalizedRole as UserRole)
    : "USER";
}

/** 서버 `userStatus`: 0 승인대기, 2 승인거부. 그 밖(1 승인, 값이 없는 옛 회원)은 막지 않는다. */
export function mapMemberApproval(userStatus: unknown): MemberApproval {
  if (userStatus === "0") return "pending";
  return userStatus === "2" ? "rejected" : "approved";
}

export function mapMemberFromMe(data: unknown): Member {
  if (!isRecord(data)) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "서버 응답 형식을 확인할 수 없습니다.",
      status: 200,
      data,
    });
  }

  const id = readString(data.id);
  const name = readString(data.userName);
  if (!id || !name) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "서버 응답 형식을 확인할 수 없습니다.",
      status: 200,
      data,
    });
  }

  const dto = data as unknown as MemberMeResponse;
  const department = readString(dto.mokjangName);
  const phone = readString(dto.phone);
  const email = readString(dto.email);

  return {
    id,
    name,
    ...(department ? { department } : {}),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    ...(typeof dto.point === "number" ? { point: dto.point } : {}),
    role: mapMemberRole(readString(dto.role) ?? undefined),
    approval: mapMemberApproval(dto.userStatus),
  };
}

export function mapAuthSession(data: unknown): AuthSession {
  if (!isRecord(data)) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "서버 응답 형식을 확인할 수 없습니다.",
      status: 200,
      data,
    });
  }

  const accessToken = readString(data.accessToken);
  const refreshToken = readString(data.refreshToken);
  const userId = readString(data.userId);
  const userName = readString(data.userName);
  if (!accessToken || !refreshToken || !userId || !userName) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "서버 응답 형식을 확인할 수 없습니다.",
      status: 200,
      data,
    });
  }

  const dto = data as unknown as AuthTokenResponse;
  return {
    accessToken,
    refreshToken,
    member: {
      id: userId,
      name: userName,
      role: mapMemberRole(readString(dto.role) ?? undefined),
    },
  };
}

export function mapMemberAvailability(data: unknown) {
  if (!isRecord(data) || typeof data.available !== "boolean") {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      message: "서버 응답 형식을 확인할 수 없습니다.",
      status: 200,
      data,
    });
  }

  const dto = data as unknown as MemberDuplicateResponse;
  return { available: dto.available };
}
