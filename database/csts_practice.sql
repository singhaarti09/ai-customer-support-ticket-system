-- =========================================
-- USERS TABLE
-- =========================================

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    email VARCHAR(100) UNIQUE NOT NULL,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('customer', 'agent'))
);


-- =========================================
-- TICKETS TABLE
-- =========================================

CREATE TABLE tickets (
    ticket_id SERIAL PRIMARY KEY,

    customer_id INT NOT NULL,

    assigned_agent_id INT,

    subject VARCHAR(255) NOT NULL,

    description TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'Open'
        CHECK (status IN ('Open', 'In Progress', 'Resolved')),

    priority VARCHAR(20) NOT NULL DEFAULT 'Medium'
        CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),

    category VARCHAR(50) DEFAULT 'Other',

    ai_summary TEXT,

    ai_suggested_reply TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (customer_id)
        REFERENCES users(user_id),

    FOREIGN KEY (assigned_agent_id)
        REFERENCES users(user_id)
);


-- =========================================
-- MESSAGES TABLE
-- =========================================

CREATE TABLE messages (
    message_id SERIAL PRIMARY KEY,

    ticket_id INT NOT NULL,

    sender_id INT NOT NULL,

    message TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (ticket_id)
        REFERENCES tickets(ticket_id)
        ON DELETE CASCADE,

    FOREIGN KEY (sender_id)
        REFERENCES users(user_id)
);


-- =========================================
-- SAMPLE USERS
-- =========================================

INSERT INTO users (name, email, role)
VALUES
('Aarti', 'aarti@test.com', 'customer'),
('Rahul', 'rahul@test.com', 'agent');


-- =========================================
-- SAMPLE TICKETS
-- =========================================

INSERT INTO tickets (
    customer_id,
    assigned_agent_id,
    subject,
    description,
    priority,
    category
)
VALUES
(
    1,
    2,
    'Login Issue',
    'Unable to login to my account',
    'Medium',
    'Account'
),
(
    1,
    2,
    'Payment Failed',
    'Money was deducted but payment failed',
    'High',
    'Payment'
);


-- =========================================
-- SAMPLE MESSAGES
-- =========================================

INSERT INTO messages (
    ticket_id,
    sender_id,
    message
)
VALUES
(
    1,
    1,
    'Unable to login to my account'
),
(
    1,
    2,
    'Please try resetting your password.'
);


-- =========================================
-- CHECK DATA
-- =========================================

SELECT * FROM users;

SELECT * FROM tickets;

SELECT * FROM messages;
