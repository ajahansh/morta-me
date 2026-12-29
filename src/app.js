import { createSSRApp, h } from 'vue'
import { countries } from './countries'
import { findPage } from './pages'
import CalculatorPage from './pages/CalculatorPage.vue'
import ContactPage from './pages/ContactPage.vue'
import GuidePage from './pages/GuidePage.vue'
import HomePage from './pages/HomePage.vue'
import NewsPage from './pages/NewsPage.vue'
import NotFound from './pages/NotFound.vue'
import './style.css' // Tailwind

const views = { home: HomePage, calculator: CalculatorPage, news: NewsPage, guide: GuidePage, contact: ContactPage }

/** The same app runs during the build and in the browser. */
export async function createPage(path) {
    const page = findPage(path)
    const app = createSSRApp({ render: () => (page ? h(views[page.view], { page }) : h(NotFound)) })
    if (page?.country) app.provide('country', (await countries.find((c) => c.id === page.country).load()).default)
    return app
}
