import { z } from 'astro/zod';

const GITHUB_LOGIN = 'c-tollison';
const FIRST_YEAR = 2021;

const responseSchema = z.object({
    data: z.object({
        user: z.object({
            contributionsCollection: z.object({
                contributionCalendar: z.object({
                    totalContributions: z.number(),
                }),
            }),
        }),
    }),
});

// Contributions rather than commits, because GitHub doesn't say which private
// contributions are commits. It also only counts up to a year at a time.
async function fetchYear(year: number) {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
        throw new Error('Set GITHUB_TOKEN, or sign in with `gh auth login`.');
    }

    const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            query: `query ($login: String!, $from: DateTime!, $to: DateTime!) {
                user(login: $login) {
                    contributionsCollection(from: $from, to: $to) {
                        contributionCalendar { totalContributions }
                    }
                }
            }`,
            variables: {
                login: GITHUB_LOGIN,
                from: `${year}-01-01T00:00:00Z`,
                to: `${year}-12-31T23:59:59Z`,
            },
        }),
    });
    if (!response.ok) {
        throw new Error(`GitHub API returned ${response.status}`);
    }

    const { user } = responseSchema.parse(await response.json()).data;
    return user.contributionsCollection.contributionCalendar.totalContributions;
}

/** Every contribution since the account was created. */
export async function getTotalContributions() {
    const years = new Date().getUTCFullYear() - FIRST_YEAR + 1;
    const totals = await Promise.all(
        Array.from({ length: years }, (_, i) => fetchYear(FIRST_YEAR + i))
    );
    return totals.reduce((sum, total) => sum + total, 0);
}
