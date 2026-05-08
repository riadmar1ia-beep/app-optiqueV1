DELETE FROM \"Product\" WHERE name = 'Monture Luxe' AND id NOT IN (SELECT MIN(id) FROM \"Product\" WHERE name = 'Monture Luxe' GROUP BY name);
