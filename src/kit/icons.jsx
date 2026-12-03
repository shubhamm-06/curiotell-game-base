import Coins from '~icons/ph/coins-bold'
import PiggyBank from '~icons/ph/piggy-bank-bold'
import Wallet from '~icons/ph/wallet-bold'
import Bank from '~icons/ph/bank-bold'
import Storefront from '~icons/ph/storefront-bold'
import ShoppingCart from '~icons/ph/shopping-cart-bold'
import ShoppingBag from '~icons/ph/shopping-bag-bold'
import Gift from '~icons/ph/gift-bold'
import HandCoins from '~icons/ph/hand-coins-bold'
import HandHeart from '~icons/ph/hand-heart-bold'
import Handshake from '~icons/ph/handshake-bold'
import Receipt from '~icons/ph/receipt-bold'
import Tag from '~icons/ph/tag-bold'
import Calculator from '~icons/ph/calculator-bold'
import ChartLineUp from '~icons/ph/chart-line-up-bold'
import Target from '~icons/ph/target-bold'
import Lock from '~icons/ph/lock-bold'
import House from '~icons/ph/house-bold'
import Bus from '~icons/ph/bus-bold'
import Pizza from '~icons/ph/pizza-bold'
import BookOpen from '~icons/ph/book-open-bold'
import Star from '~icons/ph/star-bold'
import Trophy from '~icons/ph/trophy-bold'
import Lightbulb from '~icons/ph/lightbulb-bold'
import Check from '~icons/ph/check-bold'
import CheckCircle from '~icons/ph/check-circle-bold'
import X from '~icons/ph/x-bold'
import ArrowRight from '~icons/ph/arrow-right-bold'
import Play from '~icons/ph/play-bold'
import ArrowCounterClockwise from '~icons/ph/arrow-counter-clockwise-bold'
import Swap from '~icons/ph/swap-bold'
import Backpack from '~icons/ph/backpack-bold'
import Ticket from '~icons/ph/ticket-bold'
import Bicycle from '~icons/ph/bicycle-bold'
import Plant from '~icons/ph/plant-bold'
import Scales from '~icons/ph/scales-bold'
import Clock from '~icons/ph/clock-bold'
import Calendar from '~icons/ph/calendar-bold'
import Question from '~icons/ph/question-bold'
import Sparkle from '~icons/ph/sparkle-bold'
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
  calendar: Calendar, question: Question, sparkle: Sparkle
}

/** @param {{name:string,size?:number,className?:string}} props */
export function Icon({ name, size=24, className='' }) {
  const Glyph = registry[name]
  return Glyph ? <Glyph width={size} height={size} className={className} aria-hidden="true" focusable="false"/> : null
}

export { ICON_NAMES }
// JSX module; use the .jsx extension so Vite enables the JSX parser.
