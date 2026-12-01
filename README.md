# jl

The portfolio website of Jeff Lagarde, a full stack software engineer, at [www.j-l.dev](https://www.j-l.dev). It is a Next.js 16 static export: `next build` writes the whole site as files into `out/`, and it has no server.

## Commands

Node 24, the version in `.nvmrc`. `npm ci` refuses another major.

| Command                 | Does                                                                    |
| ----------------------- | ----------------------------------------------------------------------- |
| `npm run dev`           | The development server, at http://localhost:3000                        |
| `npm run build`         | The static export, into `out/`                                          |
| `npm run format`        | Formats the files with Prettier                                         |
| `npm run format:check`  | Stops on a file that Prettier would change                              |
| `npm run lint`          | ESLint, then the comment check of YAML, shell and ignore files          |
| `npm run typecheck`     | Generates the route types, then `tsc --noEmit`                          |
| `npm test`              | The unit tests                                                          |
| `npm run test:coverage` | The unit tests with the coverage of each file of `src/`, and its limits |

The Git hooks run on each commit and push: `commit-msg` refuses a message that is not a Conventional Commits message, `pre-commit` formats and lints the staged files and runs the type check, and `pre-push` runs the format check, the lint, the type check and the tests.

## Checks

Each pull request runs the workflow `CI`, whose one job is `checks`: the install, the format check, the lint, the type check, the tests with coverage, and the build. The branch rule on `main` requires the check by that name, so a new job name needs a new branch rule.

## Licence

The code is here to be read. It has no open licence, so nobody may reuse it. The content and the images are Jeff Lagarde's.
