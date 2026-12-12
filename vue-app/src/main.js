import { createApp } from 'vue'
import Host from './Host.vue'
import Phone from './Phone.vue'
import './style.css'
import './feud.css'
import './game.css'

createApp(location.pathname.startsWith('/join') ? Phone : Host).mount('#app')
