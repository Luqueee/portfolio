import tinfra from '../data/tinfra-release.json'

/** Content writes these placeholders for the current release; historical pins stay literal. */
const placeholders = {
  tinfraVersion: tinfra.version,
}

export const withRelease = (text: string) =>
  Object.entries(placeholders).reduce((result, [name, version]) => result.replaceAll(`{{${name}}}`, version), text)
