import type { SchemaTypeDefinition } from "sanity";
import { experienceType } from "./experience";
import { projectType } from "./project";
import { postType } from "./post";
import { blogEngagementType } from "./blogEngagement";
import { blogCommentType } from "./blogComment";

export const schemaTypes: SchemaTypeDefinition[] = [
  experienceType,
  projectType,
  postType,
  blogEngagementType,
  blogCommentType,
];
