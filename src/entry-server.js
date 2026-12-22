import { renderToString } from 'vue/server-renderer'
import { createPage } from './app'

export { pages, translations, SITE } from './pages'
export const render = (path) => renderToString(createPage(path))
