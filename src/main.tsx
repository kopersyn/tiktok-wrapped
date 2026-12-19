import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'

const root = createRoot(document.getElementById('root')!)
const show = () => root.render(<StrictMode><App /></StrictMode>)
// Display type is measured letter by letter, which only works once the real font is there.
Promise.race([
  Promise.all([document.fonts.load("900 100px 'Anybody Variable'", 'Wrapped 0123456789'), document.fonts.load("900 100px 'Anybody Variable'", 'ąłż')]),
  new Promise((resolve) => setTimeout(resolve, 3000)),
]).then(show, show)
