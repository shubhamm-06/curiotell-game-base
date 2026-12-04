import { createRoot } from 'react-dom/client'
import { Preview } from './Preview.jsx'
import { MotionProvider } from '../kit/motion-provider.jsx'
import { game } from '../content.js'
import '../index.css'
document.title = `${game.meta.title} preview`
createRoot(document.getElementById('root')).render(<MotionProvider><Preview/></MotionProvider>)