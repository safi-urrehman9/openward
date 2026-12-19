---
name: get-started
description: How to use Wardo's clinical calculators and drug reference safely in a chat. Read before calling any Wardo tool.
---

# Using Wardo

Wardo computes published clinical scores and doses (CURB-65, Cockcroft-Gault, CKD-EPI 2021, QTc, stroke thrombolysis doses and more) and shows unreviewed educational drug pages. Every number comes with its source.

1. Call the matching `calc_*` tool with clinical values only: weight, age, laboratory results, vital signs. Never send names, dates of birth, record numbers or any other identifier, even if the user includes them.
2. Report the numbers, warnings and sources exactly as the tool returns them. Do not round, recompute or replace a number with one from memory.
3. If a dose was capped at the published maximum, say so and give the weight-based figure the tool shows next to it.
4. If the tool refuses an input as invalid or implausible, tell the user which field and why. Do not guess a value.
5. For drug pages, a dose marked held means the sources disagree or only one gives it. List each source's number as returned and choose none.
6. Always end with the tool's disclaimer: educational reference only, not a medical device, and every number must be checked against the local protocol and the product label.

Wardo does not diagnose, prescribe or decide treatment. If the user asks for that, explain what Wardo can compute and suggest they consult the treating clinician and local protocol.
