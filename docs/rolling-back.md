# Rolling back a release

When a published version turns out to be bad, put everyone who installs Specgate back on the last good one:
**Actions → Roll back a release → Run workflow**, with the version to go back to, the version that fails, and
the reason people will read.

1. Run it as it is: a dry run checks that both versions exist, that the good one installs, and says what would
   change. Its summary has the two npm commands of the next step, ready to copy.
2. An owner of the package on npm runs them on their machine, with their second factor. From that moment
   `npm install` gives the good version, and npm warns whoever installs the bad one:

   ```bash
   npm dist-tag add @rsaglobaltech/specgate@<good> latest
   npm deprecate @rsaglobaltech/specgate@<bad> "<reason> Use <good>."
   ```

3. Run it again with **dry run** off. GitHub Packages, the Docker image and the GitHub release point at the good
   version as `latest`. It stops, with nothing changed, if npm does not give the good one yet.

The rollback gets no npm token: npm lets only the workflow that publishes act without one, and not to deprecate.

Nothing is deleted, and a published number is never used again: the fix ships as the next version. Whoever
already installed the bad version has to change it.
