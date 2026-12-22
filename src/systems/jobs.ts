import type {
  JobDefinition,
  WorkDay,
  WorkPeriod,
  WorkShift,
  WorkShiftResponseValue,
} from '../types/content.ts'
import { WORK_DAYS } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import type { WorldState } from './world-state.ts'

const DEFAULT_JOBS_URL = new URL('../data/jobs.json', import.meta.url).href
const WORK_PERIODS: readonly WorkPeriod[] = [
  'morning',
  'afternoon',
  'evening',
  'night',
]

function isWorkDay(value: unknown): value is WorkDay {
  return WORK_DAYS.some((day) => day === value)
}

function isWorkPeriod(value: unknown): value is WorkPeriod {
  return WORK_PERIODS.some((period) => period === value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isWorkShift(value: unknown): value is WorkShift {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isWorkDay(value.day) &&
    isWorkPeriod(value.period)
  )
}

function isJob(value: unknown): value is JobDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    typeof value.wagePerShift !== 'number' ||
    !Number.isSafeInteger(value.wagePerShift) ||
    value.wagePerShift <= 0 ||
    !Array.isArray(value.weeklyShifts) ||
    value.weeklyShifts.length === 0 ||
    !value.weeklyShifts.every(isWorkShift)
  ) {
    return false
  }

  const shiftIds = new Set<string>()
  return value.weeklyShifts.every((shift: WorkShift) => {
    if (shiftIds.has(shift.id)) return false
    shiftIds.add(shift.id)
    return true
  })
}

function isJobList(value: unknown): value is JobDefinition[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isJob)) {
    return false
  }

  const jobIds = new Set<string>()
  return value.every((job: JobDefinition) => {
    if (jobIds.has(job.id)) return false
    jobIds.add(job.id)
    return true
  })
}

export function isJobContent(value: unknown): value is JobDefinition[] {
  return isJobList(value)
}

export function loadJobs(url = DEFAULT_JOBS_URL): Promise<JobDefinition[]> {
  return loadJsonContent(url, isJobContent)
}

export interface ScheduledWorkShift extends WorkShift {
  week: number
  response: WorkShiftResponseValue | null
}

function getCurrentWorkWeek(day: number): number {
  if (!Number.isSafeInteger(day) || day < 1) {
    throw new Error('Real-World day must be a positive safe integer')
  }
  return Math.floor((day - 1) / 7) + 1
}

export function getWeeklyWorkSchedule(
  job: JobDefinition,
  state: WorldState,
): ScheduledWorkShift[] {
  const week = getCurrentWorkWeek(state.realWorldTime.day)

  return job.weeklyShifts.map((shift) => {
    const response = state.workShiftResponses.find(
      (entry) =>
        entry.week === week &&
        entry.jobId === job.id &&
        entry.shiftId === shift.id,
    )

    return {
      ...shift,
      week,
      response: response?.response ?? null,
    }
  })
}

export function respondToWorkShift(
  state: WorldState,
  job: JobDefinition,
  shiftId: string,
  response: WorkShiftResponseValue,
): WorldState {
  if (response !== 'accepted' && response !== 'declined') {
    throw new Error(`Invalid work shift response: ${response}`)
  }

  const shift = job.weeklyShifts.find((candidate) => candidate.id === shiftId)
  if (!shift) throw new Error(`Unknown work shift: ${shiftId}`)

  const week = getCurrentWorkWeek(state.realWorldTime.day)
  if (
    state.economy.ledger.some(
      (entry) =>
        entry.type === 'wages' && entry.jobId === job.id && entry.week === week,
    )
  ) {
    throw new Error(`Work week ${week} has already been paid`)
  }
  const workShiftResponses = state.workShiftResponses.filter(
    (entry) =>
      entry.week !== week ||
      entry.jobId !== job.id ||
      entry.shiftId !== shift.id,
  )

  return {
    ...state,
    workShiftResponses: [
      ...workShiftResponses,
      {
        week,
        jobId: job.id,
        shiftId: shift.id,
        response,
      },
    ],
  }
}

export function payWeeklyWages(
  state: WorldState,
  job: JobDefinition,
  week: number,
): WorldState {
  if (!Number.isSafeInteger(week) || week < 1) {
    throw new Error('Work week must be a positive safe integer')
  }
  if (!Number.isSafeInteger(job.wagePerShift) || job.wagePerShift <= 0) {
    throw new Error(`Invalid wage for job: ${job.id}`)
  }
  if (
    !Number.isSafeInteger(state.economy.balance) ||
    state.economy.balance < 0
  ) {
    throw new Error('Invalid economy balance')
  }

  const weekEndDay = week * 7
  if (
    !Number.isSafeInteger(weekEndDay) ||
    !Number.isSafeInteger(state.realWorldTime.day) ||
    state.realWorldTime.day < weekEndDay
  ) {
    throw new Error(`Work week ${week} has not ended`)
  }

  const payrollId = JSON.stringify(['wages', job.id, week])
  if (state.economy.ledger.some((entry) => entry.id === payrollId)) {
    return state
  }

  const validShiftIds = new Set(job.weeklyShifts.map((shift) => shift.id))
  const acceptedShiftIds = new Set(
    state.workShiftResponses
      .filter(
        (entry) =>
          entry.week === week &&
          entry.jobId === job.id &&
          entry.response === 'accepted' &&
          validShiftIds.has(entry.shiftId),
      )
      .map((entry) => entry.shiftId),
  )
  const amount = acceptedShiftIds.size * job.wagePerShift
  if (!Number.isSafeInteger(amount)) {
    throw new Error('Weekly wages exceed the safe integer range')
  }

  const balance = state.economy.balance + amount
  if (!Number.isSafeInteger(balance)) {
    throw new Error('Economy balance exceeds the safe integer range')
  }
  return {
    ...state,
    economy: {
      balance,
      ledger: [
        ...state.economy.ledger,
        {
          id: payrollId,
          type: 'wages',
          day: state.realWorldTime.day,
          jobId: job.id,
          week,
          amount,
        },
      ],
    },
  }
}
