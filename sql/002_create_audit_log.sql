CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Show each user's email and their latest login action
SELECT
    u.email,
    a.action,
    a.created_at
FROM users u
JOIN audit_events a ON u.id = a.user_id
WHERE a.action = 'login'
ORDER BY a.created_at DESC;