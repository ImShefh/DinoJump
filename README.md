# DinoJump

A small browser game made with plain HTML, CSS and JavaScript.

## Run locally

<<<<<<< HEAD
Open `index.html` in a browser. No build tools or dependencies are required.
=======
### Или
1. Зайди по ссылке - https://imshefh.github.io/DinoJump/
2. Играй

## Управление
>>>>>>> 7fb399242c1de273d3927a72c2f1bc1ea6d9cd3e

## Publish with GitHub Pages

This project is configured to deploy as a static website. It does **not** need Jekyll.

1. Put the contents of this folder in the root of your GitHub repository. The repository root must contain `index.html`, `css/`, `scripts/`, `images/`, and `.github/workflows/deploy.yml`.
2. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
3. Make sure the default branch is `main`. If your default branch has another name, change `main` in `.github/workflows/deploy.yml` to that branch name.
4. Delete or disable the old workflow that runs `actions/jekyll-build-pages@v1` (usually a file in `.github/workflows/`). It points Jekyll at a `docs` folder that this project does not use.
5. Push the files to GitHub. The `Deploy DinoJump to GitHub Pages` workflow will upload the static project and publish it.

The workflow uploads the repository root directly, so `index.html` is at the top level of the published site. No `docs/` folder is needed.
