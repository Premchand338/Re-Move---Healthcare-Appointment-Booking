import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { requireAuth, type AuthRequest } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { TRIAGE_TEXT_MAX, TRIAGE_TEXT_MIN } from '../shared/triageOptions'
import { claudeTriageModel, triage, TriageUnavailable, type TriageModel } from '../triage/triage'

// The model is created on first use, so the app starts (and tests run) without an API key.
let model: TriageModel | null = null
/** Tests and offline evals swap in a fake model. */
export function setTriageModel(next: TriageModel | null) { model = next }
const enabled = () => model !== null || Boolean(process.env.ANTHROPIC_API_KEY)

const triageSchema = z.object({ text: z.string().trim().min(TRIAGE_TEXT_MIN, 'Please write a little more').max(TRIAGE_TEXT_MAX) }).strict()

// Each use costs money: logged-in users only, 5 per 10 minutes each.
export const perUser = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${(req as AuthRequest).user?.userId}`,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'You have used AI help a few times already. Please pick the options below, or try again in 10 minutes.' } },
})

const router = Router()

router.get('/status', (_req, res) => {
  res.json({ success: true, data: { enabled: enabled() } })
})

router.post('/', requireAuth, perUser, validate(triageSchema), async (req, res, next) => {
  try {
    if (!enabled()) throw new TriageUnavailable('AI help is not switched on for this clinic.')
    model ??= claudeTriageModel()
    // The description itself is never stored or logged; only the filled form is saved, at booking.
    res.json({ success: true, data: await triage(req.body.text, model) })
  } catch (error) {
    if (error instanceof TriageUnavailable) {
      res.status(error.status).json({ success: false, error: { code: error.code, message: error.message } })
      return
    }
    next(error)
  }
})

export default router
