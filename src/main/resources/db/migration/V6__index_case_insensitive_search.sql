CREATE INDEX idx_donor_profiles_search_ci
    ON donor_profiles (blood_type, upper(state), upper(city))
    WHERE available = TRUE;

CREATE INDEX idx_blood_requests_open_search_ci
    ON blood_requests (blood_type, upper(state), upper(city), created_at DESC)
    WHERE status = 'OPEN';
