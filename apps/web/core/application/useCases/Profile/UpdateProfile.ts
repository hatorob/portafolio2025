import type { ProfileRepository } from "../../../domain/repositories/ProfileRepository";
import type { Profile, UpdateInput } from "../../../domain/entities";

export class UpdateProfile {
  constructor(private profileRepository: ProfileRepository) {}

  async execute(id: string, data: UpdateInput<Profile>) {
    return await this.profileRepository.update(id, data);
  }
}
