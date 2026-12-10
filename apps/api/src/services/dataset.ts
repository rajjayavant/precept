import type { Dataset } from '@hr/core'
import type { Repository } from '@hr/db'

/** Where the engine's input comes from. One place to add caching or per-company scoping later. */
export function datasetService(repo: Repository) {
  return { load: (): Promise<Dataset> => repo.loadDataset() }
}
export type DatasetService = ReturnType<typeof datasetService>
