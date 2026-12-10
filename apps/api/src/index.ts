import { Hono } from "hono";
import { cors } from "hono/cors";
import { fullName } from "@hr/core";

type Bindings = { DB: D1Database };

interface EmployeeRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  location: string;
  employment_type: string;
  start_date: string;
  manager_id: string | null;
}

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

const app = new Hono<{ Bindings: Bindings }>();

app.use(
  "*",
  cors({
    // Local development only: allow any localhost port, reject everything else.
    origin: (origin) => (LOCAL_ORIGIN.test(origin) ? origin : null),
  }),
);

app.get("/health", (c) => c.json({ ok: true }));

app.get("/employees", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, first_name, last_name, email, department, location,
            employment_type, start_date, manager_id
       FROM employees
      ORDER BY id`,
  ).all<EmployeeRow>();
  return c.json({ employees: results.map((e) => ({ ...e, full_name: fullName(e) })) });
});

export default app;
