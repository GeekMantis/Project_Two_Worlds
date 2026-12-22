import { afterEach, describe, expect, it, vi } from 'vitest'
import jobsContent from '../data/jobs.json'
import {
  getWeeklyWorkSchedule,
  isJobContent,
  loadJobs,
  payWeeklyWages,
  respondToWorkShift,
} from './jobs'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function getJob() {
  if (!isJobContent(jobsContent)) {
    throw new Error('Expected valid job fixture')
  }
  const job = jobsContent[0]
  if (!job) throw new Error('Expected a job fixture')
  return job
}

describe('job content', () => {
  it('validates and loads the job schedule from JSON', async () => {
    expect(isJobContent(jobsContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => jobsContent,
      }),
    )
    await expect(loadJobs('/jobs.json')).resolves.toEqual(jobsContent)
  })

  it('rejects invalid and duplicate shift definitions', () => {
    expect(
      isJobContent([
        {
          id: 'cafe-assistant',
          name: 'Cafe Assistant',
          wagePerShift: 75,
          weeklyShifts: [
            { id: 'shift', day: 'monday', period: 'afternoon' },
            { id: 'shift', day: 'tuesday', period: 'evening' },
          ],
        },
      ]),
    ).toBe(false)
    expect(
      isJobContent([
        {
          id: 'cafe-assistant',
          name: 'Cafe Assistant',
          wagePerShift: 75,
          weeklyShifts: [{ id: 'shift', day: 'funday', period: 'afternoon' }],
        },
      ]),
    ).toBe(false)
  })
})

describe('work schedule', () => {
  it('shows all weekly shifts with no decision by default', () => {
    const job = getJob()

    expect(getWeeklyWorkSchedule(job, createDefaultWorldState())).toEqual([
      {
        id: 'tuesday-afternoon',
        day: 'tuesday',
        period: 'afternoon',
        week: 1,
        response: null,
      },
      {
        id: 'thursday-evening',
        day: 'thursday',
        period: 'evening',
        week: 1,
        response: null,
      },
      {
        id: 'saturday-morning',
        day: 'saturday',
        period: 'morning',
        week: 1,
        response: null,
      },
    ])
  })

  it('records accept and decline responses per week without mutating state', () => {
    const job = getJob()

    const state = createDefaultWorldState()
    const accepted = respondToWorkShift(
      state,
      job,
      'tuesday-afternoon',
      'accepted',
    )
    const decided = respondToWorkShift(
      accepted,
      job,
      'thursday-evening',
      'declined',
    )

    expect(state.workShiftResponses).toEqual([])
    expect(
      getWeeklyWorkSchedule(job, decided).map(({ response }) => response),
    ).toEqual(['accepted', 'declined', null])

    const updated = respondToWorkShift(
      decided,
      job,
      'tuesday-afternoon',
      'declined',
    )
    expect(updated.workShiftResponses).toHaveLength(2)
    expect(getWeeklyWorkSchedule(job, updated)[0]?.response).toBe('declined')
  })

  it('starts a fresh schedule in each new week while retaining old responses', () => {
    const job = getJob()

    const state = createDefaultWorldState()
    const accepted = respondToWorkShift(
      state,
      job,
      'tuesday-afternoon',
      'accepted',
    )
    const nextWeek = {
      ...accepted,
      realWorldTime: { ...accepted.realWorldTime, day: 8 },
    }

    expect(getWeeklyWorkSchedule(job, nextWeek)[0]?.week).toBe(2)
    expect(getWeeklyWorkSchedule(job, nextWeek)[0]?.response).toBeNull()
    expect(nextWeek.workShiftResponses).toHaveLength(1)
  })

  it('pays accepted shifts once and records the wage in the ledger', () => {
    const job = getJob()
    let state = createDefaultWorldState()
    state.realWorldTime.day = 7
    state = respondToWorkShift(state, job, 'tuesday-afternoon', 'accepted')
    state = respondToWorkShift(state, job, 'thursday-evening', 'declined')
    state = respondToWorkShift(state, job, 'saturday-morning', 'accepted')

    const paid = payWeeklyWages(state, job, 1)
    expect(paid.economy.balance).toBe(150)
    expect(paid.economy.ledger).toEqual([
      {
        id: JSON.stringify(['wages', job.id, 1]),
        type: 'wages',
        day: 7,
        jobId: job.id,
        week: 1,
        amount: 150,
      },
    ])
    expect(payWeeklyWages(paid, job, 1)).toBe(paid)
  })

  it('records zero wages when no shifts were accepted', () => {
    const state = createDefaultWorldState()
    state.realWorldTime.day = 7
    const paid = payWeeklyWages(state, getJob(), 1)
    expect(paid.economy.balance).toBe(0)
    expect(paid.economy.ledger[0]?.amount).toBe(0)
    expect(() =>
      respondToWorkShift(paid, getJob(), 'tuesday-afternoon', 'accepted'),
    ).toThrow('Work week 1 has already been paid')
  })

  it('does not pay wages before the work week ends', () => {
    expect(() =>
      payWeeklyWages(createDefaultWorldState(), getJob(), 1),
    ).toThrow('Work week 1 has not ended')
  })

  it('rejects invalid economy balances during payroll', () => {
    const state = createDefaultWorldState()
    state.realWorldTime.day = 7
    state.economy.balance = Number.NaN

    expect(() => payWeeklyWages(state, getJob(), 1)).toThrow(
      'Invalid economy balance',
    )
  })

  it('rejects unknown shifts and invalid dates', () => {
    const job = getJob()

    const state = createDefaultWorldState()
    expect(() =>
      respondToWorkShift(state, job, 'not-a-shift', 'accepted'),
    ).toThrow('Unknown work shift')
    expect(() =>
      getWeeklyWorkSchedule(job, {
        ...state,
        realWorldTime: { ...state.realWorldTime, day: 0 },
      }),
    ).toThrow('Real-World day must be a positive safe integer')
  })
})
