# Run the app

The browser steps (baseline, regression check, browser audit) need the app running at a URL. Modern apps usually start with one command; old apps often don't. Spend real effort here, and bring the user in early when something only they can provide is missing. Write down what worked in `a11y-audit/how-to-run.md` so the regression check and later audits can start it the same way.

## 1. Find out how it is meant to run

Read, in this order, and stop when you know the start command:

- `README*`, `CONTRIBUTING*`, `docs/`, a wiki link: "Getting started", "Development", "Running locally".
- `package.json` scripts (`dev`, `start`, `serve`, `watch`), `Makefile`, `justfile`, `Taskfile.yml`, `Procfile`, `docker-compose.yml`/`compose.yaml`, `Dockerfile`, `.devcontainer/`.
- CI config (`.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`, `.travis.yml`, `.circleci/`, `azure-pipelines.yml`): CI is often the only up-to-date record of the Node/PHP/Java version and the build commands.
- Version pins: `.nvmrc`, `.node-version`, `.tool-versions`, `package.json` `engines`, `.python-version`, `runtime.txt`, `.ruby-version`, `composer.json` `require.php`, `global.json`, `pom.xml`/`build.gradle` Java version.
- Old front-end build tools: `gulpfile.js`, `Gruntfile.js`, `bower.json`, `webpack.config.js` (webpack 1–4), `.babelrc` with `es2015` presets, `karma.conf.js`.

## 2. Use the versions the app expects

Most old apps fail to install or build on today's runtimes. Match the old versions instead of upgrading the app:

| Stack | Typical old-app problem | What to do |
| --- | --- | --- |
| Node | `lockfileVersion: 1` (npm 6, Node ≤ 14), `node-sass` (needs a matching Node and Python 2/3 toolchain), `engines` pin | Use the pinned version with `nvm install 14 && nvm use 14`, `fnm use`, `volta`, `npx -p node@14 -- npm ci`, or a `node:14` Docker image. Prefer `npm ci` (or `yarn install --frozen-lockfile`) so the lockfile is respected. |
| Node | webpack 4 / old CRA on Node 17+: `error:0308010C:digital envelope routines::unsupported` | `NODE_OPTIONS=--openssl-legacy-provider npm start` (or use Node 16). |
| Node | Peer-dependency errors on install with npm 7+ | `npm install --legacy-peer-deps` (don't commit a changed lockfile). |
| Node | `bower install`, `gulp`, `grunt` not found | `npx bower install`, `npx gulp`, `npx grunt` (use the local versions from `node_modules`). |
| Node | Create React App | `BROWSER=none PORT=3000 npm start`. |
| PHP | Plain PHP or old frameworks | `php -S localhost:8080 -t public` (or the web root), the version from `composer.json` (Docker `php:7.4-apache` for old apps), `composer install`. |
| Python | Django / Flask | A virtualenv with the pinned Python, `pip install -r requirements.txt`, `python manage.py migrate && python manage.py runserver 8000` (SQLite is usually fine for an audit), `flask run`. |
| Ruby | Rails | The pinned Ruby (`rbenv`/`asdf`), `bundle install`, `bin/rails db:setup`, `bin/rails s`. |
| Java | Spring / JSP / servlet apps | The pinned JDK, `./mvnw spring-boot:run`, `./gradlew bootRun`, or deploy the WAR into a matching Tomcat/Jetty Docker image. |
| .NET | ASP.NET Core / old ASP.NET MVC | `dotnet run` with the SDK from `global.json`. Old .NET Framework (Web Forms, MVC 5) needs Windows/IIS: ask the user to run it, or audit a staging server. |
| Any | `docker-compose.yml` exists | `docker compose up` is often the fastest way to the whole stack (database included). |
| Static | Plain HTML, jQuery, AngularJS without a build | Serve the folder: `npx http-server -p 8080 -c-1` or `python3 -m http.server 8080`. |

Also:

- **Environment variables.** Copy `.env.example`/`.env.sample` to `.env`. Fill harmless values yourself (ports, `NODE_ENV=development`, feature flags). For real secrets (API keys, database passwords, OAuth client secrets), **ask the user**; never invent values that look real or commit a `.env`. Many apps run fine for an audit with dummy keys for optional services (analytics, maps, email).
- **Back end and data.** If pages are empty without an API, look for a mock mode (`MOCK_API=true`, MSW handlers, `json-server` fixtures, seed scripts: `npm run seed`, `rails db:seed`, `manage.py loaddata`). Empty pages hide most accessibility problems, so get realistic data.
- **Login.** If pages need a login, ask the user for a test account (not their own). Save the session once and pass it to every script with `--storage-state auth.json`:
  ```bash
  npx playwright codegen --save-storage=a11y-audit/.tools/auth.json http://localhost:3000/login
  ```
  (`codegen` opens a browser window: the user logs in by hand and closes it.) Or write a short Playwright script that fills the login form from environment variables and calls `context.storageState({ path })`. Keep `auth.json` out of git: it holds a live session.
- **Don't fix the app to make it run** beyond what is needed (an env var, a runtime version, a flag). If a code change is unavoidable (a broken import, a dead CDN URL), make it locally, don't commit it, and list it in `how-to-run.md`.
- **Time-box it.** If the app still doesn't run after about 20–30 minutes of honest effort, stop and go to the next section.

## 3. When you can't run it: ask the user

Tell the user what you tried and exactly where it failed (the command and the error), then offer, in this order:

1. **They give what's missing**: a secret, a test account, a database dump, the right runtime version, a step that isn't written down.
2. **They run it and give you a URL** you can reach: a local URL if you run on the same machine, otherwise a staging or preview deployment (Vercel/Netlify previews, a test server). Never audit production with a logged-in admin account. The scripts only read pages and press Tab, but say this to the user.
3. **They give built output** (a `dist/` or `build/` folder, a CI artifact, a Docker image), which you serve as static files or run.
4. **Static audit only.** If none of these is possible, do phase 1 only, and don't apply fixes (see SKILL.md).

## 4. Check it is really running

- The URL returns 200 and the page shows real content (not a blank SPA shell, an error overlay, or a login redirect): take one screenshot with `scripts/capture.cjs` and look at it.
- The browser console has no errors that break the page (missing scripts, failed API calls that empty the page).
- Write `a11y-audit/how-to-run.md`: runtime versions, install and start commands, env vars needed (names only, never values), the URL, how to log in, the data used, and any local-only changes.
