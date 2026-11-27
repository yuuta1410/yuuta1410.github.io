import type { FeaturedProjectSelection, Project } from './types';

export function pickFeaturedProjects(
  projects: Project[],
  selection?: FeaturedProjectSelection,
) {
  const published = projects.filter((project) => project.published);
  const pinned = {
    lead: published.find((project) => project.id === selection?.lead),
    left: published.find((project) => project.id === selection?.left),
    right: published.find((project) => project.id === selection?.right),
  };
  let available = published.filter((project) => !Object.values(pinned).includes(project));
  const take = (preferred: (project: Project) => boolean) => {
    const project = available.find(preferred) ?? available[0];
    available = available.filter((candidate) => candidate !== project);
    return project;
  };

  return {
    lead: pinned.lead ?? take((project) => project.category === 'AMV / MMV'),
    left: pinned.left ?? take((project) => project.category === 'Motion Graphics'),
    right: pinned.right ?? take((project) => project.category === 'AMV / MMV'),
  };
}
