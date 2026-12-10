// Read-side composition for employees: lists, records, computed policies and explanations.
import { employeeRecordOn, explain, isEmployedOn, resolve, type Dataset, type ISODate, type Id } from '@hr/core'
import type { Repository } from '@hr/db'
import { notFound } from '../lib/errors'
import type { DatasetService } from './dataset'

const employeeIds = (data: Dataset) => [...new Set(data.employees.map((e) => e.employeeId))]

function requireEmployee(data: Dataset, id: Id) {
  if (!data.employees.some((e) => e.employeeId === id)) throw notFound(`Employee "${id}" not found`)
}

export function queryService({ repo, dataset }: { repo: Repository; dataset: DatasetService }) {
  return {
    /** Everyone with a record on `date` (pre-hires and leavers included, flagged by `employed`). */
    async employees(date: ISODate) {
      const data = await dataset.load()
      return employeeIds(data)
        .map((id) => employeeRecordOn(data, id, date))
        .filter((r) => r !== undefined)
        .map((r) => ({
          employeeId: r.employeeId, name: r.name, title: r.title, level: r.level, department: r.department,
          workCountry: r.workCountry, workState: r.workState, status: r.status, employed: isEmployedOn(r, date),
        }))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    },

    /** The record on `date` (or the nearest one) plus the full history. */
    async employee(id: Id, date: ISODate) {
      const history = await repo.employeeHistory(id)
      if (history.length === 0) throw notFound(`Employee "${id}" not found`)
      const onDate = history.find((r) => r.validFrom <= date && (r.validTo === null || date < r.validTo))
      const record = onDate ?? history.filter((r) => r.validFrom <= date).at(-1) ?? history[0]
      return { record, history }
    },

    async policies(id: Id, date: ISODate) {
      const data = await dataset.load()
      requireEmployee(data, id)
      const [result] = resolve(data, [id], date)
      return result
    },

    async explain(id: Id, policyId: Id, date: ISODate) {
      const data = await dataset.load()
      requireEmployee(data, id)
      if (!data.policies.some((p) => p.policyId === policyId)) throw notFound(`Policy "${policyId}" not found`)
      return explain(data, id, policyId, date)
    },

    async resolve(ids: Id[], date: ISODate) {
      return resolve(await dataset.load(), ids, date)
    },

    async assignments(id: Id) {
      const history = await repo.assignmentHistory(id)
      if (history.length === 0 && (await repo.employeeHistory(id)).length === 0) throw notFound(`Employee "${id}" not found`)
      return history
    },

    changesFor: repo.changesFor,

    async changeEffects(changeId: Id) {
      const change = await repo.changeById(changeId)
      if (!change) throw notFound(`Change "${changeId}" not found`)
      return { change, effects: await repo.changeEffects(changeId) }
    },
  }
}
export type QueryService = ReturnType<typeof queryService>
