import { z } from 'astro/zod';

const GITHUB_LOGIN = 'c-tollison';

const LEVELS = [
    'NONE',
    'FIRST_QUARTILE',
    'SECOND_QUARTILE',
    'THIRD_QUARTILE',
    'FOURTH_QUARTILE',
] as const;

const query = `
    query ($login: String!) {
        user(login: $login) {
            contributionsCollection {
                contributionCalendar {
                    totalContributions
                    weeks {
                        contributionDays { date weekday contributionCount contributionLevel }
                    }
                }
            }
            repositories(
                first: 1
                privacy: PUBLIC
                isFork: false
                ownerAffiliations: OWNER
                orderBy: { field: PUSHED_AT, direction: DESC }
            ) {
                nodes { name url pushedAt }
            }
        }
    }
`;

const responseSchema = z.object({
    data: z.object({
        user: z.object({
            contributionsCollection: z.object({
                contributionCalendar: z.object({
                    totalContributions: z.number(),
                    weeks: z.array(
                        z.object({
                            contributionDays: z.array(
                                z.object({
                                    date: z.string(),
                                    weekday: z.number(),
                                    contributionCount: z.number(),
                                    contributionLevel: z
                                        .enum(LEVELS)
                                        .transform((level) =>
                                            LEVELS.indexOf(level)
                                        ),
                                })
                            ),
                        })
                    ),
                }),
            }),
            repositories: z.object({
                nodes: z.array(
                    z.object({
                        name: z.string(),
                        url: z.string(),
                        pushedAt: z.string(),
                    })
                ),
            }),
        }),
    }),
});

async function fetchGitHub() {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
        throw new Error('Set GITHUB_TOKEN, or sign in with `gh auth login`.');
    }

    const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables: { login: GITHUB_LOGIN } }),
    });
    if (!response.ok) {
        throw new Error(`GitHub API returned ${response.status}`);
    }

    const { user } = responseSchema.parse(await response.json()).data;
    const calendar = user.contributionsCollection.contributionCalendar;
    return {
        total: calendar.totalContributions,
        weeks: calendar.weeks.map((week) => week.contributionDays),
        latestRepo: user.repositories.nodes[0],
    };
}

let cached: ReturnType<typeof fetchGitHub> | undefined;

export function getGitHub() {
    cached ??= fetchGitHub();
    return cached;
}
