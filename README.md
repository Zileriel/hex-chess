<p align="center">
  <img src="assets/img/logo.svg" alt="Chex logo" width="96" />
</p>

<h1 align="center">Chex</h1>

<p align="center">
  Chess on a hexagonal board. Play against bots, challenge a friend, and solve tactical puzzles.
</p>

<p align="center">
  <a href="https://zileriel.github.io/hex-chess/">Play Chex</a> ·
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a>
</p>

## Overview

Chex is a browser-based chess variant played on a 70-cell hexagonal board. Familiar chess pieces have new movement patterns, creating fresh tactical and strategic possibilities.

Play a timed game against the built-in chess engine, play locally with a friend, or practice with puzzles. Chex is built with HTML, CSS, and vanilla JavaScript, and runs directly in the browser.

## Features

- Play against seven computer opponents, with difficulty ratings from 400 to 2200.
- Play a friend locally on the same device.
- Solve 50 tactical puzzles, including mates, forks, skewers, and sacrifices.
- Review your moves with live evaluation, move ratings, and move history.
- Use engine hints, premoves, legal-move indicators, and board annotations.
- Learn the variant with an interactive piece movement guide.
- Customize the board with six themes, sound effects, and gameplay preferences.
- Track your rating, puzzle progress, and settings locally.

Online multiplayer is planned but not yet available.

## Screenshots

<p align="center">
  <img src="docs/screenshots/gameplay.jpg" alt="Chex game against Martin with a hexagonal board, live evaluation, and move history" width="720" />
</p>

<p align="center">
  Play timed games with live evaluation, move ratings, and an interactive move history.
</p>

| Opponent selection | Tactical puzzles |
| --- | --- |
| ![Seven bot difficulty levels](docs/screenshots/bots.jpg) | ![Puzzle challenge](docs/screenshots/puzzles.jpg) |

| Settings | Piece movement guide |
| --- | --- |
| ![Customizable board and gameplay settings](docs/screenshots/settings.jpg) | ![Interactive movement guide](docs/screenshots/help.jpg) |

## Getting started

### Play in your browser

Open [Chex](https://zileriel.github.io/hex-chess/) in a modern browser. No installation or account is required to play locally.

### Run locally

Clone the repository and serve it using a local HTTP server. For example, with Python 3:

```bash
git clone https://github.com/Zileriel/hex-chess.git
cd hex-chess
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser. The game uses native ES modules and a Web Worker for its chess engine, so serve it over HTTP rather than opening `index.html` directly.

## Project structure

```text
assets/          Logo, piece sprites, portraits, and sound effects
docs/            README screenshots
src/
  analysis/      Position evaluation and move review
  core/          Board geometry, pieces, and variant rules
  engine/        Chess engine, search, and Web Worker
  game/          Game state, moves, and history
  puzzles/       Tactical puzzle definitions and verification
  store/         Local settings, rating, and progress
  styles/        Game and menu styles
  ui/            Board, menus, puzzles, and settings
index.html       Application entry point
```
