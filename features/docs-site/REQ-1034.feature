@change:new-site
Feature: The site can be read without its animations, on a phone and with the keyboard

  @REQ-1034 @SCN-1034a
  Scenario: Reduced motion and without 3D graphics
    Given a browser that asks for reduced motion and has no WebGL
    When it opens the landing page
    Then nothing moves on its own, and every section and its text can be read

  @REQ-1034 @SCN-1034b
  Scenario: Scripts turned off
    Given a browser with scripts turned off
    When it opens the landing page
    Then the text of every section and the commands to start can be read

  @REQ-1034 @SCN-1034c
  Scenario: A phone
    Given a screen 360 pixels wide
    When a reader goes through the landing page and a guide
    Then neither scrolls sideways, and the menu opens and closes

  @REQ-1034 @SCN-1034d
  Scenario: The keyboard
    Given a reader who uses only the keyboard
    When they move through the landing page
    Then they can open the menu, search, change tabs and follow the links, and always see where they are
