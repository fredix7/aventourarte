# Aventourarte

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

### GitHub Pages

Run `npm ci` first. The following commands are alternatives. Choose one for the job.

| Command | Result |
| --- | --- |
| `npm run build:pages` | Build and validate the static site in `dist/aventourarte/browser`. |
| `npm run smoke:pages` | Test navigation in Chrome on an existing local Pages build. |
| `npm run visual:pages` | Check responsive layout and image proportions on a local Pages build. Open `test-results/pages-visual/index.html` for screenshots. |
| `npm run verify:pages` | Run CI checks, including Angular, receiver tests, the Pages build, browser journeys and visual checks. |
| `npm run rehearse:pages` | Run the full checks in a fresh output directory and preview the publisher with `--dry-run`. |
| `npm run deploy:pages` | **Publish manually** after all checks pass in the same run. |

The build uses `/aventourarte/` and creates a document for each route in `GUIDE_REGISTRY`.
A release checks its output before handing that same directory to the publisher once.
See [maintenance](docs/maintenance.md) for the scope of validation and failure handling.

Each published route needs an entry in `src/app/shared/guide-seo.ts`. Choose a specific
`cld:` photo already in that guide, describe it and write a distinct title and summary.
The Pages build reads the registered guide's literal name and introduction, adds links
from the home page and writes the same metadata Angular uses during navigation.
The initial HTML works without JavaScript. The full interactive guide needs JavaScript.
The 404 fallback is marked `noindex`. If the public address changes, update `publicBase`
and the build base path together. Verify the generated files before deploying.

### Editorial audit

Append `?editorial=1` to a guide URL to show its audit panel without changing the public view. For example:

```text
/guia/europa/espana/andalucia/cadiz/rota?editorial=1
```

The panel derives content, practical-data, link, allergen, and image-coverage checks from the same guide object rendered by the page. Photo coverage applies only to visits and dishes: restaurant and festival entries are reported as not applicable and never produce missing-image warnings. It separates automatic findings from checks that still require a person, such as factual freshness, image rights, and external-site availability. The query parameter is a review aid, not an authentication mechanism.

### Google Fonts and TLS certificates

Production builds keep Angular's font inlining disabled. This avoids a build-time HTTPS request to Google Fonts while preserving the existing runtime stylesheet links in the generated page.

If font inlining is enabled again behind a company proxy or antivirus that inspects TLS, export its real root or intermediate certificate as PEM and configure Node with `NODE_EXTRA_CA_CERTS`; also configure `HTTPS_PROXY` when the network requires it. Install the same trusted certificate in the operating system or browser if runtime requests are intercepted. Never bypass the error with `NODE_TLS_REJECT_UNAUTHORIZED=0`. Self-hosting Roboto and Material Icons is the fully offline alternative.

## Analytics and guide feedback

See [AVA-13 setup and event reference](docs/analytics.md). The Umami integration is disabled until a real Website ID, allowed production hosts, and privacy review are configured. Navigation measurement is opt-in; guide ratings are submitted independently and explicitly.

Reader tickets use a separate form and private Notion inbox. See [receiver setup and ticket workflow](docs/reader-reports.md). Local previews do not store tickets; production submissions require deploying and configuring the receiver.

## Cloudinary delivery

The frontend only needs the public `cloudName` value from `src/environments/environment.ts` to build delivery URLs. Upload presets, API keys, API secrets, and upload-folder configuration must not be added to the client bundle. If browser uploads are added in the future, their permissions and upload preset must be reviewed and configured explicitly before exposing any new public value.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
