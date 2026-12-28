import { useEffect, useState } from 'react'
import { Bookmark, Check, FolderPlus, Layers, Sparkles, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiRequest } from '../../lib/api'
import type { Collection, ConceptSummary, LessonCard, LibraryOverviewResponse, SaveItemResponse } from '../../types/api'

interface SaveSheetProps {
  lesson: LessonCard | null
  initialConcept?: ConceptSummary | null
  onClose: () => void
  onSaved?: (res: SaveItemResponse) => void
  onNeedAuth: () => void
}

export function SaveSheet({ lesson, initialConcept, onClose, onSaved, onNeedAuth }: SaveSheetProps) {
  const { user } = useAuth()
  const [targetMode, setTargetMode] = useState<'lesson' | string>(
    initialConcept ? initialConcept.id : 'lesson'
  )
  const [takeaway, setTakeaway] = useState('')
  const [collections, setCollections] = useState<Collection[]>([])
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('')
  const [newColName, setNewColName] = useState('')
  const [creatingCol, setCreatingCol] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SaveItemResponse | null>(null)

  useEffect(() => {
    setTargetMode(initialConcept ? initialConcept.id : 'lesson')
    setResult(null)
    setError(null)
    setTakeaway('')
  }, [lesson?.id, initialConcept?.id])

  useEffect(() => {
    if (!user || (!lesson && !initialConcept)) return
    apiRequest<LibraryOverviewResponse>('/library/overview')
      .then((res) => {
        setCollections(res.collections)
        if (res.collections.length > 0 && !selectedCollectionId) {
          setSelectedCollectionId(res.collections[0].id)
        }
      })
      .catch(() => {})
  }, [user, lesson?.id, initialConcept?.id])

  if (!lesson && !initialConcept) return null

  const concepts = lesson?.concepts || (initialConcept ? [initialConcept] : [])

  const handleCreateCollection = async () => {
    if (!newColName.trim()) return
    setCreatingCol(true)
    setError(null)
    try {
      const col = await apiRequest<Collection>('/library/collections', {
        method: 'POST',
        body: JSON.stringify({
          name: newColName.trim(),
          description: '',
          visibility: 'private',
        }),
      })
      setCollections((prev) => [col, ...prev])
      setSelectedCollectionId(col.id)
      setNewColName('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create folder')
    } finally {
      setCreatingCol(false)
    }
  }

  const handleSave = async () => {
    if (!user) {
      onNeedAuth()
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload =
        targetMode === 'lesson' && lesson
          ? {
              lesson_id: lesson.id,
              takeaway,
              note_body: '',
              collection_id: selectedCollectionId || null,
            }
          : {
              concept_id: targetMode,
              takeaway,
              note_body: '',
              collection_id: selectedCollectionId || null,
            }
      const res = await apiRequest<SaveItemResponse>('/library/saved', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setResult(res)
      onSaved?.(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm">
      <div className="sheet-panel max-h-[88vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#1D4ED8] dark:text-[#FACC15]" />
            <h3 className="text-lg font-bold">Save to Notebook</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="icon-btn h-9 w-9">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!user ? (
          <div className="glass-card rounded-2xl p-5 text-center">
            <p className="text-muted text-sm">Sign in to save lessons and folders.</p>
            <button
              type="button"
              onClick={onNeedAuth}
              className="btn-highlighter mt-4 rounded-full px-6 py-2.5 text-sm font-bold"
            >
              Sign In
            </button>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-[#15803D]/30 bg-[#15803D]/12 p-4 text-[#14532D] dark:border-[#4ADE80]/30 dark:bg-[#15803D]/20 dark:text-[#DCFCE7]">
              <Check className="h-5 w-5 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
              <p className="text-base font-bold">Saved to notebook!</p>
            </div>

            {result.suggested_related_concepts.length > 0 && (
              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Related in your library
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {result.suggested_related_concepts.map((rc) => (
                    <span key={rc.id} className="pill-muted rounded-full px-3 py-1 text-xs font-semibold">
                      {rc.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-highlighter w-full rounded-full py-3 text-base font-bold"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {lesson && (
                <button
                  type="button"
                  onClick={() => setTargetMode('lesson')}
                  className={`flex w-full items-center justify-between rounded-2xl border-[1.5px] px-4 py-3 text-left text-sm font-semibold ${
                    targetMode === 'lesson'
                      ? 'border-[#141413] bg-[#FACC15]/25 text-[#141413] dark:border-[#FACC15] dark:bg-[#FACC15]/15 dark:text-[#FACC15]'
                      : 'border-[#D6CFC0] bg-white dark:border-[#2F323C] dark:bg-[#1D1F24]'
                  }`}
                >
                  <span className="line-clamp-1">Lesson: {lesson.title}</span>
                  {targetMode === 'lesson' && <Check className="h-4 w-4 shrink-0" />}
                </button>
              )}

              {concepts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setTargetMode(c.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border-[1.5px] px-4 py-3 text-left text-sm font-semibold ${
                    targetMode === c.id
                      ? 'border-[#141413] bg-[#FACC15]/25 text-[#141413] dark:border-[#FACC15] dark:bg-[#FACC15]/15 dark:text-[#FACC15]'
                      : 'border-[#D6CFC0] bg-white dark:border-[#2F323C] dark:bg-[#1D1F24]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Layers className="h-4 w-4 shrink-0" />
                    {c.title}
                  </span>
                  {targetMode === c.id && <Check className="h-4 w-4 shrink-0" />}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="Quick takeaway (optional)..."
              className="input-field py-2.5 text-sm"
            />

            <div className="space-y-2">
              {collections.length > 0 && (
                <select
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="input-field py-2.5 text-sm"
                >
                  <option value="">No folder</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="New folder name..."
                  className="input-field flex-1 py-2.5 text-sm"
                />
                <button
                  type="button"
                  disabled={!newColName.trim() || creatingCol}
                  onClick={handleCreateCollection}
                  className="pill-muted inline-flex items-center gap-1 rounded-2xl px-4 py-2.5 text-xs font-bold disabled:opacity-40"
                >
                  <FolderPlus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-[#DC2626] dark:text-[#F87171]">{error}</p>}

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="btn-highlighter w-full rounded-full py-3.5 text-base font-bold disabled:opacity-40"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
