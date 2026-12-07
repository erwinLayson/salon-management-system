import 'express';

export type UserRole = 'owner' | 'receptionist' | 'stylist';

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: UserRole;
  employeeId?: number;
}

declare global {
  // Express Request augmentation requires namespace merging
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
