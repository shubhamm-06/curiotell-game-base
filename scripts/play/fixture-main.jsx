// The check:play fixture page: the same shell as the game, with the fixture game from fixture-game.js.
import { createRoot } from 'react-dom/client'
import { GameShell } from '../../src/kit/GameShell.jsx'
import { MotionProvider } from '../../src/kit/motion-provider.jsx'
import { game } from './fixture-game.js'
import '../../src/index.css'
createRoot(document.getElementById('root')).render(<MotionProvider><GameShell game={game}/></MotionProvider>)
