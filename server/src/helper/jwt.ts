import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/database.ts";
import type { JwtPayload, UserRole } from "../types/index.ts";

export function signAuthToken(userId: number, role: UserRole): string {
    const options: SignOptions = {
        expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
    };
    return jwt.sign({ sub: userId, role }, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): JwtPayload {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
        typeof decoded !== "object" ||
        decoded === null ||
        typeof decoded.sub !== "number" ||
        (decoded.role !== "owner" && decoded.role !== "staff")
    ) {
        throw new Error("Invalid auth token payload.");
    }
    return {
        sub: decoded.sub,
        role: decoded.role,
    };
}
