import type { ISODate } from '@hr/core'
import { createRepository, type SqlClient } from '@hr/db'
import { catalogService } from './catalog'
import { changeService } from './changes'
import { datasetService } from './dataset'
import { queryService } from './queries'
import { timeReconcileService } from './reconcile-time'

export interface AppDeps { db: SqlClient; today: () => ISODate }

export function createServices({ db, today }: AppDeps) {
  const repo = createRepository(db)
  const dataset = datasetService(repo)
  return {
    today,
    queries: queryService({ repo, dataset }),
    catalog: catalogService({ repo, dataset, today }),
    changes: changeService({ db, repo, dataset, today }),
    time: timeReconcileService({ db, repo, dataset, today }),
  }
}
export type Services = ReturnType<typeof createServices>
