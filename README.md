# carson-dev.com

My personal site, [carson-dev.com](https://carson-dev.com). It's a static [Astro](https://astro.build) site styled with Tailwind, hosted on S3 and CloudFront.

My level comes from the GitHub API when the site is built. A daily build keeps it current. The level curve is in `src/lib/level.ts`.

## Development

You need Node 24, pnpm 12 and the GitHub CLI, signed in with `gh auth login`. You can set `GITHUB_TOKEN` instead of using the CLI.

```bash
pnpm install

# Start the dev server
pnpm dev

# Format and lint, applying safe fixes
pnpm check

# Typecheck and build
pnpm build
```

### Where things are

- `src/data`: the words on the page, such as jobs, projects and links.
- `src/components`: one file for each part of the page.
- `src/animation`: the moving city in the header, the energy behind my name, and the opening animations.
- `src/lib/github.ts`: the GitHub request.
- `scripts/art`: draws the city, the background textures and the pixel logos.

Don't edit the pictures in `src/assets/city`, `src/assets/logos` and `src/assets/textures` by hand. Change the scripts, then run `pnpm art` to redraw them.

## Deployment

GitHub Actions deploys to S3 on every push to `main` and once a day.

### Infrastructure Management

All AWS infrastructure is defined as code using Terraform/OpenTofu. The infrastructure code is located in the `./infrastructure/` directory.

To manage infrastructure:

1. Navigate to the infrastructure directory:

    ```
    cd infrastructure
    ```

2. Plan changes:

    ```
    tofu plan
    ```

3. Apply changes:

    ```
    tofu apply
    ```

**Note**: Ensure you're authenticated with your AWS credentials locally before running these commands.

## Architecture

The project utilizes a serverless architecture on AWS:

![Architecture](./infrastructure/diagrams/carson-dev.drawio.png)

Key components:

- Route 53 for DNS management
- CloudFront as CDN
- S3 for static website hosting
- Certificate Manager for SSL/TLS
