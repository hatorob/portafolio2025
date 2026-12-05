import type { ProfileRepository } from "../../../domain/repositories/ProfileRepository";
import type { Profile, CreateInput } from "../../../domain/entities";

export class CreateProfile {
  constructor(private profileRepository: ProfileRepository) {}

  async execute(data: CreateInput<Profile>) {
    return await this.profileRepository.create(data);
  }
}
