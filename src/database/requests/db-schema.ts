export const requestsTable = 'requests';

export const requestsSchemaSql = `
DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('Draft', 'Submitted', 'Pending', 'Approved', 'Rejected', 'SentBack');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id uuid NOT NULL REFERENCES workflows(id),
  requester_id uuid NOT NULL REFERENCES users(id),
  title varchar(180) NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status request_status NOT NULL DEFAULT 'Submitted',
  current_step_order integer,
  current_approver_role user_role,
  is_delete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE requests
  ADD COLUMN IF NOT EXISTS is_delete boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_requests_requester ON requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_requests_current_role ON requests(current_approver_role);
CREATE INDEX IF NOT EXISTS idx_requests_is_delete ON requests(is_delete);
`;
