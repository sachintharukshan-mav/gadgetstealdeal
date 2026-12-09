-- Base taxonomy for a fresh D1 database.
-- Run after db/schema.sql.

INSERT OR IGNORE INTO categories (id, slug, name, description, sort_order, is_featured) VALUES
  ('coffee-makers', 'coffee-makers', 'Coffee Makers & Espresso', 'Drip machines, espresso makers, pour-over setups and pod brewers for every kind of coffee routine.', 10, 1),
  ('air-fryers', 'air-fryers', 'Air Fryers & Smart Ovens', 'Countertop ovens and air fryers that make weeknight cooking quicker.', 20, 1),
  ('smart-speakers', 'smart-speakers', 'Smart Speakers & Displays', 'Speakers and displays for music, timers and hands-free control.', 30, 1),
  ('security-cameras', 'security-cameras', 'Security Cameras & Doorbells', 'Indoor, outdoor and doorbell cameras with app monitoring.', 40, 1),
  ('streaming-devices', 'streaming-devices', 'Streaming Devices', 'Sticks, boxes and remotes that bring apps to any TV.', 50, 1),
  ('e-readers', 'e-readers', 'E-Readers & Accessories', 'E-ink readers, cases and accessories for people who read a lot.', 60, 1),
  ('vacuums-floor-care', 'vacuums-floor-care', 'Vacuums & Floor Care', 'Robot vacuums, stick vacuums and mops for everyday floor care.', 70, 1),
  ('air-climate', 'air-climate', 'Air Purifiers & Climate', 'Fans, heaters, humidifiers and air purifiers for each room.', 80, 1),
  ('personal-care', 'personal-care', 'Personal Care & Grooming', 'Shavers, hair stylers, trimmers and grooming tools.', 90, 1),
  ('tv-audio', 'tv-audio', 'TV & Audio', 'Soundbars, speakers and accessories for clearer TV sound.', 100, 1),
  ('kitchen-appliances', 'kitchen-appliances', 'Kitchen Appliances', 'Food processors, mixers, kettles and blenders for daily cooking.', 110, 1),
  ('home-office', 'home-office', 'Home Office & Desk', 'Monitors, lamps, keyboards and desk accessories.', 120, 1),
  ('smart-home', 'smart-home', 'Smart Home & Lighting', 'Smart bulbs, plugs, sensors and lighting for every room.', 130, 1),
  ('outdoor-patio', 'outdoor-patio', 'Outdoor & Patio', 'Cordless tools and practical outdoor gear for gardens and patios.', 140, 1),
  ('car-tech', 'car-tech', 'Car & Auto Gadgets', 'Dash cams, jump starters, tire inflators, phone mounts and practical tech for the car.', 150, 1),
  ('pet-tech', 'pet-tech', 'Pet Tech & Supplies', 'Smart feeders, water fountains, pet cameras, clippers and grooming tools for cats and dogs.', 160, 1),
  ('gaming', 'gaming', 'Gaming & Controllers', 'Controllers, gaming mice, headsets, retro handhelds and capture gear for PC and console setups.', 170, 1),
  ('projectors', 'projectors', 'Projectors & Home Cinema', 'Mini and portable projectors for movie nights, bedrooms and outdoor screens.', 180, 1),
  ('phone-accessories', 'phone-accessories', 'Phone & Charging', 'GaN chargers, power banks, MagSafe mounts, cables and charging stations for phones and laptops.', 190, 1),
  ('kitchen-gadgets', 'kitchen-gadgets', 'Kitchen Gadgets', 'Small countertop tools that make cooking easier, from oil sprayers and thermometers to choppers and scales.', 200, 1),
  ('cleaning-organization', 'cleaning-organization', 'Cleaning & Organization', 'Spin scrubbers, steam cleaners, mops and storage solutions for quicker cleaning and tidier rooms.', 210, 1),
  ('baby-kids', 'baby-kids', 'Baby & Kids', 'Baby monitors, bottle warmers, night lights and practical tech for parents and kids.', 220, 1),
  ('toys-hobby', 'toys-hobby', 'Toys & Hobby', 'RC cars, drones, building sets and hobby gear for kids and grown-ups.', 230, 1),
  ('fitness-wellness', 'fitness-wellness', 'Fitness & Wellness', 'Smart scales, massage guns, recovery tools and fitness trackers for home workouts.', 240, 1),
  ('ai-gadgets', 'ai-gadgets', 'AI Translators & Recorders', 'Translator devices, AI voice recorders and practical language gadgets. Verify specs and app requirements before buying.', 250, 0);

INSERT OR IGNORE INTO brands (id, slug, name, description) VALUES
  ('anker', 'anker', 'Anker', 'Chargers, power banks, audio and smart home accessories.'),
  ('baseus', 'baseus', 'Baseus', 'Affordable desk, charging and car accessories.'),
  ('ugreen', 'ugreen', 'Ugreen', 'Cables, hubs, chargers and practical desk tech.'),
  ('xiaomi', 'xiaomi', 'Xiaomi', 'Smart home, personal care and everyday electronics.'),
  ('roborock', 'roborock', 'Roborock', 'Robot vacuums and floor-care machines.'),
  ('jbl', 'jbl', 'JBL', 'Portable speakers, headphones and TV audio.'),
  ('dreame', 'dreame', 'Dreame', 'Cordless vacuums, hair tools and floor care.'),
  ('tp-link', 'tp-link', 'TP-Link', 'Wi-Fi, smart plugs, cameras and networking.');
