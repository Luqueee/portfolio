import release from '../data/tinfra-release.json'

/** Content writes `{{tinfraVersion}}` for the current release; historical pins stay literal. */
export const withRelease = (text: string) => text.replaceAll('{{tinfraVersion}}', release.version)
