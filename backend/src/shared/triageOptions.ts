// The booking form's choices. The AI triage may only pick from these, so whatever it fills in
// is something the patient could have picked themselves. Keep in sync with shared/triageOptions.ts
// at the repo root (a test checks the two files are identical).

export const BODY_AREAS = ['knee', 'spine', 'shoulder', 'hip', 'ankle', 'cervical'] as const
export const PAIN_DURATIONS = ['acute', 'subacute', 'chronic', 'recurrent'] as const
export const AGGRAVATING_FACTORS = [
  'Going down stairs or slopes',
  'Sitting for long hours',
  'Lifting or reaching overhead',
  'Running or jumping',
  'Twisting or sports swings',
] as const
export const PRIMARY_GOALS = [
  'Get back to running or sport',
  'Work at a desk without pain',
  'Lift weights or go to the gym',
  'Recover after surgery',
  'Walk and move freely without pain',
] as const

/** routine: book as normal. see_doctor_first: book, but a doctor should check first. emergency: do not wait for physio. */
export const URGENCIES = ['routine', 'see_doctor_first', 'emergency'] as const

export type BodyArea = (typeof BODY_AREAS)[number]
export type Urgency = (typeof URGENCIES)[number]

export type TriageResult = {
  urgency: Urgency
  /** Plain-English reasons for a raised urgency, shown to the patient. */
  reasons: string[]
  bodyPart: BodyArea | null
  painDuration: (typeof PAIN_DURATIONS)[number] | null
  painScale: number | null
  aggravatingFactor: (typeof AGGRAVATING_FACTORS)[number] | null
  primaryGoal: (typeof PRIMARY_GOALS)[number] | null
  /** Short neutral summary for the physiotherapist, goes into the booking notes. */
  noteForPhysio: string | null
}

export const TRIAGE_TEXT_MIN = 10
export const TRIAGE_TEXT_MAX = 800
