import { beforeEach, describe, expect, it } from 'vitest'
import { isCompleted, markCompleted, setCompletionKey } from './completion.js'

function fakeStorage() {
  const data = new Map()
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, String(value)) }, data }
}

describe('completion', () => {
  beforeEach(() => { globalThis.localStorage = fakeStorage(); setCompletionKey('test.done.v1') })
  it('stores only that the game was completed', () => {
    expect(isCompleted()).toBe(false)
    markCompleted()
    expect(isCompleted()).toBe(true)
    expect([...globalThis.localStorage.data.entries()]).toEqual([['test.done.v1', '1']])
  })
  it('ignores an older save of the step, stars and choice', () => {
    globalThis.localStorage.setItem('curiotell.old.save.v1', JSON.stringify({ stepIndex: 2, stars: 2, choice: 1 }))
    setCompletionKey('curiotell.new.done.v1')
    expect(isCompleted()).toBe(false)
  })
  it('does nothing when storage is blocked', () => {
    globalThis.localStorage = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
    expect(isCompleted()).toBe(false)
    expect(() => markCompleted()).not.toThrow()
  })
})
