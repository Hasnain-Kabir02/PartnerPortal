-- Seed Data for Betopia Partner Portal
-- Passwords are bcrypt hash for 'password123': $2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a

-- Seed Users
INSERT INTO users (id, name, email, password, role, health_score, dark_mode) VALUES
(1, 'Alex Kim', 'psm@betopia.io', '$2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a', 'psm', 100.00, true),
(2, 'TechSolutions Partner', 'partner@betopia.io', '$2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a', 'partner', 50.00, true),
(3, 'Acme Corp Client', 'client@betopia.io', '$2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a', 'client', 100.00, true),
(4, 'Outsource Pro', 'sales@outsource.com', '$2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a', 'partner', 0.00, true),
(5, 'Innovate Co Client', 'billing@innovate.co', '$2a$10$MGIWdtpGKWxwIsk5gEerrelSWJp1cAEPkaUd/Si9lyaQOUQJtXs2a', 'client', 100.00, true);

-- Reset user sequence
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Seed Leads
INSERT INTO leads (id, name, email, phone, company, status, value, type, referrer_id, assigned_psm_id, lead_score, created_at, updated_at) VALUES
(1, 'Sarah Connor', 'sconnor@acme.com', '555-0192', 'Acme Corp', 'Won', 85000.00, 'client', 2, 1, 85, CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(2, 'John Miller', 'jmiller@innovate.co', '555-0144', 'Innovate Co', 'Proposition', 42000.00, 'client', 2, 1, 55, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(3, 'Bruce Wayne', 'bwayne@waynecorp.com', '555-1939', 'Wayne Enterprises', 'Qualified', 120000.00, 'client', NULL, 1, 65, CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '4 days'),
(4, 'Diana Prince', 'diana@themiscira.org', '555-1941', 'Themis Tech', 'EOI', 30000.00, 'client', 4, 1, 20, CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(5, 'Tony Stark', 'tony@stark.com', '555-1963', 'Stark Industries', 'Hold', 250000.00, 'client', NULL, 1, 60, CURRENT_TIMESTAMP - INTERVAL '20 days', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(6, 'Clark Kent', 'ckent@dailyplanet.com', '555-1938', 'Daily Planet Corp', 'Lost', 15000.00, 'client', 4, 1, 10, CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP - INTERVAL '1 day');

-- Reset leads sequence
SELECT setval('leads_id_seq', (SELECT MAX(id) FROM leads));

-- Seed Meetings
INSERT INTO meetings (id, title, date, time, attendees, notes, status, lead_id, created_by, created_at) VALUES
(1, 'Kickoff - Acme Corp Portal', CURRENT_DATE + INTERVAL '2 days', '10:00:00', ARRAY['psm@betopia.io', 'client@betopia.io', 'partner@betopia.io'], 'Review milestone layout and target dates.', 'Scheduled', 1, 1, CURRENT_TIMESTAMP),
(2, 'Proposal review - John Miller', CURRENT_DATE + INTERVAL '4 days', '14:00:00', ARRAY['psm@betopia.io', 'jmiller@innovate.co', 'partner@betopia.io'], 'Review pricing models for Innovate Co SaaS application.', 'Scheduled', 2, 1, CURRENT_TIMESTAMP - INTERVAL '1 day');

-- Reset meetings sequence
SELECT setval('meetings_id_seq', (SELECT MAX(id) FROM meetings));

-- Seed Projects
INSERT INTO projects (id, name, lead_id, client_id, assigned_psm_id, status, created_at, updated_at) VALUES
(1, 'Acme Corp Automation Portal', 1, 3, 1, 'In Progress', CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP - INTERVAL '5 days');

-- Reset projects sequence
SELECT setval('projects_id_seq', (SELECT MAX(id) FROM projects));

-- Seed Milestones
INSERT INTO milestones (id, project_id, name, description, due_date, status, completed_at, created_at) VALUES
(1, 1, 'Database Architecture Design', 'Define schema and relations for high-load SaaS module', CURRENT_DATE - INTERVAL '2 days', 'Done', CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(2, 1, 'API Authentication & RBAC', 'Build JWT flows and express route guards', CURRENT_DATE + INTERVAL '12 days', 'In Progress', NULL, CURRENT_TIMESTAMP - INTERVAL '5 days'),
(3, 1, 'Frontend Dashboard Integration', 'Connect components with API endpoints', CURRENT_DATE + INTERVAL '20 days', 'To Do', NULL, CURRENT_TIMESTAMP - INTERVAL '5 days'),
(4, 1, 'UAT & Handover', 'User acceptance testing and product launch', CURRENT_DATE + INTERVAL '30 days', 'To Do', NULL, CURRENT_TIMESTAMP - INTERVAL '5 days');

-- Reset milestones sequence
SELECT setval('milestones_id_seq', (SELECT MAX(id) FROM milestones));

-- Seed Invoices
INSERT INTO invoices (id, project_id, milestone_id, invoice_number, amount, status, due_date, paid_at, created_at) VALUES
(1, 1, 1, 'INV-2026-001', 25000.00, 'paid', CURRENT_DATE - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(2, 1, 2, 'INV-2026-002', 30000.00, 'unpaid', CURRENT_DATE + INTERVAL '15 days', NULL, CURRENT_TIMESTAMP - INTERVAL '5 days');

-- Reset invoices sequence
SELECT setval('invoices_id_seq', (SELECT MAX(id) FROM invoices));

-- Seed Sale Orders
INSERT INTO sale_orders (id, lead_id, order_number, amount, details, created_at) VALUES
(1, 1, 'SO-1001', 85000.00, 'SaaS automation portal implementation including 4 milestone deliverables.', CURRENT_TIMESTAMP - INTERVAL '5 days');

-- Reset sale_orders sequence
SELECT setval('sale_orders_id_seq', (SELECT MAX(id) FROM sale_orders));

-- Seed Partner Agreements
INSERT INTO partner_agreements (id, partner_id, psm_id, agreement_text, status, created_at, signed_at) VALUES
(1, 2, 1, '<h2>Betopia Partnership Agreement</h2><p>This agreement outlines the relationship between Betopia Ltd and TechSolutions Partner. Under this agreement, the partner receives a 10% commission on any referred leads that transition to Closed Won status.</p>', 'signed', CURRENT_TIMESTAMP - INTERVAL '30 days', CURRENT_TIMESTAMP - INTERVAL '30 days'),
(2, 4, 1, '<h2>Betopia Partnership Agreement</h2><p>This agreement outlines the relationship between Betopia Ltd and Outsource Pro. Under this agreement, the partner receives a 10% commission on any referred leads that transition to Closed Won status.</p>', 'pending', CURRENT_TIMESTAMP - INTERVAL '5 days', NULL);

-- Reset partner_agreements sequence
SELECT setval('partner_agreements_id_seq', (SELECT MAX(id) FROM partner_agreements));

-- Seed Messages
INSERT INTO messages (id, lead_id, sender_id, message_text, created_at) VALUES
(1, 1, 2, 'Hi Alex, I registered this lead for Acme Corp. Let me know if you need details.', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(2, 1, 1, 'Thanks! I will schedule a kickoff meeting. Looks like a solid opportunity.', CURRENT_TIMESTAMP - INTERVAL '14 days'),
(3, 1, 2, 'Perfect, let me know if they require any additional materials.', CURRENT_TIMESTAMP - INTERVAL '14 days');

-- Reset messages sequence
SELECT setval('messages_id_seq', (SELECT MAX(id) FROM messages));

-- Seed Notifications
INSERT INTO notifications (id, user_id, title, message, is_read, type, created_at) VALUES
(1, 1, 'New Lead Referred', 'TechSolutions Partner registered a new lead: Acme Corp.', false, 'deal', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(2, 2, 'Meeting Scheduled', 'Alex Kim scheduled a meeting: Kickoff - Acme Corp Portal.', false, 'meeting', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(3, 3, 'Invoice Issued', 'Invoice INV-2026-001 has been issued.', true, 'invoice', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(4, 3, 'Milestone Completed', 'Milestone "Database Architecture Design" has been completed.', false, 'project', CURRENT_TIMESTAMP - INTERVAL '2 days');

-- Reset notifications sequence
SELECT setval('notifications_id_seq', (SELECT MAX(id) FROM notifications));

-- Seed Activities
INSERT INTO activities (lead_id, user_id, action, details, created_at) VALUES
(1, 2, 'Lead Registered', 'TechSolutions Partner referred Acme Corp.', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(1, 1, 'Status Updated', 'Stage updated from EOI to Qualified.', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(1, 1, 'Meeting Scheduled', 'Kickoff - Acme Corp Portal meeting has been scheduled.', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(1, 1, 'Status Updated', 'Stage updated from Qualified to Won. Project created.', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(2, 2, 'Lead Registered', 'TechSolutions Partner referred Innovate Co.', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(2, 1, 'Status Updated', 'Stage updated from EOI to Proposition.', CURRENT_TIMESTAMP - INTERVAL '2 days');

-- Seed Audit Logs
INSERT INTO audit_logs (id, user_id, event_type, details, ip_address, created_at) VALUES
(1, 1, 'login', 'PSM Alex Kim logged in successfully.', '127.0.0.1', CURRENT_TIMESTAMP - INTERVAL '1 hour'),
(2, 2, 'login', 'Partner TechSolutions Partner logged in successfully.', '127.0.0.1', CURRENT_TIMESTAMP - INTERVAL '30 minutes');

-- Reset audit_logs sequence
SELECT setval('audit_logs_id_seq', (SELECT MAX(id) FROM audit_logs));
