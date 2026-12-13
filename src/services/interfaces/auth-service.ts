import type { UserProfile } from "@/types/domain";

export type SignUpResult =
  | { status: "signed_in"; user: UserProfile }
  | { status: "confirmation_required"; email: string };

export interface IAuthService {
  getSessionUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signUp(input: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<SignUpResult>;
  signOut(): Promise<void>;
  subscribe(listener: (user: UserProfile | null) => void): () => void;
}
