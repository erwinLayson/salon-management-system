-- Phase 2 Dashboard Enhancements: support 'in_progress' appointment lifecycle state
ALTER TABLE appointments
    MODIFY COLUMN status ENUM('booked', 'in_progress', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'booked';
