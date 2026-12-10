Feature: An answer `agent ask` cannot read is asked again, then said

  @REQ-859 @SCN-859a
  Scenario: The answer is mended when asked again
    Given an agent that changes `spec.md` and writes `.specgate-ask.json` that is not JSON, and writes it as one JSON object when asked again
    When the person runs `agent ask`
    Then the agent runs twice, the second prompt says `.specgate-ask.json could not be read` and why, and the plan carries the mended reasons with no warning

  @REQ-859 @SCN-859b
  Scenario: The answer stays unreadable
    Given an agent whose `.specgate-ask.json` is never JSON
    When the person runs `agent ask`
    Then the agent runs twice and no more, and the plan carries its change and a warning `ask_answer_unreadable` with the file, the reason and a fix
