Feature: Kotlin classes are changed classes

  @REQ-947 @SCN-947a
  Scenario: A Kotlin file is mutated
    Given changed files src/main/java/com/shop/Order.java and src/main/kotlin/com/shop/Cart.kt
    When `{changed_classes}` is expanded
    Then it gives com.shop.Order and com.shop.Cart
