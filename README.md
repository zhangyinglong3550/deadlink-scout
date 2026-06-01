# deadlink-scout

`deadlink-scout` scans Markdown and HTML files for broken links before they reach readers.

It checks:

- Missing local files
- Missing local anchors such as `./guide.md#install`
- Broken remote `http` and `https` links
- Markdown links, Markdown autolinks, HTML `href`, and HTML `src`

It is designed for documentation sites, READMEs, and open-source projects that want a small CI-friendly link checker without a heavy runtime dependency stack.

## Install

```bash
npm install -g deadlink-scout
```

From source:

```bash
git clone https://github.com/zhangyinglong3550/deadlink-scout.git
cd deadlink-scout
npm test
```

## Usage

Scan the current repository:

```bash
deadlink-scout .
```

Scan docs and skip remote checks:

```bash
deadlink-scout docs README.md --no-remote
```

Emit JSON for automation:

```bash
deadlink-scout docs --json
```

Ignore extra directories:

```bash
deadlink-scout . --ignore tmp,vendor
```

Restrict extensions:

```bash
deadlink-scout docs --ext md,html
```

## Exit Codes

- `0`: no broken links found
- `1`: CLI usage or runtime error
- `2`: broken links found

## GitHub Actions

```yaml
name: docs-links

on:
  pull_request:

jobs:
  deadlinks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install -g deadlink-scout
      - run: deadlink-scout docs README.md
```

## Development

```bash
npm test
npm run lint
node src/cli.js test/fixtures/docs --no-remote
```

## License

MIT
