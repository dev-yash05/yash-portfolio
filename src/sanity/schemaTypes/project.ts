import { defineArrayMember, defineField, defineType } from "sanity";

export const projectType = defineType({
  name: "project",
  title: "Projects",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Project Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "name", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tagline",
      title: "Tagline",
      type: "text",
      rows: 2,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: {
        list: [
          { title: "Active", value: "Active" },
          { title: "Live", value: "Live" },
          { title: "Archived", value: "Archived" },
        ],
      },
    }),
    defineField({
      name: "year",
      title: "Year",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: {
        list: [
          { title: "Full Stack", value: "Full Stack" },
          { title: "Backend", value: "Backend" },
          { title: "Frontend", value: "Frontend" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "github",
      title: "GitHub URL",
      type: "url",
    }),
    defineField({
      name: "live",
      title: "Live Demo URL",
      type: "url",
    }),
    defineField({
      name: "technologies",
      title: "Technologies & Tools",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "highlights",
      title: "Highlights",
      type: "array",
      of: [defineArrayMember({ type: "text", rows: 2 })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: "hasArchitecturePlayground",
      title: "Enable Interactive Architecture Playground",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "order",
      title: "Sort Order",
      type: "number",
      description: "Lower numbers appear first.",
      initialValue: 0,
    }),
    defineField({
      name: "overview",
      title: "Case Study Overview",
      type: "object",
      fields: [
        defineField({
          name: "problem",
          title: "The Problem",
          type: "text",
          rows: 3,
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "solution",
          title: "The Engineered Solution",
          type: "text",
          rows: 3,
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "role",
          title: "Role",
          type: "string",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "timeline",
          title: "Timeline",
          type: "string",
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "architecture",
      title: "System Architecture",
      type: "object",
      fields: [
        defineField({
          name: "summary",
          title: "Architecture Summary",
          type: "text",
          rows: 3,
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "asciiFlow",
          title: "ASCII Flow Schematic",
          type: "text",
          rows: 8,
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "nodes",
          title: "Architecture Nodes",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              fields: [
                defineField({
                  name: "layer",
                  title: "Layer",
                  type: "string",
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: "component",
                  title: "Component",
                  type: "string",
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: "description",
                  title: "Description",
                  type: "text",
                  rows: 2,
                  validation: (rule) => rule.required(),
                }),
              ],
            }),
          ],
          validation: (rule) => rule.required().min(1),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "decisions",
      title: "Key Engineering Decisions & Trade-offs",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({
              name: "title",
              title: "Decision Title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "rationale",
              title: "Rationale",
              type: "text",
              rows: 3,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "tradeoff",
              title: "Trade-off",
              type: "text",
              rows: 3,
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "metricsAndOutcomes",
      title: "Production Outcomes & Metrics",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "retrospective",
      title: "Retrospective",
      type: "object",
      fields: [
        defineField({
          name: "lessonsLearned",
          title: "Lessons Learned",
          type: "text",
          rows: 3,
        }),
        defineField({
          name: "futureRoadmap",
          title: "Future Roadmap",
          type: "array",
          of: [defineArrayMember({ type: "string" })],
        }),
      ],
    }),
  ],
  orderings: [
    {
      title: "Display Order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "category",
      year: "year",
    },
    prepare({ title, subtitle, year }) {
      return {
        title,
        subtitle: [subtitle, year].filter(Boolean).join(" • "),
      };
    },
  },
});
