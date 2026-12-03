import { createRoot } from 'react-dom/client'
import { GameShell } from './kit/GameShell.jsx'
import { game } from './content.js'
import { MotionProvider } from './kit/motion-provider.jsx'
import './index.css'
createRoot(document.getElementById('root')).render(<MotionProvider><GameShell game={game}/></MotionProvider>)
