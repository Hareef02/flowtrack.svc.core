export const workflowsTable = 'workflows';

export const workflowsSchemaSql = `
DO $$ BEGIN
  CREATE TYPE workflow_status AS ENUM ('Active', 'Inactive');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(160) NOT NULL,
  description text,
  status workflow_status NOT NULL DEFAULT 'Active',
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
`;
