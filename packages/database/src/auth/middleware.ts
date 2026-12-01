import type { IncomingMessage, ServerResponse } from "node:http";
import jwt from "jsonwebtoken";

const validRoles = ["admin", "pemilik", "kepala_gudang"] as const;
export type UserRole = (typeof validRoles)[number];

type AuthClaims = { id: number; role: UserRole };
export interface AuthenticatedRequest extends IncomingMessage {
  auth?: AuthClaims;
}

type Next = () => void;
export type Middleware = (
  request: AuthenticatedRequest,
  response: ServerResponse,
  next: Next,
) => void;

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

function isUserRole(role: unknown): role is UserRole {
  return validRoles.some((validRole) => validRole === role);
}

export const verifyToken: Middleware = (request, response, next) => {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!token) {
    sendJson(response, 401, { error: "Unauthorized" });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    sendJson(response, 500, { error: "JWT_SECRET is not configured" });
    return;
  }

  try {
    const payload = jwt.verify(token, secret);
    if (
      typeof payload === "string" ||
      typeof payload.id !== "number" ||
      !isUserRole(payload.role)
    ) {
      sendJson(response, 401, { error: "Unauthorized" });
      return;
    }

    request.auth = { id: payload.id, role: payload.role };
    next();
  } catch {
    sendJson(response, 401, { error: "Unauthorized" });
  }
};

export function allowRoles(...roles: UserRole[]): Middleware {
  return (request, response, next) => {
    if (!request.auth) {
      sendJson(response, 401, { error: "Unauthorized" });
      return;
    }

    if (!roles.includes(request.auth.role)) {
      sendJson(response, 403, { error: "Forbidden" });
      return;
    }

    next();
  };
}
