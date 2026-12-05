import type { CreateInput, Profile, UpdateInput } from "../entities";

export interface ProfileRepository {
  getAll(): Promise<Profile[]>;
  getById(id: string): Promise<Profile | null>;
  create(data: CreateInput<Profile>): Promise<Profile>;
  update(id: string, data: UpdateInput<Profile>): Promise<Profile>;
  delete(id: string): Promise<void>;
}
