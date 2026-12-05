import type { Profile } from "../../domain/entities";
import type { ProfileRepository } from "../../domain/repositories/ProfileRepository";
import { profilesSeed } from "../mock/data";
import { MockRepository } from "../mock/MockRepository";

export class ProfileMockRepository
  extends MockRepository<Profile, never, never>
  implements ProfileRepository
{
  constructor() {
    super(profilesSeed);
  }

  protected matches() {
    return true;
  }
}
