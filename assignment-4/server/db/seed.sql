-- One-time catalogue seed; the API always reads PostgreSQL.
INSERT INTO products (id, name, price, category, image, alt, description, details) VALUES
  (1, 'Espresso', 350, 'hot', 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a', 'Espresso coffee', 'A small, rich and bold coffee.', NULL),
  (2, 'Classic Latte', 450, 'hot', 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f', 'Classic latte in a cup', 'Smooth espresso with steamed milk.', 'Enjoy a smooth espresso mixed with steamed milk and a light layer of foam. This creamy classic is a comforting choice for your coffee break.'),
  (3, 'Cappuccino', 425, 'hot', 'https://images.unsplash.com/photo-1534778101976-62847782c213', 'Cappuccino coffee', 'Espresso topped with creamy foam.', NULL),
  (4, 'Americano', 375, 'hot', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93', 'Americano coffee', 'A classic coffee with a bold flavour.', NULL),
  (5, 'Iced Coffee', 500, 'cold', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735', 'Iced coffee in a glass', 'Chilled coffee for a refreshing break.', NULL),
  (6, 'Iced Mocha', 525, 'cold', 'https://images.unsplash.com/photo-1572490122747-3968b75cc699', 'Iced mocha coffee', 'Chocolate and coffee served over ice.', NULL),
  (7, 'Caramel Iced Coffee', 550, 'cold', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c', 'Caramel iced coffee', 'Sweet caramel with chilled coffee.', NULL),
  (8, 'Iced Latte', 475, 'cold', 'https://images.unsplash.com/photo-1442512595331-e89e73853f31', 'Iced latte coffee', 'Cold milk blended with rich espresso.', NULL)
ON CONFLICT (id) DO NOTHING;
