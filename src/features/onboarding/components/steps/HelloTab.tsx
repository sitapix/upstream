// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useState } from 'react'
import { FiArrowRight, FiCheck, FiChevronDown } from 'react-icons/fi'
import { Button, Modal, showToast } from 'src/components/Elements'
import { Privacy } from 'src/components/Elements/Privacy'
import { BUILD_TARGET } from 'src/config'
import { SUPPORTED_CARDS } from 'src/config/supportedCards'
import { addTopics, topics } from 'src/config/topics'
import { TopicPicker } from 'src/features/settings/components/TopicPicker'
import { selectedSites } from 'src/features/sources/access'
import { requestSites } from 'src/features/sources/permissions'
import { useUserPreferences } from 'src/stores/preferences'
import { createPresets, presetChoices, selectedOptions } from '../../presets'
import type { PresetChoices, SetupDraft } from '../../types'
import { SourcePicker } from '../SourcePicker'

const presets = createPresets(SUPPORTED_CARDS)

function initialPreview(): SetupDraft {
  const { cards, userSelectedTags, occupation } = useUserPreferences.getState()
  const focus = presets.find((role) => role.value === occupation)?.value ?? 'custom'
  return {
    focus,
    picks: {
      [focus]: {
        sources: cards
          .filter((card) => card.type === 'supported' && card.name !== 'ai')
          .map((card) => card.name),
        topics: userSelectedTags.map((tag) => tag.value),
      },
    },
  }
}

export function HelloTab({ editing = false }: { editing?: boolean }) {
  const { setupDraft, saveSetupDraft, completeOnboarding } = useUserPreferences()
  const [initial] = useState<SetupDraft>(() =>
    editing ? initialPreview() : { focus: presets[0].value, picks: {} }
  )
  const [preview, setPreview] = useState(initial)
  const draft = editing ? preview : (setupDraft ?? initial)
  const save = editing ? setPreview : saveSetupDraft
  const focus = presets.find((role) => role.value === draft.focus) ?? presets[0]
  const defaults = presetChoices(focus)
  const picks = draft.picks[focus.value] ?? defaults
  const customized =
    picks.sources.join() !== defaults.sources.join() ||
    picks.topics.join() !== defaults.topics.join()
  const [expanded, setExpanded] = useState(false)
  const [editTopics, setEditTopics] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [opening, setOpening] = useState(false)
  // Include manually added sources when previewing the current preset.
  const current = initial.picks[focus.value]?.sources ?? []
  const options = selectedOptions(SUPPORTED_CARDS, [
    ...focus.sources.map((source) => source.value),
    ...current,
  ])
  const selected = selectedOptions(options, picks.sources)
  const names = selected.map((source) => source.value)
  const tags = selectedOptions(topics, picks.topics)
  const sites = BUILD_TARGET === 'extension' ? selectedSites(selected) : []
  const canOpen = names.length > 0
  const summary = !tags.length
    ? 'No topics selected'
    : tags.length === topics.length
      ? 'All ' + topics.length + ' topics'
      : tags
          .slice(0, 7)
          .map((tag) => tag.label)
          .join(', ') + (tags.length > 7 ? ' +' + (tags.length - 7) : '')

  function update(changes: Partial<PresetChoices>) {
    save({ focus: focus.value, picks: { ...draft.picks, [focus.value]: { ...picks, ...changes } } })
  }

  async function apply() {
    if (!canOpen || opening) return
    setOpening(true)
    try {
      await requestSites(sites)
    } catch (error) {
      // A declined publisher can be enabled from its column later.
      showToast(error instanceof Error ? error.message : 'Some feeds need site access.', 'error')
    }
    if (!editing && useUserPreferences.getState().onboardingCompleted) return
    completeOnboarding(
      { value: focus.value, language: focus.language, tags },
      names.map((name, id) => ({ name, id, type: 'supported' }))
    )
    if (editing) location.hash = '#/'
  }

  return (
    <div className={editing ? 'preset-editor setup-grid' : 'wrap setup-grid'}>
      <div className="hero__text">
        {!editing && (
          <>
            <h1>Set up your new tab</h1>
            <p className="hero__lead">
              Pick a focus. Setup saves your progress. You can change sources and topics anytime.
            </p>
          </>
        )}
        <div role="group" aria-label="Developer focus" className="focus-grid">
          {presets.map((role) => (
            <button
              key={role.value}
              type="button"
              disabled={opening}
              aria-pressed={focus === role}
              onClick={() => {
                setExpanded(role.value === 'custom')
                save({ ...draft, focus: role.value })
              }}>
              <role.icon aria-hidden="true" />
              {role.title}
            </button>
          ))}
        </div>
      </div>
      <div className="hero__media">
        <div className="setup-picker">
          {!editing && (
            <button
              type="button"
              className="setup-summary"
              aria-controls="setup-editor"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}>
              <span>
                <strong>{focus.title}</strong> · {names.length}{' '}
                {names.length === 1 ? 'source' : 'sources'} · {tags.length}{' '}
                {tags.length === 1 ? 'topic' : 'topics'}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-accent">
                {expanded ? 'Done' : 'Edit'}{' '}
                <FiChevronDown className="disclosure-chevron" aria-hidden="true" />
              </span>
            </button>
          )}
          <div id="setup-editor">
            <SourcePicker
              key={focus.value}
              options={options}
              selected={names}
              onChange={(sources) => update({ sources })}
            />
            <div className="setup-topics">
              <div className="flex items-center justify-between gap-3">
                <span>Topics</span>
                <button
                  type="button"
                  className="min-h-9 text-sm font-medium text-accent hover:underline"
                  aria-haspopup="dialog"
                  onClick={() => setEditTopics(true)}>
                  Edit topics
                </button>
              </div>
              <p className="topic-preview">{summary}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="setup-finish">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            className="setup-submit"
            disabled={!canOpen || opening}
            onClick={() => (editing ? setConfirm(true) : void apply())}>
            {editing ? 'Apply preset' : opening ? 'Opening…' : 'Open dashboard'}
            {editing ? <FiCheck aria-hidden="true" /> : <FiArrowRight aria-hidden="true" />}
          </button>
          {customized && (
            <button
              type="button"
              className="min-h-10 text-sm font-medium text-accent hover:underline"
              onClick={() => update(defaults)}>
              Reset preset
            </button>
          )}
        </div>
        <div className="mt-3 text-[0.8125rem] leading-relaxed text-text-secondary">
          {!canOpen
            ? 'Choose at least one feed to continue.'
            : opening && sites.length
              ? 'Check your browser for a site access request. You can decline and allow feeds later.'
              : sites.length
                ? 'Your browser may ask for access to ' +
                  sites.length +
                  (sites.length === 1 ? ' site.' : ' sites.')
                : BUILD_TARGET === 'extension'
                  ? 'Feeds load directly from publishers.'
                  : 'Feeds load from your selected sources.'}{' '}
          {!editing && 'Upstream remembers which stories you open only in this browser. '}
          <Privacy />
        </div>
      </div>
      {editTopics && (
        <Modal
          showModal
          onClose={() => setEditTopics(false)}
          header={{ title: 'Edit topics' }}
          wide>
          <TopicPicker
            tags={tags}
            restoreDraft={(restored) => update({ topics: restored.map((tag) => tag.value) })}
            focus={focus.value}
            onChange={(changes, follow) => {
              const removed = new Set(changes.map((tag) => tag.value))
              update({
                topics: follow
                  ? addTopics(tags, changes).map((tag) => tag.value)
                  : picks.topics.filter((value) => !removed.has(value)),
              })
            }}
          />
          <div className="sticky -bottom-5 -mb-3 flex justify-end bg-card-bg py-3 sm:-bottom-6">
            <button type="button" className="setup-submit" onClick={() => setEditTopics(false)}>
              Done
            </button>
          </div>
        </Modal>
      )}
      {confirm && (
        <Modal
          showModal
          onClose={() => setConfirm(false)}
          header={{ title: 'Apply ' + focus.title + '?' }}>
          <p className="text-sm leading-relaxed text-text-secondary">
            This replaces your built-in sources and topic filters with {names.length}{' '}
            {names.length === 1 ? 'source' : 'sources'} and {tags.length}{' '}
            {tags.length === 1 ? 'topic' : 'topics'}. Your custom feeds, bookmarks and reading
            history stay in place.
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button data-initial-focus disabled={opening} onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <button type="button" className="setup-submit" disabled={opening} onClick={apply}>
              Apply changes
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
