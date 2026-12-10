// Public API of @hr/core. Re-exports only.
export type * from './types/domain'
export type * from './types/condition'
export type * from './types/engine'

export { ATTRIBUTES, LEVELS, attributeDefinition } from './config/attributes'
export type { AttributeContext, AttributeDefinition, AttributeType } from './config/attributes'
export { OPERATORS } from './config/operators'
export type { OperatorDefinition } from './config/operators'
export { STANDARD_CATEGORIES } from './config/categories'

export { resolve, resolveAll } from './engine/resolve'
export { explain } from './engine/explain'
export { groupMembersOn } from './engine/groups'
export { applyChange } from './engine/changes'
export { impactedEmployees, effectiveDateOf } from './engine/impact'
export { preview } from './engine/preview'
export { planAssignmentWrites } from './engine/assignments'
export { findTimeTriggers } from './engine/triggers'
export { describeCondition } from './engine/describe'
export { buildAssignmentTimeline, planTimelineWrites } from './engine/timeline'
export type { AssignmentSegment, TimelinePlan } from './engine/timeline'
export { employeeRecordOn, isEmployedOn } from './engine/records'
export { matchingEmployees } from './engine/impact'
export { validateRule } from './validation/rules'
export { validateGroup } from './validation/groups'

export { fullName } from './compat/scaffold' // removed with the API rewrite
