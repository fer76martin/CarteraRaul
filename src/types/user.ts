export type UserRole = 'master' | 'advisor';

export interface AppUser {
  id: string;
  username: string;
  password: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}
