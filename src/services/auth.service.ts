import { isSupabaseMode } from "@/lib/supabase/config";
import { MockAuthRepository } from "@/services/adapters/mock/auth.repository.mock";
import { SupabaseAuthRepository } from "@/services/adapters/supabase/auth.repository.supabase";
import type { IAuthService } from "@/services/interfaces/auth-service";

let instance: IAuthService | null = null;

export function getAuthService(): IAuthService {
  if (!instance) {
    instance = isSupabaseMode()
      ? new SupabaseAuthRepository()
      : new MockAuthRepository();
  }
  return instance;
}

export function resetAuthServiceInstance(): void {
  instance = null;
}
