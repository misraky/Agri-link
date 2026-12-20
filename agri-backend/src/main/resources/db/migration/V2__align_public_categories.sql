-- Align platform categories with the public landing page "Our Categories" catalog.
-- Rename legacy dev-seeded categories in place when the canonical name does not yet exist
-- so existing product foreign keys remain intact.

UPDATE categories
SET name = 'Cereals and Grains',
    description = 'Staple highland and lowland grains including teff, maize, wheat, barley, and sorghum.',
    active = TRUE
WHERE LOWER(name) = 'cereals & grains'
  AND NOT EXISTS (SELECT 1 FROM categories c2 WHERE LOWER(c2.name) = 'cereals and grains');

UPDATE categories
SET name = 'Pulses and Legumes',
    description = 'Protein-rich dried chickpeas, lentils, fava beans, and haricot beans in bulk or retail.',
    active = TRUE
WHERE LOWER(name) = 'pulses & legumes'
  AND NOT EXISTS (SELECT 1 FROM categories c2 WHERE LOWER(c2.name) = 'pulses and legumes');

UPDATE categories
SET name = 'Other Agricultural Products',
    description = 'Natural forest honey, dairy products, spices, and other farm-origin commodities.',
    active = TRUE
WHERE LOWER(name) = 'honey & dairy'
  AND NOT EXISTS (SELECT 1 FROM categories c2 WHERE LOWER(c2.name) = 'other agricultural products');

UPDATE categories
SET description = 'Farm-fresh red onions, potatoes, tomatoes, peppers, and seasonal market vegetables.',
    active = TRUE
WHERE LOWER(name) = 'vegetables';

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000001' AS UUID),
       'Cereals and Grains',
       'Staple highland and lowland grains including teff, maize, wheat, barley, and sorghum.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'cereals and grains');

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000002' AS UUID),
       'Vegetables',
       'Farm-fresh red onions, potatoes, tomatoes, peppers, and seasonal market vegetables.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'vegetables');

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000003' AS UUID),
       'Fruits',
       'Fresh orchard and seasonal produce supplied directly by local growers and cooperatives.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'fruits');

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000004' AS UUID),
       'Pulses and Legumes',
       'Protein-rich dried chickpeas, lentils, fava beans, and haricot beans in bulk or retail.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'pulses and legumes');

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000005' AS UUID),
       'Oilseeds',
       'Quality oilseed crops such as sesame, niger seed, flaxseed, and sunflower harvests.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'oilseeds');

INSERT INTO categories (id, name, description, active)
SELECT CAST('10000000-0000-0000-0000-000000000006' AS UUID),
       'Other Agricultural Products',
       'Natural forest honey, dairy products, spices, and other farm-origin commodities.',
       TRUE
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE LOWER(name) = 'other agricultural products');
