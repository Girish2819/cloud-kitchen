export const categoryFixture = Object.freeze({
    name: "Test Desserts",
    description: "Desserts for integration testing",
    displayOrder: 10,
    isActive: true,
});


export const updatedCategoryFixture = Object.freeze({
    name: "Test Desserts and Sweets",
    description: "Updated category description",
    displayOrder: 12,
});


export const menuItemFixture = Object.freeze({
    name: "Test Chocolate Cake",
    description: "Chocolate cake for integration testing",
    price: 299,
    discountPrice: 249,
    isVeg: true,
    isAvailable: true,
    isFeatured: false,
    preparationTime: 20,
});


export const updatedMenuItemFixture = Object.freeze({
    price: 349,
    discountPrice: 299,
    preparationTime: 25,
});