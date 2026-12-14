import { createApp } from 'vue'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import Shell from './Shell.vue'
import { problem } from './state.ts'
import './styles/ui.css'

const app = createApp(Shell)
app.config.errorHandler = problem
app.mount('#app')
