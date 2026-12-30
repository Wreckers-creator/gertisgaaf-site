CREATE TABLE IF NOT EXISTS gg_map_locations (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL CHECK (lat BETWEEN 0 AND 1024),
  lng REAL NOT NULL CHECK (lng BETWEEN 0 AND 1024),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gg_map_locations_category ON gg_map_locations (category);

INSERT INTO gg_map_locations (category, title, description, lat, lng)
SELECT * FROM (VALUES
  ('gebieden', 'Vice City', 'De grote stad aan de oostkust. Neon, stranden en drukte.', 444::real, 680::real),
  ('gebieden', 'Leonida Keys', 'Eilandjes in het zuiden, met bruggen ertussen.', 94::real, 360::real),
  ('gebieden', 'Grassrivers', 'Moerassen vol water, riet en alligators.', 554::real, 520::real),
  ('gebieden', 'Port Gellhorn', 'Havenstadje aan de noordwestkust.', 860::real, 170::real),
  ('gebieden', 'Ambrosia', 'Boerenland met velden en fabrieken.', 900::real, 500::real),
  ('gebieden', 'Mount Kalaga', 'Bergen en dichte bossen in het noorden.', 950::real, 90::real)
) AS seed(category, title, description, lat, lng)
WHERE NOT EXISTS (SELECT 1 FROM gg_map_locations);
