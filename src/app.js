import { createSSRApp, h } from 'vue'
import { findPage } from './pages'
import CalculatorPage from './pages/CalculatorPage.vue'
import NewsPage from './pages/NewsPage.vue'
import NotFound from './pages/NotFound.vue'
import './style.css' // Tailwind

const views = { calculator: CalculatorPage, news: NewsPage }

/** The same app runs during the build and in the browser. */
export function createPage(path) {
    const page = findPage(path)
    return createSSRApp({ render: () => (page ? h(views[page.view], { page }) : h(NotFound)) })
}
