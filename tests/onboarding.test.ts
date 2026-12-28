import assert from 'node:assert/strict'
import test from 'node:test'
import { topics } from '../src/config/topics'
import { createPresets } from '../src/features/onboarding/presets'
import { useUserPreferences } from '../src/stores/preferences'

const catalog = [
  'new-source',
  'github',
  'hackernews',
  'freecodecamp',
  'sentry',
  'thisweekinreact',
  'devto',
  'medium',
  'ai',
  'producthunt',
].map((value) => ({ value, label: value, type: 'supported' as const }))

test('Everything includes the entire catalog once and starts without a topic filter', () => {
  const everything = createPresets(catalog).find((preset) => preset.value === 'fullstack')
  assert.ok(everything)
  assert.equal(everything.title, 'Everything')
  const sources = everything.sources.map((source) => source.value)
  assert.deepEqual(sources.slice(0, 5), ['devto', 'github', 'freecodecamp', 'hackernews', 'sentry'])
  assert.deepEqual(sources.sort(), catalog.map((source) => source.value).sort())
  assert.deepEqual(everything.tags, topics)
  assert.equal(everything.language, undefined)
  assert.equal(everything.summary, `All ${topics.length} topics`)
})

test('focused presets keep their ordered sources and topic defaults', () => {
  const general = createPresets(catalog).find((preset) => preset.value === 'other')
  assert.ok(general)
  assert.deepEqual(
    general.sources.map((source) => source.value),
    ['hackernews', 'github', 'freecodecamp', 'devto', 'thisweekinreact']
  )
  assert.equal(general.language, 'webdev')
  assert.equal(general.summary, 'Web dev, Mobile')
})

test('opening a dashboard applies the selected sources and topic defaults in one update', (t) => {
  const store = useUserPreferences
  const preset = createPresets(catalog).find((p) => p.value === 'frontend')!
  const cards = ['devto', 'github'].map((name, id) => ({ name, id, type: 'supported' as const }))
  let updates = 0
  const unsubscribe = store.subscribe(() => updates++)
  t.after(() => {
    unsubscribe()
    store.setState(store.initialState)
  })
  store.getState().completeOnboarding(preset, cards)
  const state = store.getState()
  assert.equal(updates, 1)
  assert.equal(state.onboardingCompleted, true)
  assert.equal(state.occupation, 'frontend')
  assert.deepEqual(state.cards, cards)
  assert.deepEqual(state.userSelectedTags, preset.tags)
  assert.deepEqual(state.cardsSettings, { devto: { language: 'frontend', sortBy: 'published_at' } })
})
