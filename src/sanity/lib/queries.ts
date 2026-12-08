import { cacheLife, cacheTag } from "next/cache";
import { groq } from "next-sanity";
import { sanityClient } from "./client";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-data";
import { PROJECTS_DATA, type ProjectCaseStudy } from "@/lib/projects-data";
import { EXPERIENCES, type ExperienceItem } from "@/lib/experience-data";

export interface SearchIndexData {
  projects: Pick<ProjectCaseStudy, "slug" | "name" | "category">[];
  posts: Pick<BlogPost, "slug" | "title" | "publishedAt">[];
}

function formatPublishedDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const EXPERIENCES_QUERY = groq`
  *[_type == "experience"] | order(coalesce(order, 999) asc, _createdAt desc) {
    company,
    role,
    date,
    location,
    "active": coalesce(active, false),
    order
  }
`;

const PROJECTS_QUERY = groq`
  *[_type == "project"] | order(coalesce(order, 999) asc, year desc) {
    "slug": slug.current,
    name,
    tagline,
    status,
    year,
    category,
    github,
    live,
    "technologies": coalesce(technologies, []),
    "highlights": coalesce(highlights, []),
    "hasArchitecturePlayground": coalesce(hasArchitecturePlayground, false),
    overview,
    architecture,
    "decisions": coalesce(decisions, []),
    "metricsAndOutcomes": coalesce(metricsAndOutcomes, []),
    retrospective
  }
`;

const PROJECT_BY_SLUG_QUERY = groq`
  *[_type == "project" && slug.current == $slug][0] {
    "slug": slug.current,
    name,
    tagline,
    status,
    year,
    category,
    github,
    live,
    "technologies": coalesce(technologies, []),
    "highlights": coalesce(highlights, []),
    "hasArchitecturePlayground": coalesce(hasArchitecturePlayground, false),
    overview,
    architecture,
    "decisions": coalesce(decisions, []),
    "metricsAndOutcomes": coalesce(metricsAndOutcomes, []),
    retrospective
  }
`;

const PROJECT_SLUGS_QUERY = groq`
  *[_type == "project" && defined(slug.current)]{ "slug": slug.current }
`;

const POSTS_QUERY = groq`
  *[_type == "post"] | order(publishedAt desc) {
    "slug": slug.current,
    title,
    summary,
    publishedAt,
    readingTime,
    "tags": coalesce(tags, []),
    coverSubtitle,
    body
  }
`;

const POST_BY_SLUG_QUERY = groq`
  *[_type == "post" && slug.current == $slug][0] {
    "slug": slug.current,
    title,
    summary,
    publishedAt,
    readingTime,
    "tags": coalesce(tags, []),
    coverSubtitle,
    body
  }
`;

const POST_SLUGS_QUERY = groq`
  *[_type == "post" && defined(slug.current)]{ "slug": slug.current }
`;

const SEARCH_INDEX_QUERY = groq`{
  "projects": *[_type == "project"] | order(coalesce(order, 999) asc) {
    "slug": slug.current,
    name,
    category
  },
  "posts": *[_type == "post"] | order(publishedAt desc) {
    "slug": slug.current,
    title,
    publishedAt
  }
}`;

export async function getExperiences(): Promise<ExperienceItem[]> {
  "use cache";
  cacheLife("days");
  cacheTag("experiences");

  if (!sanityClient) return EXPERIENCES;
  const items = await sanityClient.fetch<ExperienceItem[]>(EXPERIENCES_QUERY);
  return items;
}

export async function getProjects(): Promise<ProjectCaseStudy[]> {
  "use cache";
  cacheLife("days");
  cacheTag("projects");

  if (!sanityClient) return PROJECTS_DATA;
  return sanityClient.fetch<ProjectCaseStudy[]>(PROJECTS_QUERY);
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectCaseStudy | null> {
  "use cache";
  cacheLife("days");
  cacheTag("projects", `project:${slug}`);

  if (!sanityClient) {
    return PROJECTS_DATA.find((p) => p.slug === slug) ?? null;
  }
  return sanityClient.fetch<ProjectCaseStudy | null>(PROJECT_BY_SLUG_QUERY, {
    slug,
  });
}

export async function getProjectSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("days");
  cacheTag("projects");

  if (!sanityClient) {
    return PROJECTS_DATA.map((p) => ({ slug: p.slug }));
  }
  return sanityClient.fetch<{ slug: string }[]>(PROJECT_SLUGS_QUERY);
}

export async function getPosts(): Promise<BlogPost[]> {
  "use cache";
  cacheLife("days");
  cacheTag("blogs");

  if (!sanityClient) return BLOG_POSTS;
  const posts = await sanityClient.fetch<BlogPost[]>(POSTS_QUERY);
  return posts.map((post) => ({
    ...post,
    publishedAt: formatPublishedDate(post.publishedAt),
  }));
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheLife("days");
  cacheTag("blogs", `blog:${slug}`);

  if (!sanityClient) {
    return BLOG_POSTS.find((p) => p.slug === slug) ?? null;
  }
  const post = await sanityClient.fetch<BlogPost | null>(POST_BY_SLUG_QUERY, {
    slug,
  });
  if (!post) return null;
  return {
    ...post,
    publishedAt: formatPublishedDate(post.publishedAt),
  };
}

export async function getPostSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("days");
  cacheTag("blogs");

  if (!sanityClient) {
    return BLOG_POSTS.map((p) => ({ slug: p.slug }));
  }
  return sanityClient.fetch<{ slug: string }[]>(POST_SLUGS_QUERY);
}

export async function getSearchIndex(): Promise<SearchIndexData> {
  "use cache";
  cacheLife("days");
  cacheTag("projects", "blogs");

  if (!sanityClient) {
    return {
      projects: PROJECTS_DATA.map(({ slug, name, category }) => ({
        slug,
        name,
        category,
      })),
      posts: BLOG_POSTS.map(({ slug, title, publishedAt }) => ({
        slug,
        title,
        publishedAt,
      })),
    };
  }

  const data = await sanityClient.fetch<SearchIndexData>(SEARCH_INDEX_QUERY);
  return {
    projects: data.projects ?? [],
    posts: (data.posts ?? []).map((post) => ({
      ...post,
      publishedAt: formatPublishedDate(post.publishedAt),
    })),
  };
}
