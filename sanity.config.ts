"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";

export default defineConfig({
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
  },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Portfolio Content")
          .items([
            S.documentTypeListItem("post").title("Blog Posts"),
            S.documentTypeListItem("project").title("Projects"),
            S.documentTypeListItem("experience").title("Experience"),
            S.divider(),
            S.documentTypeListItem("blogComment").title("Blog Comments"),
            S.documentTypeListItem("blogEngagement").title("Blog Engagement"),
          ]),
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});
