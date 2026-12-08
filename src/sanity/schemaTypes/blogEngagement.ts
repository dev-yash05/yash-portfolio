import { defineField, defineType } from "sanity";

export const blogEngagementType = defineType({
  name: "blogEngagement",
  title: "Blog Engagement",
  type: "document",
  fields: [
    defineField({
      name: "slug",
      title: "Post Slug",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "views",
      title: "Views",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: "likes",
      title: "Likes",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.min(0),
    }),
  ],
  preview: {
    select: {
      slug: "slug",
      views: "views",
      likes: "likes",
    },
    prepare({ slug, views = 0, likes = 0 }) {
      return {
        title: slug || "Unknown post",
        subtitle: `${views} views • ${likes} likes`,
      };
    },
  },
});
