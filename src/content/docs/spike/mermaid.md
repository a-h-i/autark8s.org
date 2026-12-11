---
title: Mermaid spike
description: A playbook-shaped flowchart rendered at build time.
---

A hand-written flowchart shaped like the install playbook's flow. Every node kind appears once or more.

```mermaid
flowchart TD
  subgraph trust["Trust the host"]
    known["Create this run's known_hosts"]:::operator
    key["Read the host's key from known_hosts"]:::operator
    check{"Does the server answer with that key?"}
    wrongkey["Refuse a server with another key"]:::refuse
  end
  subgraph observe["Observe and judge"]
    describe["Describe the host as its host file declares it"]
    look["Observe the server, read only"]
    judge["Judge the server"]
    plan["Show the plan"]:::inform
  end
  subgraph decide["Decide"]
    refuse["Refuse before any change"]:::refuse
    dry["Stop the dry run here"]:::finish
    halt["Halt for a warning unless told yes"]:::halt
  end
  subgraph install["Install"]
    jump["Jump into the installer"]
    follow["Follow the install"]
    prove["Prove the installed system answers"]
    clean["Remove this run's known_hosts"]:::operator
    done["Host installed"]:::finish
  end
  known --> key --> check
  check -- "another key" --> wrongkey
  check -- "same key" --> describe
  describe --> look --> judge --> plan
  plan -- errors --> refuse
  plan -- "check mode" --> dry
  plan --> halt
  halt -- "--yes" --> jump
  jump --> follow --> prove --> clean --> done
```

Kinds: `step` (default), `refuse`, `halt`, `inform`, `finish` (the generator's `end`: Mermaid reserves that word), `operator`.
