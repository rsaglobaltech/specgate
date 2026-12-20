# Rolling back a release

When a published version turns out to be bad, put everyone who installs Specgate back on the last good one:
**Actions → Roll back a release → Run workflow**, with the version to go back to, the version that fails, and
the reason people will read.

1. Run it as it is: a dry run checks that both versions exist, that the good one installs, and says what would change.
2. Run it again with **dry run** off. npm, GitHub Packages, the Docker image and the GitHub release
   point at the good version as `latest`, and npm warns whoever installs the bad one.

Nothing is deleted, and a published number is never used again: the fix ships as the next version. Whoever
already installed the bad version has to change it.
