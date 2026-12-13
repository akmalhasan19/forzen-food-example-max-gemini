import { assertSupabaseConfigIfActive, isSupabaseMode } from "@/lib/supabase/config";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";
import { SupabaseUserRepository } from "@/services/adapters/supabase/user.repository.supabase";
import type { IUserService } from "@/services/interfaces/user-service";

let instance: IUserService | null = null;

export function getUserService(): IUserService {
  if (!instance) {
    assertSupabaseConfigIfActive();
    instance = isSupabaseMode()
      ? new SupabaseUserRepository()
      : new MockUserRepository();
  }
  return instance;
}
