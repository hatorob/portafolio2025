import type { ProfileRepository } from "../../../domain/repositories/ProfileRepository";

export class GetProfiles {
  constructor(private profileRepository: ProfileRepository) {}

  async execute() {
    return await this.profileRepository.getAll();
  }
}
