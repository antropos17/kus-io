# КУСЬ.io

A single-player candy arena: the player's candy bites and swallows bots, earns sugar in runs and spends it in the wardrobe. This glossary names the run and the sugar that flows through it.

## The run

**Run** (забег):
One stretch of play that ends in exactly one **Payout**. A free run started from the menu is the first **Shift**; each later **Shift** is a run of its own.
_Avoid_: game, round, match

**Shift** (смена):
A **Run** in free play. The second and later shifts start right after the Big Cake is beaten and go on with the same candy, mass and place, with a fresh **Run pot**.
_Avoid_: lap, level, wave

**Life** (жизнь):
The time one player candy is on the field, from its spawn until it dies, its timed **Run** runs out of time, or the player leaves to the menu. A timed **Run** can hold several lives, «Продолжить» starts a new one, and a life goes on into the next **Shift** after a win.
_Avoid_: attempt, try, respawn (a respawn is the start of a new life)

**Run lifecycle** (цикл забега):
The fixed order of what happens to a **Run**: it starts, a **Shift** starts, a **Life** starts or ends, and the **Run** ends with its **Payout**.
_Avoid_: game flow, game loop

**Clean run** (чистый забег):
A **Run** in which no cheat was on. Only a clean run gets a **Payout**, a record or album progress.
_Avoid_: honest run, valid run

## Sugar

**Bank** (банк сахара):
The player's saved sugar, spent in the wardrobe, the chest reroll and nowhere else.
_Avoid_: wallet, balance, coins

**Run pot** (котёл забега):
The sugar earned during the current **Run** that has not reached the **Bank** yet.
_Avoid_: run sugar, score, earnings

**Payout** (выплата):
The end of a **Run**, when a **Clean run** moves its **Run pot**, plus a bonus for the peak mass, into the **Bank**. Each **Run** has exactly one.
_Avoid_: finish, reward, cash-out

**Mission debt** (долг миссий):
Mission prizes already in the **Run pot** that the save also remembers, so they reach the **Bank** even when the **Run** never gets its **Payout** (the app was closed or killed).
_Avoid_: escrow, owed sugar

**Sugar ledger** (книга сахара):
The one account of the player's sugar: the **Bank**, the current **Run pot** and the **Mission debt**.
_Avoid_: economy, wallet, sugar manager
