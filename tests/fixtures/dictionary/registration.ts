import { z } from 'zod'

export const timeline = z.strictObject({ start: z.int().min(0).max(3) })
