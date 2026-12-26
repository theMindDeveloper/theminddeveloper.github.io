---
address: road
tags: [networks, security]
---

Game servers have to be open to the internet. Twice I tried to protect the rest of my [[Homelab|homelab]] with firewall rules, and twice it failed, because everything still shared one network.

Now the game servers, packed in [[Linux and Docker|Linux containers]], have a network to themselves. The firewall is the only way in or out. I ran a network scan from the inside, and it found nothing of the house.
