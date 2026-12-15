ALTER TABLE blood_requests
    DROP CONSTRAINT IF EXISTS blood_requests_status_check;

ALTER TABLE blood_requests
    ADD CONSTRAINT chk_blood_requests_status
    CHECK (status IN ('OPEN', 'MATCHED', 'FULFILLED', 'CANCELLED'));

ALTER TABLE blood_request_offers
    ADD COLUMN status VARCHAR(12) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED'));
