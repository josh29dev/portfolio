CREATE TABLE waitlist_entries (
    project TEXT NOT NULL,
    email TEXT NOT NULL,
    joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (project, email)
) WITHOUT ROWID;
