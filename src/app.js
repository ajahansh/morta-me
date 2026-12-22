import { createSSRApp, h } from 'vue'
import { findPage } from './pages'
import CalculatorPage from './pages/CalculatorPage.vue'
import ContactPage from './pages/ContactPage.vue'
import GuidePage from './pages/GuidePage.vue'
import NewsPage from './pages/NewsPage.vue'
import NotFound from './pages/NotFound.vue'
import './style.css' // Tailwind

const views = { calculator: CalculatorPage, news: NewsPage, guide: GuidePage, contact: ContactPage }

/** The same app runs during the build and in the browser. */
export function createPage(path) {
    const page = findPage(path)
    return createSSRApp({ render: () => (page ? h(views[page.view], { page }) : h(NotFound)) })
}
