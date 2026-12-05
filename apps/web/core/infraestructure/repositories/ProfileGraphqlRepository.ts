import type { Profile } from "../../domain/entities";
import type { ProfileRepository } from "../../domain/repositories/ProfileRepository";
import type { GraphqlRequest } from "../graphql/client";
import { profileConfig } from "../graphql/entities";
import { GraphqlRepository } from "../graphql/GraphqlRepository";

export class ProfileGraphqlRepository extends GraphqlRepository<Profile> implements ProfileRepository {
  constructor(request: GraphqlRequest) {
    super(request, profileConfig);
  }
}
