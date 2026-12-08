import { createClient } from "next-sanity";
import { BLOG_POSTS, type BlogSection } from "../src/lib/blog-data";
import { PROJECTS_DATA } from "../src/lib/projects-data";
import { EXPERIENCES } from "../src/lib/experience-data";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId || !token) {
  console.error(
    "Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_WRITE_TOKEN in environment.",
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2026-12-01",
  useCdn: false,
  token,
});

function sectionsToPortableText(sections: BlogSection[]) {
  const blocks: Record<string, unknown>[] = [];
  let keyCounter = 0;

  for (const section of sections) {
    blocks.push({
      _type: "block",
      _key: `h2-${keyCounter++}`,
      style: "h2",
      markDefs: [],
      children: [
        {
          _type: "span",
          _key: `span-${keyCounter++}`,
          text: section.heading,
          marks: [],
        },
      ],
    });

    for (const para of section.paragraphs) {
      blocks.push({
        _type: "block",
        _key: `p-${keyCounter++}`,
        style: "normal",
        markDefs: [],
        children: [
          {
            _type: "span",
            _key: `span-${keyCounter++}`,
            text: para,
            marks: [],
          },
        ],
      });
    }

    if (section.codeOrFlow) {
      blocks.push({
        _type: "codeOrFlow",
        _key: `flow-${keyCounter++}`,
        code: section.codeOrFlow,
        diagramCaption: section.diagramCaption,
      });
    }
  }

  return blocks;
}

async function main() {
  console.log("Seeding experiences...");
  for (const [index, exp] of EXPERIENCES.entries()) {
    await client.createOrReplace({
      _id: `experience-${index}`,
      _type: "experience",
      company: exp.company,
      role: exp.role,
      date: exp.date,
      location: exp.location,
      active: Boolean(exp.active),
      order: exp.order ?? index,
    });
  }

  console.log("Seeding projects...");
  for (const [index, project] of PROJECTS_DATA.entries()) {
    await client.createOrReplace({
      _id: `project-${project.slug}`,
      _type: "project",
      name: project.name,
      slug: { _type: "slug", current: project.slug },
      tagline: project.tagline,
      status: project.status,
      year: project.year,
      category: project.category,
      github: project.github,
      live: project.live,
      technologies: project.technologies,
      highlights: project.highlights,
      hasArchitecturePlayground: Boolean(project.hasArchitecturePlayground),
      order: index,
      overview: project.overview,
      architecture: {
        summary: project.architecture.summary,
        asciiFlow: project.architecture.asciiFlow,
        nodes: project.architecture.nodes.map((node, i) => ({
          _key: `node-${i}`,
          ...node,
        })),
      },
      decisions: project.decisions.map((decision, i) => ({
        _key: `decision-${i}`,
        ...decision,
      })),
      metricsAndOutcomes: project.metricsAndOutcomes,
      retrospective: project.retrospective,
    });
  }

  console.log("Seeding blog posts...");
  for (const post of BLOG_POSTS) {
    const parsedDate = new Date(post.publishedAt);
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    await client.createOrReplace({
      _id: `post-${post.slug}`,
      _type: "post",
      title: post.title,
      slug: { _type: "slug", current: post.slug },
      summary: post.summary,
      publishedAt,
      readingTime: post.readingTime,
      tags: post.tags,
      coverSubtitle: post.coverSubtitle,
      body: sectionsToPortableText(post.sections ?? []),
    });
  }

  console.log("Sanity seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
