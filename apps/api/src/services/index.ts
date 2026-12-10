import type { ISODate } from '@hr/core'
import { createRepository, type SqlClient } from '@hr/db'
import { catalogService } from './catalog'
import { activityService } from './activity'
import { changeService } from './changes'
import { dailyJobService } from './daily-job'
import { datasetService } from './dataset'
import { groupService } from './groups'
import { policyService } from './policies'
import { setupService } from './setup'
import { queryService } from './queries'
import { timeReconcileService } from './reconcile-time'

export interface AppDeps {
  db: SqlClient
  today: () => ISODate
  /** Deployed dashboard origins allowed by CORS, besides localhost:3000. */
  webOrigins?: string[]
}

export function createServices({ db, today }: AppDeps) {
  const repo = createRepository(db)
  const dataset = datasetService(repo)
  const time = timeReconcileService({ db, repo, dataset, today })
  const changes = changeService({ db, repo, dataset, today })
  return {
    today,
    queries: queryService({ repo, dataset }),
    catalog: catalogService({ repo, dataset, today }),
    groups: groupService({ dataset, today }),
    activity: activityService({ repo, dataset }),
    changes,
    policies: policyService({ changes, dataset, today }),
    setup: setupService({ repo, dataset, today }),
    time,
    daily: dailyJobService({ db, repo, time, today }),
  }
}
export type Services = ReturnType<typeof createServices>
