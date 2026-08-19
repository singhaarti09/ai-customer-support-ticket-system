CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    password VARCHAR(255),
    role VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE departments (
    department_id SERIAL PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE tickets (
    ticket_id SERIAL PRIMARY KEY,
    customer_id INT,
    subject VARCHAR(255),
    description TEXT,
    status VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	department_id INT,
    assigned_agent_id INT,
    priority VARCHAR(20),
    category VARCHAR(50),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id)
    REFERENCES departments(department_id),
    
	FOREIGN KEY (customer_id)
    REFERENCES users(user_id),
	
	FOREIGN KEY (assigned_agent_id)
    REFERENCES users(user_id)
);

CREATE TABLE departments (
    department_id SERIAL PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE replies (
    reply_id SERIAL PRIMARY KEY,
    ticket_id INT NOT NULL,
    sender_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id)
    REFERENCES tickets(ticket_id),
    FOREIGN KEY (sender_id)
    REFERENCES users(user_id)
);

CREATE TABLE ai_analysis (
    analysis_id SERIAL PRIMARY KEY,
    ticket_id INT UNIQUE,
    predicted_category VARCHAR(50),
    predicted_priority VARCHAR(20),
    predicted_sentiment VARCHAR(20),
    suggested_reply TEXT,
    confidence_score DECIMAL(5,2),
    FOREIGN KEY (ticket_id)
    REFERENCES tickets(ticket_id)
);

