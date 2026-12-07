INSERT INTO roles (name, display_name, description)
VALUES
  ('owner', 'Salon Owner / Admin', 'Full access to salon operations, staff, inventory, and business reports'),
  ('receptionist', 'Receptionist', 'Manage appointments, customers, and point-of-sale transactions'),
  ('stylist', 'Stylist / Employee', 'View assigned appointments and update service progress')
ON DUPLICATE KEY UPDATE
  display_name = VALUES(display_name),
  description = VALUES(description);
