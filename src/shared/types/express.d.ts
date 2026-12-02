
export interface AuthenticatedUser {
  userId: string;
  sessionId: string;
  roleId: string;
  roleCode: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
    }
  }
}
