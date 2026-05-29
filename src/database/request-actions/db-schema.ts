export const requestActionsTable = 'request_actions';

export const requestActionsSchemaSql = `
DO $$ BEGIN
  CREATE TYPE request_action_type AS ENUM ('Created', 'Submitted', 'Approved', 'Rejected', 'SentBack');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS request_actions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id uuid NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id),
  action request_action_type NOT NULL,
  from_status request_status,
  to_status request_status NOT NULL,
  comments text,
  step_order integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;
