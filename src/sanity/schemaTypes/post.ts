import { defineArrayMember, defineField, defineType } from "sanity";

export const postType = defineType({
  name: "post",
  title: "Blog Posts",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "summary",
      title: "Summary",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "publishedAt",
      title: "Published At",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "readingTime",
      title: "Reading Time",
      type: "string",
      description: 'e.g. "6 min read"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tags",
      title: "Tags",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: [
          { title: "Engineering", value: "Engineering" },
          { title: "Architecture", value: "Architecture" },
          { title: "Next.js", value: "Next.js" },
          { title: "Backend", value: "Backend" },
          { title: "Personal", value: "Personal" },
        ],
      },
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "coverSubtitle",
      title: "Cover Card Subtitle",
      type: "string",
      description: "Short uppercase subtitle shown on the hero and hover card.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "body",
      title: "Article Body",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "Section Heading (H2)", value: "h2" },
            { title: "Subheading (H3)", value: "h3" },
            { title: "Quote", value: "blockquote" },
          ],
        }),
        defineArrayMember({
          name: "codeOrFlow",
          title: "Code / Architecture Flow Block",
          type: "object",
          fields: [
            defineField({
              name: "code",
              title: "Code or ASCII Flow",
              type: "text",
              rows: 8,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "diagramCaption",
              title: "Caption",
              type: "string",
            }),
          ],
          preview: {
            select: {
              title: "diagramCaption",
              code: "code",
            },
            prepare({ title, code }) {
              return {
                title: title || "Code / Flow Diagram",
                subtitle: code ? String(code).slice(0, 60) : "",
              };
            },
          },
        }),
      ],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  orderings: [
    {
      title: "Published Date, Newest",
      name: "publishedAtDesc",
      by: [{ field: "publishedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      title: "title",
      publishedAt: "publishedAt",
      coverSubtitle: "coverSubtitle",
    },
    prepare({ title, publishedAt, coverSubtitle }) {
      const dateStr = publishedAt
        ? new Date(publishedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : "";
      return {
        title,
        subtitle: [dateStr, coverSubtitle].filter(Boolean).join(" • "),
      };
    },
  },
});
