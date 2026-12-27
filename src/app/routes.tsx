import type { ReactElement } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { SiteLayout } from './site-layout'
import { Home } from '../pages/home'
import { Projects } from '../pages/projects'
import { KenabotArticle } from '../pages/kenabot-article'
import { ProjectArticle } from '../pages/project-article'
import { projects } from '../data/projects'
import { docsPages, posts, type PagePath } from './seo'
import { BlogIndex } from '../pages/blog'
import { BlogArticle } from '../pages/blog-article'
import { DocsArticle } from '../pages/docs-article'
import { NotFound } from '../pages/not-found'

// The browser and prerenderer consume the same page definitions.
export const pageRoutes: { path: PagePath; element: ReactElement }[] = [
  { path: '/', element: <Home /> },
  { path: '/projects', element: <Projects /> },
  { path: '/blog', element: <BlogIndex posts={posts} /> },
  ...posts.map((post) => ({ path: `/blog/${post.slug}` as const, element: <BlogArticle post={post} posts={posts} /> })),
  ...docsPages.map((page) => ({ path: page.path, element: <DocsArticle page={page} pages={docsPages} /> })),
  { path: '/experience/kenabot', element: <KenabotArticle /> },
  ...projects.map((project) => ({ path: project.path, element: <ProjectArticle project={project} /> })),
]

export const routes: RouteObject[] = [
  {
    element: <SiteLayout />,
    children: [...pageRoutes, { path: '/docs', element: <Navigate to="/docs/tinfra/" replace /> }, { path: '*', element: <NotFound /> }],
  },
]
