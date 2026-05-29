export const usersTable = 'users';

export const usersSchemaSql = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('Admin', 'Manager', 'Employee', 'HR');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(120) NOT NULL,
  email varchar(180) UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role user_role NOT NULL DEFAULT 'Employee',
  description text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS avatar_url text;
`;

export const usersSeedSql = `
INSERT INTO users (name, email, password_hash, role) VALUES
('FlowTrack Admin', 'admin@flowtrack.local', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Admin'),
('Mira Manager', 'manager@flowtrack.local', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Manager'),
('Harun HR', 'hr@flowtrack.local', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'HR'),
('Evan Employee', 'employee@flowtrack.local', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Employee'),
('Hareef', 'hareef9347@gmail.com', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Employee'),
('Rahul', 'rahul@flowtrack.local', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Employee'),
('Rukmini', 'rukminidevi.pulakurthi@tecra.com', '$2a$10$epm7JpXelcA8B0ZO22XPtu8Fd5bvTd.Vgw1xUuy2xzNMk8FPgif/m', 'Employee')
ON CONFLICT (email) DO NOTHING;
`;
