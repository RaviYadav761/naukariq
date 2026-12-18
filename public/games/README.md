# naukriq games section

134 static, self-contained browser games plus a searchable hub. Copy `games/` to the site root.

```
/games/index.html              hub: grid + search + category filter (light theme, matches the site)
/games/games.json              manifest for a listing component (newest game first)
/games/sitemap-games.xml       URLs, merge into the site sitemap
/games/<slug>/index.html       one self-contained page per game (CSS + JS inline)
/games/<slug>/logo.svg         logo + favicon
/games/<slug>/screenshot-1.png mobile screenshot (720px wide)
/games/<slug>/screenshot-2.png desktop screenshot (1000px wide)
/games/<slug>/metadata.json    title, description, keywords, controls, how to play, score key
```

Newest game is first in the hub, in `games.json` and in the table below.

| Game | Slug | Category | Hook |
|---|---|---|---|
| Gully Catch | `gullycatch` | Sports | Six fielders, one ball, and a gap you have to find. |
| Bowling Master | `bowlingmaster` | Sports | Pick the line, pick the length, and work out what the batsman cannot play. |
| World Cup Chase | `worldcupchase` | Sports | Thirty balls to chase a total, and the bowling gets harder every over. |
| Air Hockey 2P | `airhockey2p` | Arcade | Top half, bottom half, and a puck that does not slow down. |
| Dots and Boxes 2P | `dotsboxes2p` | Board | The paper game, on a phone, with two players and sixteen boxes. |
| Tap Battle 2P | `tapbattle2p` | Arcade | Two thumbs, one rope, and the middle of the screen is the whole game. |
| Hindi Shabd | `hindishabd` | Word | A picture, four Hindi words, and one right answer. |
| Muhavare | `muhavare` | Word | Twenty five Hindi idioms, and the meanings that go with them. |
| Hindi Ginti | `hindiginti` | Word | A number, its dots, and the Hindi word for it. |
| Gully Cricket | `gullycricket` | Sports | Two overs, three wickets, and a bat that only works if you time it. |
| Super Over | `superover` | Sports | One over, a target on the board, and no second innings. |
| Ludo Board | `ludoboard` | Board | The full board, four tokens each, and bots that take your pieces when they can. |
| Carrom Strike | `carromstrike` | Board | A striker, nineteen coins and four pockets. Pull back and let go. |
| Snake and Ladder | `snakeladder` | Board | A hundred squares, eight snakes, eight ladders, three bots. |
| Klondike Solitaire | `klondike` | Cards | The card game everyone knows, with tap to move instead of drag. |
| Rummy Lite | `rummylite` | Cards | A short rummy: draw, discard, and get all thirteen cards into melds. |
| Bluff Cards | `bluffcards` | Cards | Claim the rank, hide the cards, and hope nobody calls you. |
| Tic Tac Toe 2P | `tictactoe2p` | Board | A five by five board, four in a row, and someone sitting next to you. |
| Pong 2P | `pong2p` | Arcade | One phone, two thumbs, and a ball that gets faster. |
| Antakshari | `antakshari` | Word | The last letter of one word starts the next. In Hindi. |
| Arena FPS | `arenafps` | Action | A first person arena shooter built for a phone: left thumb moves, right thumb aims. |
| Zombie Hall | `zombiehall` | Action | A corridor maze and zombies that only want to get close. |
| Target Range | `targetrange` | Action | No enemies shooting back. Just targets, a clock, and your accuracy. |
| Bunker Bots | `bunkerbots` | Action | They are not coming for you. They are coming for the core. |
| Slide 2048 | `slide2048` | Puzzle | Swipe the board, join the twos, and get to 2048. |
| Merge Gems | `mergegems` | Puzzle | Slide the board, merge two of a kind into the next gem up. |
| Slide Five | `slidefive` | Puzzle | Same rules, bigger board, more ways to get stuck. |
| Voxel Build | `voxelbuild` | Casual | An empty grid, a palette, and as many blocks as you want to stack. |
| Town Plan | `townplan` | Strategy | A budget of tiles and a grid. Every building scores by what is next to it. |
| Bridge Build | `bridgebuild` | Puzzle | A river, two banks, and a fixed number of planks. |
| Imposter Hunt | `imposterhunt` | Deduction | Read the evidence, read four statements, and name the one who was never there. |
| Odd Shape | `oddshape` | Deduction | A grid of shapes, one of them slightly wrong, and no time to think. |
| Who Lies | `wholies` | Deduction | Cross check the statements against the facts and find the one who is lying. |
| Gem Cascade | `gemcascade` | Puzzle | Swap two gems, match three, and clear the target before your moves run out. |
| Jewel Rush | `jewelrush` | Puzzle | The same swap, but against a clock instead of a move limit. |
| Block Cascade | `blockcascade` | Puzzle | Every level asks for one colour. Clear enough of it before the moves run out. |
| Pair Hunt | `pairhunt` | Memory | Find the pairs before the moves run out. Every third pair, the board shuffles. |
| Order Recall | `orderrecall` | Memory | Four pads flash in a sequence. Then you repeat it, in the same order. |
| Grid Flash | `gridflash` | Memory | A pattern lights up for a second. Then the grid goes dark and you rebuild it. |
| Anagram Hunt | `anagramhunt` | Word | Scrambled letters, one hidden word, and a clue if you need it. |
| Word Finder | `wordfinder` | Word | A grid of letters and a list of words. Find them before the time runs out. |
| Letter Blitz | `letterblitz` | Word | Seven letters, sixty seconds, and every word you can build from them. |
| Word Paths | `wordpaths` | Word | Drag across neighbouring letters to spell words. |
| Rally Dash | `rallydash` | Racing | A road that will not stay straight, and a clock that will not wait. |
| Kart Battle | `kartbattle` | Racing | Race two karts and use what the boxes give you. |
| Cycle Chase | `cyclechase` | Racing | A kilometre of track cycling against a rider you can see. |
| Boat Dash | `boatdash` | Racing | A speedboat, a line of buoys, and sixty seconds. |
| Drift King | `driftking` | Racing | Hold the drift, keep the angle, and do not touch the wall. |
| GK Quiz | `gkquiz` | Knowledge | Ten general knowledge questions, a short explanation after each one. |
| English Quiz | `englishquiz` | Knowledge | Ten grammar and vocabulary questions with the rule explained. |
| Computer GK | `computergk` | Knowledge | Ten computer basics questions, explained after every answer. |
| Hindi Typing | `hindityping` | Typing | A Hindi sentence on top, the Roman spelling to type below. |
| Territory | `territory` | Arcade | Leave your land, draw a loop, and close it to claim everything inside. |
| Hole Eater | `holeio` | Arcade | Move the hole, swallow what fits, and grow until nothing is too big. |
| Bump Arena | `bumparena` | Arcade | A shrinking platform, four players, and only one of them stays on. |
| Paint Wars | `paintwars` | Arcade | Four painters, sixty seconds, and a floor that remembers every step. |
| Word Rush | `wordrush` | Typing | A word appears, you type it, the next one is already there. |
| Number Typing | `numbertype` | Typing | Phone numbers, account numbers, codes. Type them before the clock ends. |
| Code Typing | `codetype` | Typing | Type real code lines, symbols and all. |
| Sentence Typing | `sentencetype` | Typing | Type full sentences with capitals and punctuation. Three errors ends it. |
| Drag Sprint | `dragsprint` | Racing | Launch on green, shift at the right moment, and do not bog down. |
| Moto Sprint | `motosprint` | Racing | Hit the ramps flat out and land the bike the right way up. |
| Last Candle | `lastcandle` | Horror | The candle is burning down and the dark is coming closer. |
| Cursed Dolls | `curseddolls` | Horror | Every time the lights flicker, one doll changes. Find it. |
| Grave Digger | `gravedigger` | Horror | Every grave has something in it. Every dig wakes something up. |
| Coffee Empire | `coffeeempire` | Idle | Tap to brew, take the rush orders, and let the machines work. |
| City Builder | `citybuilder` | Idle | Every building needs people, and people need houses. |
| Alchemy Lab | `alchemylab` | Idle | Brew potions by hand, then let the cauldrons do the work. |
| Tron Arena | `tronarena` | Arcade | Four bikes, four trails, one grid. Do not hit anything. |
| Tank Arena | `tankarena` | Arcade | Your tank fires on its own. You just have to stay alive. |
| Falling Words | `fallingwords` | Typing | Words drop from the top. Type them before they reach the floor. |
| Typing Race | `typingrace` | Typing | Type the passage. The computer is typing it too. |
| Dark Corridor | `darkcorridor` | Horror | You can only see a few steps ahead, and something else is in here. |
| Stare | `stare` | Horror | They freeze while you watch. The moment you walk, they come. |
| Night Watch | `nightwatch` | Horror | Watch the rooms, close the door, and do not run out of power. |
| Ghost Hunt | `ghosthunt` | Horror | Search the rooms. The detector tells you how close it is. |
| Seance | `seance` | Horror | The board shows a word. Spell it on the letters before the presence fills. |
| Pizza Empire | `pizzaempire` | Idle | Tap the oven, buy chefs, and watch the pizzas pile up. |
| Gold Mine | `goldmine` | Idle | Hit the rock, buy the drills, and let the mine work for you. |
| Space Station | `spacestation` | Idle | Generate power, buy modules, and keep life support running. |
| Fish Tank | `fishtank` | Idle | Buy fish, feed them, and let the tank earn while you watch. |
| Dragon Farm | `dragonfarm` | Idle | Eggs appear, dragons hatch, and the hoard grows while you wait. |
| Cell Arena | `cellarena` | Arcade | Steer your cell, swallow anything smaller, run from anything bigger. |
| Cave Flyer | `helicopter` | Arcade | One button, a helicopter, and a cave that never stops coming. |
| Boxing | `boxing` | Sports | Read the wind up, block the punch, counter with your own. |
| Foosball | `foosball` | Sports | Drag your rods, kick the ball, beat the computer to five. |
| Number Memory | `numbermemory` | Memory | A number flashes up. Type it back. The next one is longer. |
| Number Link | `numberlink` | Puzzle | Draw a path between each pair of dots and fill the whole grid. |
| Futoshiki | `futoshiki` | Logic | Every row and column holds 1 to 5 once, and the signs must hold too. |
| Liar's Dice | `liarsdice` | Dice | Five dice you can see, five you cannot, and a bid you have to believe. |
| Gin Rummy | `ginrummy` | Cards | Ten cards, sets and runs, and a knock when your deadwood is low. |
| India States Quiz | `indiastates` | Knowledge | Twelve questions on Indian states, their capitals and their cities. |
| Worm Arena | `slither` | Arcade | Six worms, one arena, and only one of you comes out longer. |
| Hill Climb | `hillclimb` | Racing | Two pedals, one car, and a hill that never ends. |
| Go | `go` | Strategy | Surround empty space, capture stones, and hold more of the board. |
| Chinese Checkers | `chinesecheckers` | Strategy | Ten marbles, one star shaped board, and a lot of hopping. |
| Cribbage | `cribbage` | Cards | Six cards, a crib, and a race to sixty one points. |
| Baccarat | `baccarat` | Cards | Two hands, closest to nine wins. Pick a side and deal. |
| Craps | `craps` | Dice | Seven or eleven on the come out, then make your point before a seven. |
| Marble Chain | `marblechain` | Puzzle | Fire marbles into the chain and clear three of a colour. |
| Cube Dash | `cubedash` | Arcade | Tap to jump. The spikes do not move. You do. |
| Stroop Test | `stroop` | Reflex | The word says blue. The ink is red. Say red, fast. |
| Kakuro | `kakuro` | Puzzle | Cross sums: every row and column of digits has to add up to its clue. |
| KenKen | `kenken` | Logic | Every row and column holds 1 to 6 once, and every cage hits its target. |
| Road Hopper | `roadhopper` | Arcade | Seven lanes of traffic, one small frog, and no brakes. |
| Asteroid Field | `asteroids` | Arcade | One ship, three lives, and a screen full of rocks that keep splitting. |
| Light Cycles | `lightcycles` | Action | Leave a wall behind you and make the other bike hit it first. |
| Texas Hold'em | `poker` | Cards | Two cards, five on the board, and one opponent with five hundred chips. |
| Spades | `spades` | Cards | Thirteen tricks, one partner, and spades that beat everything. |
| Periodic Table Quiz | `periodictable` | Knowledge | Twelve questions on element symbols, names and atomic numbers. |
| CPS Test | `cpstest` | Reflex | Tap as fast as you can and see your clicks per second. |
| Rock Paper Scissors | `rockpaperscissors` | Casual | Rock beats scissors, scissors beats paper, paper beats rock. |
| Backgammon | `backgammon` | Strategy | Twenty four points, two dice, one race home. |
| Bubble Shooter | `bubbleshooter` | Arcade | Aim at the wall of bubbles and match three. |
| Jigsaw Swap | `jigsaw` | Puzzle | Sixteen tiles, two taps at a time. |
| Word Ladder | `wordladder` | Word | Turn one word into another, a letter per step. |
| Countdown Numbers | `countdown` | Logic | Six numbers, one target, any sum you like. |
| Math Sprint | `mathsprint` | Reflex | As many sums as you can in 45 seconds. |
| Dots and Boxes | `dotsboxes` | Strategy | Draw a line, close a box, keep your turn. |
| Solitaire | `solitaire` | Cards | The classic seven pile patience game. |
| Odd One Out | `oddoneout` | Deduction | Four things, one does not belong. |
| Flag Quiz | `flagquiz` | Knowledge | Ten flags, four choices, no second guesses. |
| Piano Tiles | `pianotiles` | Timing | Four lanes, falling tiles, three lives. |
| Aim Trainer | `aimtrainer` | Aim | Thirty seconds, moving targets, no second chances. |
| Battleship | `battleship` | Strategy | Five ships hidden, one grid to hunt them down. |
| Word Search | `wordsearch` | Word | Hidden words, eight directions, one grid. |
| Reversi | `reversi` | Strategy | Trap the computer between your discs and flip them. |
| Dice Poker | `yahtzee` | Dice | Five dice, three rolls, thirteen boxes. |
| Video Poker | `videopoker` | Cards | Hold the cards you want. Draw once. Get paid. |
| Blackjack | `blackjack` | Cards | Hit or stand. Get closer to 21 than the dealer. |
| Fruit Merge | `fruitmerge` | Puzzle | Drop fruit. Same fruit merges into a bigger one. |
| Maze Muncher | `mazemuncher` | Arcade | Clear the maze. Dodge the ghosts. |
| Air Hockey | `airhockey` | Arcade | Drag your paddle. Beat the computer to seven goals. |
| Plinko | `plinko` | Luck | Ten drops. Pick your spot and let the pegs decide. |
| Star Shooter | `starshooter` | Arcade | Aliens descend. Shoot them all before they land. |
| Tower Defense | `towerdefense` | Strategy | Build towers, stop the waves, keep your lives. |
| Mini Golf | `minigolf` | Sports | Drag back, let go, sink the putt. |
| Penalty Kick | `penaltykick` | Sports | Pick your corner. Beat the keeper. |
| Flappy Flyer | `flappyflyer` | Arcade | Tap to flap. Slip through the gaps. |
| Bowling | `bowling` | Sports | Aim the line, set the power, chase the strike. |
| Darts | `darts` | Aim | Fifteen darts. Find the treble twenty. |
| Checkers | `checkers` | Strategy | Jump, capture, crown a king. |
| Dominoes | `dominoes` | Strategy | Match the ends, empty your hand. |
| Capital Quiz | `capitalquiz` | Knowledge | Twenty countries. Four choices each. How many capitals do you know? |
| Word Chain | `wordchain` | Word | Every word starts with the last letter of the one before. |
| Pyramid Solitaire | `pyramidsolitaire` | Cards | Pair cards that add up to thirteen and clear the pyramid. |
| Tower of Hanoi | `hanoi` | Puzzle | One disk at a time. Never on a smaller disk. |
| Pipe Flow | `pipeflow` | Puzzle | Rotate the pipes and join the source to the tap. |
| Block Escape | `blockescape` | Puzzle | Slide the blocks, clear the path, get the red block to the exit. |
| Water Sort | `watersort` | Puzzle | Pour the colours until every tube is one colour. |
| Picross Mini | `nonogram` | Logic | Numbers tell you which squares to fill. Find the picture. |
| Chess Mate | `chessmate` | Logic | One move wins. Find it. |
| Traffic Dash | `trafficdash` | Reflex | Three lanes, rising speed, no brakes. |
| Box Pusher | `sokoban` | Puzzle | Push the boxes onto the targets. Think before you shove. |
| Hoop Shot | `hoopshot` | Timing | Stop the power bar in the green zone and sink the shot. |
| Simon Says | `simonsays` | Memory | Four pads. A growing pattern. How long can you follow it? |
| Word Scramble | `wordscramble` | Word | Mixed letters, one word, sixty seconds. |
| Hangman | `hangman` | Word | Six wrong letters and the word wins. |
| Code Breaker | `mastermind` | Deduction | Four digits. Eight guesses. Read the clues. |
| Lights Out | `lightsout` | Logic | Every tap flips a cross. Clear the board. |
| Connect Four | `connectfour` | Strategy | Drop a disc. Line up four before the bot does. |
| Tic Tac Toe | `tictactoe` | Strategy | Three in a row. The bot blocks, you plan. |
| Quiz Rush | `quizrush` | Knowledge | Twelve quick questions. Answer fast, score more. |
| Chain Reaction | `chainreaction` | Strategy | Add orbs, overload a cell, and watch the chain take the board. |
| WordGuess | `wordguess` | Word | Guess the hidden five-letter word in six tries. |
| Carrom Club | `carrom-club` | Aim | Six shots. Pull back the striker, aim, and pot the coins. |
| Ludo Dash | `ludo-dash` | Luck | Roll the dice, climb the ladders, dodge the snakes. First home wins. |
| ReactionTap | `reactiontap` | Reflex | Measure your reaction time |
| HueRush | `huerush` | Reflex | Spot the odd colour fast |
| TowerStack | `towerstack` | Skill | Drop blocks, stack them high |
| Sudoku | `sudoku` | Logic | Fill the grid, one number at a time |
| DodgeRun | `dodgerun` | Action | Dodge the falling blocks, keep running |
| BubblePop | `bubblepop` | Reflex | Pop the bubbles before they escape |
| WordHunt | `wordhunt` | Puzzle | Find six words hidden in the grid |
| SkyHop | `skyhop` | Arcade | Tap to fly, thread the gaps |
| Fifteen | `fifteen` | Puzzle | Slide the tiles back into order |
| SpeedMath | `speedmath` | Logic | 45 seconds of mental arithmetic |
| TypeRush | `typerush` | Skill | 30 seconds, how fast can you type |
| PathFinder | `pathfinder` | Puzzle | Find the exit of a fresh maze |
| MoleTap | `moletap` | Reflex | Tap the gold moles, skip the red ones |
| Pong | `pong` | Arcade | Paddle duel, first to seven |
| TriGrid | `trigrid` | Logic | Tic tac toe against a hard AI |
| MindMatch | `mindmatch` | Memory | Flip cards, remember the pairs |
| Minefield | `minefield` | Logic | Clear the grid, dodge mines |
| BrickBlast | `brickblast` | Action | Break every brick |
| BlockFall | `blockfall` | Arcade | Falling blocks, clear lines |
| Cricket Blitz | `cricket` | Sports | Time your shot, hit sixes |
| Snake | `snake` | Arcade | Eat, grow, survive |
| 2048 | `2048` | Puzzle | Slide tiles, merge numbers |
| BlockBurst | `blockburst` | Puzzle | 8x8 block puzzle with combos |

## Rules every game follows

- One HTML file per game. No build step, no CDN, no external fonts, no network calls after load.
- Every asset and link is root-absolute (`/games/<slug>/logo.svg`, `/games/<slug>/`), never `./` or `../`, so the pages work whether the URL is `/games` or `/games/`.
- SEO per page: title, meta description with Hindi + English keywords, canonical on `https://naukriq.me/games/<slug>/`, Open Graph, H1, 320+ words of real copy, JSON-LD `VideoGame` + `BreadcrumbList`.
- Score in `localStorage` under `<slug>.best` (Minefield, Fifteen, Sudoku and WordHunt store best time or best moves).
- Auto-pause on `visibilitychange`, Restart on every game, `prefers-reduced-motion` respected, keyboard play everywhere.
- Touch targets: buttons, answers and cards are 44px or more. Grid games that need eight columns (reversi, word search, battleship) have 39-40px cells on a 390px phone, because eight 44px cells plus gaps need 366px and the card gives 344.
- Game pages stay dark (same tokens as the site's game cards on the homepage); the hub uses the site's light theme.

## Source pipeline

```
games-src/shell.html              shared page template (dark game page)
games-src/hub.html                hub template (light theme, site tokens)
games-src/build.py                assembles pages, hub, games.json, sitemap
games-src/registry.json           every game: name, category, tagline (drives the hub, newest last)
games-src/games/<slug>/meta.json      metadata + hud + related
games-src/games/<slug>/playfield.html markup inside the board shell
games-src/games/<slug>/content.html   SEO copy
games-src/games/<slug>/game.js        game code
games-src/games/<slug>/logo.svg       logo
games-src/games/<slug>/extra.css      optional page css
```

Build one game: `python3 build.py sudoku`. Build everything + hub: `python3 build.py`.

To add a game: create the folder, add a row to `registry.json`, then build. The hub, `games.json` and the sitemap list newest first, so a new entry goes at the end of `registry.json` and comes out at the top of the hub.

## Licensing

All game code and art here is original, written for naukriq. No third-party game source is bundled. If a future game is adapted from an open-source repo, keep its license file in that game folder, credit the author on the page, and prefer MIT / Apache-2.0 / CC0 sources; avoid GPL and non-commercial licenses for this site.
| Spider Solitaire | `spider-solitaire` | Cards | Ten columns, two suits, eight runs to clear. |
| FreeCell | `freecell` | Cards | Every card is face up, so every deal can be won. |
| Mahjong Solitaire | `mahjong` | Puzzle | Match free tiles in pairs and clear the whole board. |
| Jewel Match 3 | `match3` | Puzzle | Swap two jewels, line up three, watch the cascade. |
| Spot the Difference | `spotdifference` | Puzzle | Two pictures, five changes. Find them all. |
| Ping Pong | `pingpong` | Sports | First to eleven. Drag your bat, keep the ball alive. |
| Bingo | `bingo` | Luck | Numbers are called every few seconds. Mark your card. |
| Fruit Slice | `fruitslice` | Arcade | Swipe through the fruit, dodge the bombs, keep three lives. |
| Word Connect | `wordconnect` | Word | Tap the letters, find every word hiding in them. |
| 8 Ball Pool | `8ballpool` | Sports | Drag back, aim, release. Clear the table in as few shots as you can. |
| TriPeaks Solitaire | `tripeaks` | Cards | Clear three peaks by playing a card one rank either way. |
| Golf Solitaire | `golfsolitaire` | Cards | Clear seven columns one card above or below the waste. |
| Gomoku | `gomoku` | Strategy | Place a stone, get five in a row before the computer does. |
| Archery | `archery` | Aim | Pull back, aim into the wind, hit the gold. |
| Pinball | `pinball` | Arcade | Keep the ball alive and light up the bumpers. |
| Fishing | `fishing` | Casual | Cast into the lake, strike when a fish bites, reel it in. |
| Racing | `racing` | Sports | Steer the circuit, hold the line, chase your best lap. |
| Tennis | `tennis` | Sports | Move your player, time the shot, win the game. |
| Word Groups | `wordgroups` | Word | Sort sixteen words into four groups of four. |
| Bomberman | `bomberman` | Arcade | Blast the blocks, dodge your own bombs, find the way out. |
| Mini Crossword | `crossword` | Word | A small crossword you can finish in a coffee break. |
| Word Grid | `boggle` | Word | Join neighbouring letters into words before the clock runs out. |
| Jump Quest | `platformer` | Arcade | Three little levels of running and jumping. |
| Badminton | `badminton` | Sports | Move under the shuttle and send it back over the net. |
| Volleyball | `volleyball` | Sports | Tap when the ball drops into reach and send it back. |
| Killer Sudoku | `killersudoku` | Logic | Fill the grid, and make every dashed cage add up. |
| Farkle | `farkle` | Dice | Keep the scoring dice, bank before the roll goes bust. |
| Crazy Eights | `crazyeights` | Cards | Match the suit or the number. Eights change everything. |
| Rummy | `rummy` | Cards | Build sets and runs until your whole hand fits together. |
| Chess | `chess` | Strategy | Castling, en passant, promotion and a computer that thinks ahead. |
| Shut the Box | `shutthebox` | Dice | Two dice, nine tiles, and a lower score to beat. |
| Knife Throw | `knifethrow` | Timing | Tap at the right moment and keep the blades apart. |
| Mancala | `mancala` | Strategy | Drop a stone in every pit and keep the last one for yourself. |
| Nine Men's Morris | `ninemensmorris` | Strategy | Place, slide and mill your way to three in a row. |
| Cryptogram | `cryptogram` | Word | Every letter stands for another. Work out which. |
| Burger Rush | `burgerrush` | Casual | Read the ticket, stack the layers, serve it hot. |
| Laser Maze | `lasermaze` | Puzzle | Rotate mirrors until the beam reaches every target. |
| Light Up | `akari` | Logic | Place bulbs until every square is lit, with none facing another. |
| Artillery Duel | `artillery` | Strategy | Set the angle and the power, then watch the shell fall. |
| Ski Slalom | `skislalom` | Sports | Steer between the flags and the hill keeps getting faster. |
| Peg Solitaire | `pegsolitaire` | Puzzle | Jump a peg over its neighbour and finish with one peg left. |
| Pig | `pig` | Dice | Roll two dice, bank the turn total before a one takes it. |
| Flood Fill | `floodit` | Puzzle | Grow one flooded corner until it covers the board. |
| Numbrix | `numbrix` | Logic | Fill the grid with 1 to 49 so every number touches the next. |
| Quoridor | `quoridor` | Strategy | Race to the far row and drop walls to slow the other pawn. |
| Hearts | `hearts` | Cards | Dodge the queen of spades and finish with the lowest score. |
