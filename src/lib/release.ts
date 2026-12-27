import nestlet from '../data/nestlet-release.json'
import tinfra from '../data/tinfra-release.json'

/** Content writes these placeholders for the current release; historical pins stay literal. */
const placeholders = {
  tinfraVersion: tinfra.version,
  nestletSdkVersion: nestlet.sdk,
  nestletHostVersion: nestlet.host,
  nestletEngineVersion: nestlet.engine,
}

export const withRelease = (text: string) =>
  Object.entries(placeholders).reduce((result, [name, version]) => result.replaceAll(`{{${name}}}`, version), text)
