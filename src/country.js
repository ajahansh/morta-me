import { inject } from 'vue'

/** Everything the current page knows about its country: src/countries/<country>/index.js. */
export const useCountry = () => inject('country')
