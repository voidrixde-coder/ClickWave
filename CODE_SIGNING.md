# Code signing policy

ClickWave is preparing to use SignPath Foundation for Windows Authenticode signatures. Releases are listed with their actual signing status. Once the project is accepted, signed releases will use the following attribution.

> Free code signing provided by SignPath.io, certificate by SignPath Foundation.

## Release roles

The [ClickWave repository owner](https://github.com/voidrixde-coder) maintains the project and approves Windows signing requests. The maintainer reviews external code changes before accepting them. Maintainers must enable multi-factor authentication for GitHub and SignPath before signing. Any future maintainers or approvers will be listed here.

Only an approved run of the [Windows workflow](.github/workflows/windows-signing.yml) on the public main branch can request a production signature. GitHub-hosted runners build the application from the checked-out commit with the locked dependency versions. The application is signed first. The installer incorporates that signed executable and is signed in a separate request. SignPath policies restrict both files by their ClickWave product name and version. The workflow verifies both Windows signatures, their timestamps and product metadata before making the signed installer available for review.

The signer applies its certificate to the ClickWave application and installer. Third-party runtime libraries retain their original signatures and notices. The maintainer approves each signing request and reviews the finished installer before publishing it to GitHub Releases.

See [the privacy policy](PRIVACY.md) for how ClickWave processes device input and contacts GitHub for updates.

## Set up SignPath

1. Review and commit the source, documentation and Windows workflow to the public GitHub main branch. Confirm the rights for the contributed logo. Disclose the two attributed CC BY models and separate third-party notices to the Foundation. Run **Actions → Windows build and SignPath signing → Run workflow** with the signing checkbox off. This checks the build without requesting a signature or attaching an unsigned installer to a release.
2. Enable multi-factor authentication on GitHub and SignPath. Apply at [SignPath Foundation](https://signpath.org/apply) using `https://github.com/voidrixde-coder/ClickWave`. Share the working build run, project license, credits, privacy policy and this policy. The Foundation decides whether to accept the project.
3. After acceptance, link the project to the GitHub.com trusted build system. Follow SignPath's onboarding for its GitHub App with access limited to this repository. Restrict production signing to this workflow on the repository's main branch. Create a Foundation-backed policy with the slug `release-signing` and require manual approval. Create two artifact configurations using [desktop-exe.xml](.signpath/desktop-exe.xml) and [windows-installer.xml](.signpath/windows-installer.xml), with slugs `desktop-exe` and `windows-installer` respectively.
4. In GitHub, go to **Settings → Secrets and variables → Actions**. Create the variables `SIGNPATH_ORGANIZATION_ID` and `SIGNPATH_PROJECT_SLUG`. Create an Actions **secret** named `SIGNPATH_API_TOKEN` using a token with submitter access to this signing policy.
5. Run the workflow on main with the signing checkbox on. Approve the application request in SignPath, then approve the installer request after the signed application has been packed. Review the `clickwave-windows-signed` artifact and its `SHA256SUMS` file.
6. Keep the former unsigned 3.1.0 build in quarantine. Scan the exact new installer with Defender before publishing. If it produces a detection, submit that exact file for analysis. Once the signed files pass review, attach the installer and its checksum to the matching GitHub version tag.

See [the Foundation conditions](https://signpath.org/terms) and [the official GitHub integration](https://docs.signpath.io/trusted-build-systems/github) for details.
