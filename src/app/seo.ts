import { posts } from 'virtual:blog'
import { docsPages } from 'virtual:docs'
import {
  isPagePath as isSeoPagePath,
  metadataMarkup,
  pageUrl,
  pageMetadata,
  pageType,
  structuredData,
} from '../lib/seo'
import type { PagePath } from '../lib/seo'

export { docsPages, posts, pageType, pageUrl }
export type { PagePath }

export function isPagePath(path: string): path is PagePath {
  return isSeoPagePath(path, posts, docsPages)
}

export function getPageMetadata(path: PagePath) {
  return pageMetadata(path, posts, docsPages)
}

export function getStructuredData(path: PagePath) {
  return structuredData(path, posts, docsPages)
}

export function getMetadataMarkup(path: PagePath) {
  return metadataMarkup(path, posts, docsPages)
}
