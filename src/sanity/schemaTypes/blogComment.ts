import { defineField, defineType } from "sanity";

export const blogCommentType = defineType({
  name: "blogComment",
  title: "Blog Comments",
  type: "document",
  fields: [
    defineField({
      name: "postSlug",
      title: "Post Slug",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "authorName",
      title: "Author Name",
      type: "string",
      validation: (rule) => rule.required().min(2).max(60),
    }),
    defineField({
      name: "body",
      title: "Comment",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required().min(2).max(1000),
    }),
    defineField({
      name: "approved",
      title: "Approved (Visible on Blog)",
      type: "boolean",
      initialValue: true,
      description: "Uncheck to hide a wrong or spam comment, or delete this document.",
    }),
    defineField({
      name: "createdAt",
      title: "Created At",
      type: "datetime",
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "deleteHash",
      title: "Self-Delete Token Hash",
      type: "string",
      hidden: true,
      readOnly: true,
    }),
  ],
  orderings: [
    {
      title: "Newest First",
      name: "createdAtDesc",
      by: [{ field: "createdAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      authorName: "authorName",
      postSlug: "postSlug",
      body: "body",
      approved: "approved",
    },
    prepare({ authorName, postSlug, body, approved }) {
      return {
        title: `${approved === false ? "[HIDDEN] " : ""}${authorName} on /blog/${postSlug}`,
        subtitle: body,
      };
    },
  },
});
