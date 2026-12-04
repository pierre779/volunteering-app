// TODO: Comment all code

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './stylesheets/opportunities.css'

export const API_BASE = 'http://localhost:5000/api/v1'

export type Opportunity = {
  id: number
  title: string
  description: string | null
  location: string
  startTime: string
  endTime: string
  maxCapacity: number | null
  currentCapacity: number
  organization: string
  category: string
}

type Feedback = {
  kind: 'success' | 'error'
  message: string
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
})

// Sign-in stores the email and password as base64 cookies (see SignIn.tsx)
export function readSignedInCookie(name: string): any {
  return getCookie(name);
}

function setCookie(name : string, value: any, maxAge: Number) {
    document.cookie = `${name}=${value}; Max-Age=${maxAge}; path='/`;
}

function deleteCookie(name : string) {
    setCookie(name, "", -1);
}

function getCookie(name: string): any {
    const decodedCookie = decodeURIComponent(document.cookie);
    const splitCookie = decodedCookie.split("; ");
    let result = null;

    splitCookie.forEach((pair) => {
        if (pair.indexOf(name) == 0) {
            result = pair.substring(name.length + 1);
        }
    })

    return result;
}

function isEmptyString(string: string) {
    return (string === "");
}

function formatWhen(start: string, end: string) {
  return `${dateFormatter.format(new Date(start))} to ${timeFormatter.format(new Date(end))}`
}

function spotsLabel(opportunity: Opportunity) {
  if (opportunity.maxCapacity === null) return 'Open to all'

  const remaining = opportunity.maxCapacity - opportunity.currentCapacity
  if (remaining <= 0) return 'Full'
  return remaining === 1 ? '1 spot left' : `${remaining} spots left`
}

export default function Opportunities() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [confirmingId, setConfirmingId] = useState<number | null>(null)
  const [submittingId, setSubmittingId] = useState<number | null>(null)
  const [appliedIds, setAppliedIds] = useState<number[]>([])
  const [feedback, setFeedback] = useState<Record<number, Feedback>>({})

  const email = atob(readSignedInCookie('email'))
  const password = atob(readSignedInCookie('password'))
  const signedIn = readSignedInCookie('email') !== readSignedInCookie('password') && password !== null

  useEffect(() => {
    const controller = new AbortController()

    async function loadOpportunities() {
      try {
        const response = await fetch(`${API_BASE}/opportunities`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('We could not load opportunities right now.')
        }

        const data = (await response.json()) as Opportunity[]
        setOpportunities(data)
        setLoadError(null)
      } catch (error) {
        if (controller.signal.aborted) return
        setLoadError(
          error instanceof Error && error.message !== 'Failed to fetch'
            ? error.message
            : 'Cannot reach the opportunities server. Make sure it is running.',
        )
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadOpportunities()

    return () => controller.abort()
  }, [reloadToken])

  function retryLoad() {
    setLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  async function submitApplication(opportunity: Opportunity) {
    if (email === null || password === null) return

    setSubmittingId(opportunity.id)
    setFeedback((previous) => {
      const next = { ...previous }
      delete next[opportunity.id]
      return next
    })

    try {
      const response = await fetch(`${API_BASE}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, eventId: opportunity.id }),
      })

      const body = (await response.json().catch(() => null)) as
        | { message?: string }
        | null

      if (!response.ok) {
        setFeedback((previous) => ({
          ...previous,
          [opportunity.id]: {
            kind: 'error',
            message: body?.message ?? 'Something went wrong. Please try again.',
          },
        }))
        return
      }

      setAppliedIds((previous) => [...previous, opportunity.id])
    } catch {
      setFeedback((previous) => ({
        ...previous,
        [opportunity.id]: {
          kind: 'error',
          message: 'Cannot reach the server. Check your connection and try again.',
        },
      }))
    } finally {
      setSubmittingId(null)
      setConfirmingId(null)
    }
  }

  return (
    <main className="opp-page">
      <header className="opp-header">
        <p className="opp-eyebrow">Volunteer</p>
        <h1>Find an opportunity</h1>
        <p className="opp-intro">
          Browse upcoming volunteering opportunities and apply to the ones you
          want to help with.
        </p>
      </header>

      {!signedIn && (
        <div className="opp-notice" role="status">
          You need to be signed in to apply.{' '}
          <Link to="/signin">Sign in</Link>
        </div>
      )}

      {loading && <p className="opp-state">Loading opportunities...</p>}

      {!loading && loadError && (
        <div className="opp-state opp-state--error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="opp-button" onClick={retryLoad}>
            Try again
          </button>
        </div>
      )}

      {!loading && !loadError && opportunities.length === 0 && (
        <p className="opp-state">
          There are no upcoming opportunities right now. Check back soon.
        </p>
      )}

      {!loading && !loadError && opportunities.length > 0 && (
        <ul className="opp-list">
          {opportunities.map((opportunity) => {
            const isApplied = appliedIds.includes(opportunity.id)
            const isFull =
              opportunity.maxCapacity !== null &&
              opportunity.currentCapacity >= opportunity.maxCapacity
            const isConfirming = confirmingId === opportunity.id
            const isSubmitting = submittingId === opportunity.id
            const itemFeedback = feedback[opportunity.id]

            return (
              <li key={opportunity.id} className="opp-card">
                <div className="opp-card__top">
                  <span className="opp-tag">{opportunity.category}</span>
                  <span
                    className={
                      isFull ? 'opp-spots opp-spots--full' : 'opp-spots'
                    }
                  >
                    {spotsLabel(opportunity)}
                  </span>
                </div>

                <h2>{opportunity.title}</h2>
                <p className="opp-org">{opportunity.organization}</p>

                <dl className="opp-meta">
                  <div>
                    <dt>When</dt>
                    <dd>
                      {formatWhen(opportunity.startTime, opportunity.endTime)}
                    </dd>
                  </div>
                  <div>
                    <dt>Where</dt>
                    <dd>{opportunity.location}</dd>
                  </div>
                </dl>

                {opportunity.description && (
                  <p className="opp-description">{opportunity.description}</p>
                )}

                <div className="opp-actions">
                  {isApplied ? (
                    <p className="opp-success">Application submitted.</p>
                  ) : isFull ? (
                    <button type="button" className="opp-button" disabled>
                      Full
                    </button>
                  ) : !signedIn ? (
                    <Link className="opp-button opp-button--secondary" to="/signin">
                      Sign in to apply
                    </Link>
                  ) : isConfirming ? (
                    <div className="opp-confirm">
                      <p>Apply to {opportunity.title}?</p>
                      <div className="opp-confirm__buttons">
                        <button
                          type="button"
                          className="opp-button"
                          disabled={isSubmitting}
                          onClick={() => void submitApplication(opportunity)}
                        >
                          {isSubmitting ? 'Submitting...' : 'Confirm application'}
                        </button>
                        <button
                          type="button"
                          className="opp-button opp-button--secondary"
                          disabled={isSubmitting}
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="opp-button"
                      aria-label={`Apply to ${opportunity.title}`}
                      onClick={() => {
                        setFeedback((previous) => {
                          const next = { ...previous }
                          delete next[opportunity.id]
                          return next
                        })
                        setConfirmingId(opportunity.id)
                      }}
                    >
                      Apply
                    </button>
                  )}
                </div>

                {itemFeedback && (
                  <p
                    className={`opp-feedback opp-feedback--${itemFeedback.kind}`}
                    role="alert"
                  >
                    {itemFeedback.message}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
