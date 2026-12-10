# Assignment: Foresight Engineering Take-Home

**Full brief:** https://docs.google.com/document/d/1HRO58RhuRb4FbRRCKmJOgyIcHa__f3BeCQduf-Fg6wE/edit?usp=sharing

## Summary

Build a **policy assignment** system for an HR platform. Companies define rules that assign
policies to employees. Rules can key on location, department, tenure, employment type or the
org chart, and manual overrides can replace them. Policies include time off, pay schedule, apps,
trainings and manager.

The system must:

1. **Define** assignment rules against the employee population (attribute, location, tenure,
   department, org-chart, manual).
2. **Resolve** every employee's policies for **any date**. It must respect cardinality: one per
   slot (for example one manager, one pay schedule, one time-off policy per category) or many
   (apps, trainings, groups). Conflicts must be resolved deterministically, with an
   **explanation of why** each assignment applies.
3. **Reconcile** correctly and efficiently when employees, rules or group memberships change.

## Requirements

- TypeScript, with a **Hono** API.
- Runs with **one command**.
- Includes **sample data**.
- A **README** that explains how to run it.

## Submission notes from the brief

- The prototype must cover at least task 2 (resolve the policies for an employee on a given
  date). Task 3 and the admin experience can be covered in the design.
- The repository must also contain an HLD (components and how a change flows through them), an
  LLD (DB schema and API endpoints with method, path, request and response), an architecture
  diagram, a demo video, and a recording of the whole development. Link both videos in the README.
- Keep the design to 5 pages at most, in the README or a docs folder.
- Evaluation criteria: correct resolution and reconciliation, UX for non-engineer admins,
  architecture choice, auditability ("why does X have Y as of Z?" and change logs), developer
  experience, and clear communication.
- Expected time: about 5 to 6 hours. Put your name in the README.
