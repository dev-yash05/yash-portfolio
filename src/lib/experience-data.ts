export interface ExperienceItem {
  company: string;
  role: string;
  date: string;
  location: string;
  active?: boolean;
  order?: number;
}

export const EXPERIENCES: ExperienceItem[] = [
  {
    company: "Lanos IT Solutions",
    role: "Full Stack Java Developer Intern",
    date: "Feb 2026 – Present",
    location: "Sagar, India (On-Site)",
    active: true,
    order: 0,
  },
];
