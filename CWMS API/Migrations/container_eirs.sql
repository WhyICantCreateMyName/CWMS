CREATE TABLE IF NOT EXISTS container_eirs (
    id SERIAL PRIMARY KEY,
    iso_code VARCHAR(50) NOT NULL,
    description TEXT,
    damage_type VARCHAR(50) NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    FOREIGN KEY (iso_code) REFERENCES containers(iso_code) ON DELETE CASCADE
);
