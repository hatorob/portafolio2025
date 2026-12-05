import type { Blog } from "../../domain/entities";
import type { BlogFilter, BlogSortField } from "../../domain/filters";
import type { BlogRepository } from "../../domain/repositories/BlogRepository";
import { blogsSeed } from "../mock/data";
import { MockRepository, contains, hasAnySkill } from "../mock/MockRepository";

export class BlogMockRepository
  extends MockRepository<Blog, BlogFilter, BlogSortField>
  implements BlogRepository
{
  constructor() {
    super(blogsSeed);
  }

  protected matches(b: Blog, f: BlogFilter) {
    return (
      (f.slug === undefined || b.slug === f.slug) &&
      (f.published === undefined || b.published === f.published) &&
      (!f.search || contains(b.title, f.search)) &&
      (!f.skills || hasAnySkill(b.skills, f.skills))
    );
  }
}
