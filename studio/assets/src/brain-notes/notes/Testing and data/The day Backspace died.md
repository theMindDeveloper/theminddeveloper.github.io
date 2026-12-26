---
address: backspace
tags: [bugs, programming]
link: https://github.com/theMindDeveloper/KRNL0/blob/main/docs/Challenges.md
---

In the terminal of [[KRNL0|KRNL0]] you could type letters but never delete one. Two guesses were wrong: the shell, then a stale build. The real cause was one line that stopped every key press before the terminal could hear it. Letters survived because they take another road.

Deleting that line fixed it. The story is [[Writing decisions down|written down]] with both wrong guesses, so that nobody has to make them again.
