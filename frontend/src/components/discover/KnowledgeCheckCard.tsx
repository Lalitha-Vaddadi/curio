import { useState } from 'react'
import { CheckCircle2, HelpCircle, Sparkles, XCircle } from 'lucide-react'
import { apiRequest } from '../../lib/api'
import { useTutor } from '../../context/TutorContext'
import type { Quiz, QuizAttemptResponse } from '../../types/api'

export function KnowledgeCheckCard({
  quiz,
  sourceLessonTitle,
}: {
  quiz: Quiz
  sourceLessonTitle?: string | null
}) {
  const { openTutor } = useTutor()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [startedAt] = useState<number>(() => Date.now())
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizAttemptResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const allAnswered = quiz.questions.every((q) => Boolean(answers[q.id]))

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await apiRequest<QuizAttemptResponse>(`/quizzes/${quiz.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({
          answers,
          response_time_ms: Date.now() - startedAt,
        }),
      })
      setResult(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="glass-card rounded-[24px] p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#141413]/15 bg-[#FACC15] text-[#141413]">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              Quick Check
            </p>
            <h3 className="text-base font-bold">{quiz.title}</h3>
          </div>
        </div>
        {result && (
          <span className="rounded-full border border-[#141413]/15 bg-[#FACC15] px-3 py-1 font-mono text-xs font-extrabold text-[#141413]">
            {result.correct_count}/{result.total_count}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => {
          const fb = result?.feedback.find((f) => f.question_id === q.id)
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[#D6CFC0] bg-[#FAF7F0] p-4 dark:border-[#2F323C] dark:bg-[#141517]"
            >
              <p className="text-base font-semibold leading-snug">
                <span className="font-mono text-sm opacity-60">{idx + 1}. </span>
                {q.prompt}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt
                  let optStyle =
                    'border-[#D6CFC0] bg-white hover:border-[#141413] dark:border-[#2F323C] dark:bg-[#1D1F24] dark:hover:border-white/40'
                  if (fb) {
                    if (opt === fb.correct_answer) {
                      optStyle =
                        'border-[#15803D] bg-[#15803D]/12 text-[#14532D] dark:border-[#4ADE80] dark:bg-[#15803D]/25 dark:text-[#DCFCE7]'
                    } else if (selected && !fb.is_correct) {
                      optStyle =
                        'border-[#DC2626] bg-[#DC2626]/12 text-[#7F1D1D] dark:border-[#F87171] dark:bg-[#DC2626]/25 dark:text-[#FEE2E2]'
                    }
                  } else if (selected) {
                    optStyle =
                      'border-[#141413] bg-[#FACC15]/25 font-bold dark:border-[#FACC15] dark:bg-[#FACC15]/20 dark:text-[#FDE047]'
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-sm font-medium transition ${optStyle}`}
                    >
                      <span>{opt}</span>
                      {fb && opt === fb.correct_answer && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                      )}
                      {fb && selected && !fb.is_correct && (
                        <XCircle className="h-4 w-4 shrink-0 text-[#DC2626] dark:text-[#F87171]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {fb && (
                <div className="mt-3 rounded-xl border border-[#D6CFC0] bg-white p-3 text-sm dark:border-[#2F323C] dark:bg-[#1D1F24]">
                  <p className="font-semibold">{fb.is_correct ? 'Correct!' : fb.explanation}</p>
                  {!fb.is_correct && (
                    <button
                      type="button"
                      onClick={() =>
                        openTutor({
                          lessonId: quiz.lesson_id || undefined,
                          lessonTitle: sourceLessonTitle || quiz.title,
                          conceptId: quiz.concept_id || undefined,
                          wrongAnswer: fb.submitted_answer,
                          initialPrompt: `Why is "${fb.submitted_answer}" incorrect for "${q.prompt}"?`,
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] dark:text-[#FACC15]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Ask AI why
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {error && <p className="mt-2 text-sm text-[#DC2626] dark:text-[#F87171]">{error}</p>}

      {!result && (
        <button
          type="button"
          disabled={!allAnswered || submitting}
          onClick={handleSubmit}
          className="btn-highlighter mt-4 w-full rounded-full py-3 text-sm font-bold disabled:opacity-40"
        >
          {submitting ? 'Checking...' : 'Check Answers'}
        </button>
      )}
    </section>
  )
}
