import { posts } from 'virtual:blog'
import {
  isPagePath as isSeoPagePath,
  metadataMarkup,
  pageUrl,
  pageMetadata,
  structuredData,
} from '../lib/seo'
import type { PagePath } from '../lib/seo'

export { posts, pageUrl }
export type { PagePath }

export function isPagePath(path: string): path is PagePath {
  return isSeoPagePath(path, posts)
}

export function getPageMetadata(path: PagePath) {
  return pageMetadata(path, posts)
}

export function getStructuredData(path: PagePath) {
  return structuredData(path, posts)
}

export function getMetadataMarkup(path: PagePath) {
  return metadataMarkup(path, posts)
}
