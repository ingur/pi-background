<p align="center">
  <h1 align="center">pi-background</h1>
</p>

![pi-background](preview.png)

<p align="center">
  A small <a href="https://pi.dev">pi</a> extension for running commands in the background.
</p>

## Features

- Commands that take longer than 30 seconds move to the background
- Run dev servers and watchers
- List, read and stop jobs with `/jobs`

## Install

Requires pi 1.10+ and Node 22.19+ on Linux or macOS.

```sh
pi install git:github.com/ingur/pi-background
```

For example, ask pi to "start the dev server" or "run all the tests in the background".

## Good to know

- Set `PI_BACKGROUND_AFTER=60` in your shell profile to wait 60 seconds instead of 30.
- Commands are stopped after an hour, unless the agent gives them more time. Servers and watchers run until you stop them.
- Everything stops when you quit pi or use `/reload`, `/new`, `/resume` or `/fork`.
- It replaces pi's `bash` tool, so it doesn't work together with other extensions that do the same.
- The agent can also start commands with `job_start`. An extension that blocks or approves `bash` commands has to check that too.

## Development

```sh
dev/try-pi  # pi with this checkout, separate from your own setup
npm test
```
