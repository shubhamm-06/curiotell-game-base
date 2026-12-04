import Coins from '~icons/ph/coins-bold?raw'
import PiggyBank from '~icons/ph/piggy-bank-bold?raw'
import Wallet from '~icons/ph/wallet-bold?raw'
import Bank from '~icons/ph/bank-bold?raw'
import Storefront from '~icons/ph/storefront-bold?raw'
import ShoppingCart from '~icons/ph/shopping-cart-bold?raw'
import ShoppingBag from '~icons/ph/shopping-bag-bold?raw'
import Gift from '~icons/ph/gift-bold?raw'
import HandCoins from '~icons/ph/hand-coins-bold?raw'
import HandHeart from '~icons/ph/hand-heart-bold?raw'
import Handshake from '~icons/ph/handshake-bold?raw'
import Receipt from '~icons/ph/receipt-bold?raw'
import Tag from '~icons/ph/tag-bold?raw'
import Calculator from '~icons/ph/calculator-bold?raw'
import ChartLineUp from '~icons/ph/chart-line-up-bold?raw'
import Target from '~icons/ph/target-bold?raw'
import Lock from '~icons/ph/lock-bold?raw'
import House from '~icons/ph/house-bold?raw'
import Bus from '~icons/ph/bus-bold?raw'
import Pizza from '~icons/ph/pizza-bold?raw'
import BookOpen from '~icons/ph/book-open-bold?raw'
import Star from '~icons/ph/star-bold?raw'
import Trophy from '~icons/ph/trophy-bold?raw'
import Lightbulb from '~icons/ph/lightbulb-bold?raw'
import Check from '~icons/ph/check-bold?raw'
import CheckCircle from '~icons/ph/check-circle-bold?raw'
import X from '~icons/ph/x-bold?raw'
import ArrowRight from '~icons/ph/arrow-right-bold?raw'
import Play from '~icons/ph/play-bold?raw'
import ArrowCounterClockwise from '~icons/ph/arrow-counter-clockwise-bold?raw'
import Swap from '~icons/ph/swap-bold?raw'
import Backpack from '~icons/ph/backpack-bold?raw'
import Ticket from '~icons/ph/ticket-bold?raw'
import Bicycle from '~icons/ph/bicycle-bold?raw'
import Plant from '~icons/ph/plant-bold?raw'
import Scales from '~icons/ph/scales-bold?raw'
import Clock from '~icons/ph/clock-bold?raw'
import Calendar from '~icons/ph/calendar-bold?raw'
import Question from '~icons/ph/question-bold?raw'
import Sparkle from '~icons/ph/sparkle-bold?raw'
import List from '~icons/ph/list-bold?raw'
import { ICON_NAMES } from './icon-names.js'

const registry = {
  coins: Coins, 'piggy-bank': PiggyBank, wallet: Wallet, bank: Bank, storefront: Storefront,
  'shopping-cart': ShoppingCart, 'shopping-bag': ShoppingBag, gift: Gift, 'hand-coins': HandCoins,
  'hand-heart': HandHeart, handshake: Handshake, receipt: Receipt, tag: Tag, calculator: Calculator,
  'chart-line-up': ChartLineUp, target: Target, lock: Lock, house: House, bus: Bus, pizza: Pizza,
  'book-open': BookOpen, star: Star, trophy: Trophy, lightbulb: Lightbulb, check: Check,
  'check-circle': CheckCircle, x: X, 'arrow-right': ArrowRight, play: Play,
  'arrow-counter-clockwise': ArrowCounterClockwise, swap: Swap, backpack: Backpack,
  ticket: Ticket, bicycle: Bicycle, plant: Plant, scales: Scales, clock: Clock,
  calendar: Calendar, question: Question, sparkle: Sparkle, list: List
}

/** @param {{name:string,size?:number,className?:string}} props */
export function Icon({ name, size=24, className='' }) {
  const svg = registry[name]
  return svg ? <span className={`kit-icon ${className}`} style={{ width: size, height: size }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }}/> : null
}

export { ICON_NAMES }
// JSX module; use the .jsx extension so Vite enables the JSX parser.
