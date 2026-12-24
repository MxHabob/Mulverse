import { projects as companyProjects } from "../../projects";
import type { Project } from "./types";

const projects: Project[] = companyProjects.map((project) => ({
  slug: project.id,
  title: `${project.title} — ${project.category}`,
  client: project.company,
  year: "",
  category: project.category,
  summary: project.summary,
  image: project.image,
  url: project.liveLink ?? "",
}));

export default projects;
