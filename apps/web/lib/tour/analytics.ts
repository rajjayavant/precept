// Local-only analytics hook. Production would send these to product analytics to see where people
// drop off (which step most "exit" events happen on) and which tours get finished.
export type TourEventType = 'start' | 'step' | 'back' | 'finish' | 'skip' | 'exit' | 'resume' | 'target_missing'

export function onTourEvent(type: TourEventType, tourId: string, stepIndex: number): void {
  if (process.env.NODE_ENV === 'development') console.debug(`[tour] ${type} ${tourId} #${stepIndex + 1}`)
}
