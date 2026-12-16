INSERT INTO categories (name, slug, description)
VALUES
    ('Biryani', 'biryani', 'Delicious rice dishes'),
    ('Pizza', 'pizza', 'Freshly baked pizzas'),
    ('Burgers', 'burgers', 'Fresh and tasty burgers'),
    ('North Indian', 'north-indian', 'Traditional Indian meals'),
    ('Beverages', 'beverages', 'Refreshing drinks')
ON CONFLICT (slug) DO NOTHING;


INSERT INTO menu_items (
    category_id,
    name,
    slug,
    description,
    price,
    discount_price,
    is_veg,
    preparation_time
)
VALUES
    (
        (SELECT id FROM categories WHERE slug = 'biryani'),
        'Chicken Biryani',
        'chicken-biryani',
        'Aromatic rice with spiced chicken',
        249.00,
        199.00,
        FALSE,
        35
    ),
    (
        (SELECT id FROM categories WHERE slug = 'pizza'),
        'Margherita Pizza',
        'margherita-pizza',
        'Classic cheese and tomato pizza',
        299.00,
        249.00,
        TRUE,
        25
    ),
    (
        (SELECT id FROM categories WHERE slug = 'burgers'),
        'Veg Burger',
        'veg-burger',
        'Crispy vegetable patty with fresh vegetables',
        149.00,
        119.00,
        TRUE,
        15
    ),
    (
        (SELECT id FROM categories WHERE slug = 'north-indian'),
        'Paneer Butter Masala',
        'paneer-butter-masala',
        'Paneer cooked in creamy tomato gravy',
        279.00,
        NULL,
        TRUE,
        30
    ),
    (
        (SELECT id FROM categories WHERE slug = 'beverages'),
        'Cold Coffee',
        'cold-coffee',
        'Chilled creamy coffee',
        129.00,
        NULL,
        TRUE,
        10
    )
ON CONFLICT (slug) DO NOTHING;