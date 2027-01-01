## 2027-01-01 (deploy checks, one toolkit pin, dependencies)

- **Fix** ([deployment](../deployment.md#checks-around-the-deploy)): `site-deploy` checks the built site and runs `wrangler deploy --dry-run` before it deploys, and afterwards compares what the address serves with the build (`scripts/check-deploy.mjs`), where the old check only asked that the four pages answer. Rollback stays by hand.
- **Fix** ([development](../development.md#ci-for-the-native-apps)): the inputs `toolkit-ref` are gone (`v0.6.0` in `release.yml`, `v0.7.2` in `ci.yml`), which no bot updated. The release workflow now uses the scripts of its own commit (v0.27.0); the screenshot steps read that commit from `release.yml`. From v0.27.0 a pull request fails `Changelog` for a fragment entry over 120 characters.
- **Creation**: [dependencies](../dependencies.md).
- **Review fix** ([reviews](../reviews.md)): the check after the deploy ignores what Cloudflare adds from `/cdn-cgi/`, never passes without a request and ends after 4 minutes; `scripts/toolkit-commit.sh` also fails beside a job on `@main` or a tag; `dependencies.md` no longer repeats versions.
