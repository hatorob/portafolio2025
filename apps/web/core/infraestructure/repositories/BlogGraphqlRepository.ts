import type { Blog } from "../../domain/entities";
import type { BlogListOptions } from "../../domain/filters";
import type { BlogRepository } from "../../domain/repositories/BlogRepository";
import type { GraphqlRequest } from "../graphql/client";
import { blogConfig } from "../graphql/entities";
import { GraphqlRepository } from "../graphql/GraphqlRepository";

export class BlogGraphqlRepository extends GraphqlRepository<Blog, BlogListOptions> implements BlogRepository {
  constructor(request: GraphqlRequest) {
    super(request, blogConfig);
  }
}
