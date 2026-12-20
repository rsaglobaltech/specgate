Feature: A volume is a named volume on every platform

  @REQ-930 @SCN-930a
  Scenario: Windows drive paths are refused
    Given checks whose `volumes` list, one each, `c:/Users:/data`, `C:\x:/y`, `/host:/y` and `cc:/x:/y`
    When the configuration is read
    Then each is refused as a host folder, and `specgate-m2:/root/.m2` and `cache:/data:ro` are accepted
