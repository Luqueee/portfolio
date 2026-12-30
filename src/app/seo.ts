import { posts } from 'virtual:blog'
import {
  canonicalPath,
  isPagePath as isSeoPagePath,
  markdownUrl,
  metadataMarkup,
  notFoundMarkup,
  pageUrl,
  pageMetadata,
  pageType,
  structuredData,
} from '../lib/seo'
import type { PagePath } from '../lib/seo'

export { canonicalPath, markdownUrl, notFoundMarkup, posts, pageType, pageUrl }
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
