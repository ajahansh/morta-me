import { renderToString } from 'vue/server-renderer'
import { createPage } from './app'

export { pageFor, pages, translations, SITE } from './pages'
export const render = async (path) => renderToString(await createPage(path))
