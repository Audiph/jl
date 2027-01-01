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
| `npm run lint`          | ESLint, then the comment check of YAML, shell, CSS and ignore files     |
| `npm run typecheck`     | Generates the route types, then `tsc --noEmit`                          |
| `npm test`              | The unit tests                                                          |
| `npm run test:coverage` | The unit tests with the coverage of each file of `src/`, and its limits |

The Git hooks run on each commit and push: `commit-msg` refuses a message that is not a Conventional Commits message, `pre-commit` formats and lints the staged files and runs the type check, and `pre-push` runs the format check, the lint, the type check and the tests.

## Checks

Each pull request runs the workflow `CI`, whose one job is `checks`: the install, the format check, the lint, the type check, the tests with coverage, the build, and a look at the export: it must hold the home page, the 404 page, and one page for each study and no other under `out/work/`, the home page must hold its canonical link and preload the two font files, and the 404 pages must hold none. The branch rule on `main` requires the check by that name, so a new job name needs a new branch rule.

## Settings outside the repository

These settings are made by hand, in each service's own pages. Nothing in the repository applies them or sees when one changes, so whoever changes one changes this list in the same pull request.

### Vercel, the project `jl` on the Hobby plan

| Setting                               | Value                                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Production branch                     | `main`                                                                                                                                                 |
| Auto-assign Custom Production Domains | On since the launch, 2027-01-01: a merge to `main` takes the domain by itself when its build passes, with no step by hand                              |
| Domains                               | `www.j-l.dev`, the production domain, and `j-l.dev`, which answers with a 308 to `www.j-l.dev`. `jl-iota.vercel.app` is the project's own address      |
| Framework                             | Next.js                                                                                                                                                |
| Node.js version                       | Taken from `engines.node` in `package.json`                                                                                                            |
| Deployment Protection                 | Standard Protection, with Vercel Authentication: a preview and a staged production URL answer with a 302 to Vercel's login and `X-Robots-Tag: noindex` |

The response headers are not a setting of the project: they are in `vercel.json`, and apply only on Vercel, not to `npm run dev`.

### Hostinger, the DNS of `j-l.dev`

| Type  | Name  | Value                                 | Priority |
| ----- | ----- | ------------------------------------- | -------- |
| A     | `@`   | `216.198.79.1`                        |          |
| CNAME | `www` | `0ffcab31d33bc158.vercel-dns-017.com` |          |
| MX    | `@`   | `mx1.hostinger.com`                   | 5        |
| MX    | `@`   | `mx2.hostinger.com`                   | 10       |

### GitHub

The ruleset `main`, on the default branch, active since 2027-01-01, with nobody on its bypass list. It requires the check `checks`, the job of the workflow `CI`, on a branch that is up to date with `main`, and it refuses a force push to `main` and its deletion.

### UptimeRobot

One HTTP(s) monitor on `https://www.j-l.dev/`, each 5 minutes, in the account that `ravel` uses. It alerts only the Discord integration "Discord JL Portfolio", a webhook in the `#jl-portfolio` channel of Jeff's own Discord server: not the email of the account, and not the Discord integration of `ravel`. The webhook URL is a secret: it is kept in UptimeRobot only.

### The canonical address

`https://www.j-l.dev` is held in four places, and a change of address changes all four:

1. `SITE_URL` in `src/site.ts`, the only file of `src/` that holds it. A test checks that.
2. The step of `.github/workflows/ci.yml` named "The home page has the canonical link of www.j-l.dev, and the 404 pages have none (R-03)", as the canonical link that the export must hold.
3. The domains of the Vercel project.
4. The URL of the UptimeRobot monitor.

The first two change in a pull request, the other two by hand.

## Captures

The three captures of the studies are in `src/content/captures/`: WebP files of 960 by 960px, 65,000 bytes at most, which a test checks. Each one is made by hand, with `node scripts/make-capture.ts <source> <slug> <left> <top> <size>`. It cuts the square of `<size>` pixels at `<left>` and `<top>` from the source, resizes it to the side of that name, 960px here, and encodes it at WebP quality 50. The source file is not in git.

Each row of the Work section shows a small copy of its capture, `<slug>-small.webp` in the same folder: 216 by 216px, 8,000 bytes at most, at WebP quality 50. A test makes each one again from the large file and compares the bytes, so a new capture, and a new version of `sharp` that encodes in a different way, need new small files. Look at the pictures, then run the command one time for each study:

```
node scripts/make-capture.ts src/content/captures/<slug>.webp <slug>-small 0 0 960
```

The photograph from which the one of the top row is made is made by the same script with the name `portrait` in the place of the slug. Only the page of the share image shows it, and only the build of `npm run meta:images` has that page, so a new photograph also needs a run of that command. It is written to `src/content/portrait.webp` at WebP quality 80, with the same limits, and a test refuses it if it holds EXIF, XMP, IPTC or ICC data.

The photograph of the top row, `src/content/portrait-small.webp`, is a copy of it at 120 by 120px, 2,000 bytes at most. A test compares the two pictures, so a new photograph needs a new small file: `node scripts/make-capture.ts src/content/portrait.webp portrait-small 0 0 960`.

The source of a public page is a screenshot in headless Chrome at a device scale of 2, with nobody logged in, and no cookie notice open. Nothing finds a change to the page after that day: a new capture is a new pull request, with its line here.

The three captures were first made at quality 80. On 2026-12-23 they were encoded again at quality 50, from their files at `813b1d6` and not from the files in the working tree, so that a second run gives the same bytes and does not encode a file of quality 50 a second time:

```
git show 813b1d6:src/content/captures/<slug>.webp > "$TMPDIR/<slug>-813b1d6.webp"
node scripts/make-capture.ts "$TMPDIR/<slug>-813b1d6.webp" <slug> 0 0 960
```

| Study                   | Source                                                                             | Viewport                                                      | Square of the source, in pixels | Date       | Encoded again                                                                                         | WebP quality |
| ----------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- | ------------ |
| `continue`              | `https://resurgence.thrudark.com/`                                                 | 1440 by 900 CSS px, scale 2                                   | left 0, top 0, size 1800        | 2026-12-04 | from `src/content/captures/continue.webp` at `813b1d6`, left 0, top 0, size 960, on 2026-12-23        | 50           |
| `marys-land-farm`       | `https://it.maryslandfarm.com/`                                                    | 1440 by 1440 CSS px, scale 2                                  | left 0, top 0, size 2880        | 2026-12-04 | from `src/content/captures/marys-land-farm.webp` at `813b1d6`, left 0, top 0, size 960, on 2026-12-23 | 50           |
| `ravel`                 | Jeff's screenshot of ravel's player in his own Discord server, in Chrome           | the full screen of 2560 by 1600px, at a zoom of 300%          | left 818, top 345, size 1040    | 2026-12-04 | from `src/content/captures/ravel.webp` at `813b1d6`, left 0, top 0, size 960, on 2026-12-23           | 50           |
| `continue-small`        | `src/content/captures/continue.webp`                                               | 960 by 960px, resized to 216 by 216px                         | left 0, top 0, size 960         | 2026-12-31 | no                                                                                                    | 50           |
| `marys-land-farm-small` | `src/content/captures/marys-land-farm.webp`                                        | 960 by 960px, resized to 216 by 216px                         | left 0, top 0, size 960         | 2026-12-31 | no                                                                                                    | 50           |
| `ravel-small`           | `src/content/captures/ravel.webp`                                                  | 960 by 960px, resized to 216 by 216px                         | left 0, top 0, size 960         | 2026-12-31 | no                                                                                                    | 50           |
| `portrait`              | `profile.webp`, the photograph of the earlier site, 896 by 951px, with no metadata | enlarged with `sharp` to 960 by 1019px, out of the repository | left 0, top 0, size 960         | 2026-12-06 | no                                                                                                    | 80           |
| `portrait-small`        | `src/content/portrait.webp`                                                        | 960 by 960px, resized to 120 by 120px                         | left 0, top 0, size 960         | 2026-12-31 | no                                                                                                    | 80           |

## Licence

The code is here to be read. It has no open licence, so nobody may reuse it. The content and the images are Jeff Lagarde's.

The two fonts in `src/app/fonts/`, Inter and IBM Plex Mono, are under the SIL Open Font License 1.1. Each licence file is beside its font file: `OFL-Inter.txt` and `OFL-IBMPlexMono.txt`. The font files are the unchanged files of `@fontsource-variable/inter` 5.3.1 and `@ibm/plex-mono` 2.5.0.
