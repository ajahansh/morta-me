import { createPage } from './app'

createPage(window.location.pathname).then((app) => app.mount('#app'))
