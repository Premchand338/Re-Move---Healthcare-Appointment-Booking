import type { Urgency } from '../shared/triageOptions'

/**
 * Fixed red-flag rules for what a patient writes (English, Hinglish, some Hindi).
 * They run on every description, before and independently of the AI, and can only raise the
 * urgency: the model can never talk a matched red flag down.
 *
 * Emergency rules ignore negation on purpose (a missed emergency costs more than a false alarm).
 * Warning rules skip a match that is clearly negated ("no fever", "bukhar nahi hai").
 */
type Rule = { level: Exclude<Urgency, 'routine'>; reason: string; pattern: RegExp }

const RULES: Rule[] = [
  // Emergency: go to hospital now, do not wait for a physio visit.
  { level: 'emergency', reason: 'Loss of bladder or bowel control', pattern: /(can'?t|cannot|unable to|no) (control|hold)( my)? (urine|bladder|bowel|pee|stool|potty)|loss of (bladder|bowel)|incontinen|(peshab|pishab|potty|latrine|toilet)\s*(par|pe)?\s*(control|kabu|kaabu)\s*(nahi|nahin|nhi)|पेशाब.{0,15}(रुक|कंट्रोल)/i },
  { level: 'emergency', reason: 'Numbness around the groin or buttocks', pattern: /numb\w*.{0,25}(groin|genital|private|buttock|saddle|inner thigh)|(groin|genital|private part|buttock|saddle)\w*.{0,25}(numb|sunn)/i },
  { level: 'emergency', reason: 'Chest pain or trouble breathing', pattern: /chest pain|pain in (my |the )?chest|(seen[ae]|chhat[iy]|chati)\s*(me|mein|main)\s*dard|(can'?t|cannot|hard to) breathe|saa?ns\s*(nahi|nahin|lene me|lene mein|phool)|सीने में दर्द|छाती में दर्द/i },
  { level: 'emergency', reason: 'Sudden weakness or numbness in both legs', pattern: /(both|dono)\s*(legs|pair|pairon|taang|tango)\w*.{0,30}(weak|numb|kamzor|sunn|paralys|can'?t move)/i },
  { level: 'emergency', reason: 'Slurred speech, face drooping or one side weak', pattern: /slurr|face.{0,15}droop|(one|ek) side (of (my|the) body )?(is )?(weak|numb|sunn)|bolne me(in)? (dikkat|takleef)/i },
  { level: 'emergency', reason: 'Cannot stand or walk after a fall or accident', pattern: /(can'?t|cannot|unable to) (stand|walk|move|put weight).{0,40}(fall|fell|accident|crash)|(fall|fell|accident|crash).{0,40}(can'?t|cannot|unable to) (stand|walk|move|put weight)|(gir|accident).{0,40}(chal|khada)\s*(nahi|nahin|nhi)/i },

  // Warning: a doctor should check, physio can follow.
  { level: 'see_doctor_first', reason: 'Fever with the pain', pattern: /fever|bukh?aa?r|बुखार/i },
  { level: 'see_doctor_first', reason: 'Weight loss without trying', pattern: /weight loss|losing weight|lost (\d+ ?kg|weight)|wa?[jz]an\s*(kam|ghat)|वजन कम/i },
  { level: 'see_doctor_first', reason: 'Pain at night or at rest that does not ease', pattern: /pain at night|night pain|wakes? me (up)?|raat\s*(ko|me|mein)\s*dard|even at rest|rest (me|mein) bhi dard/i },
  { level: 'see_doctor_first', reason: 'History of cancer', pattern: /cancer|tumou?r|कैंसर/i },
  { level: 'see_doctor_first', reason: 'Numbness, tingling or pins and needles', pattern: /numb|tingl|pins and needles|sunn|jhunjhun|झुनझुनी|सुन्न/i },
  { level: 'see_doctor_first', reason: 'A recent fall or accident', pattern: /accident|\bfell\b|a fall|gir (gaya|gayi|gaye|gya|gyi)|गिर (गया|गई)/i },
  { level: 'see_doctor_first', reason: 'A hot, red or very swollen joint', pattern: /(red|hot|garam).{0,20}(swell|swollen|sujan|soojan)|(swell|swollen|sujan|soojan).{0,20}(red|hot|garam)/i },
]

const NEGATED_BEFORE = /\b(no|not|without|never|nahi|nahin|nhi|bina|koi)\b[\s\w]{0,8}$/i
const NEGATED_AFTER = /^[\s\w]{0,10}\b(nahi|nahin|nhi|nahi hai|not)\b/i

export type RedFlagResult = { level: Urgency; reasons: string[] }

export function checkRedFlags(text: string): RedFlagResult {
  const reasons: string[] = []
  let level: Urgency = 'routine'
  for (const rule of RULES) {
    const m = rule.pattern.exec(text)
    if (!m) continue
    if (rule.level === 'see_doctor_first') {
      const before = text.slice(Math.max(0, m.index - 20), m.index)
      const after = text.slice(m.index + m[0].length, m.index + m[0].length + 14)
      if (NEGATED_BEFORE.test(before) || NEGATED_AFTER.test(after)) continue
    }
    reasons.push(rule.reason)
    level = higher(level, rule.level)
  }
  return { level, reasons }
}

const RANK: Record<Urgency, number> = { routine: 0, see_doctor_first: 1, emergency: 2 }
export const higher = (a: Urgency, b: Urgency): Urgency => (RANK[b] > RANK[a] ? b : a)
