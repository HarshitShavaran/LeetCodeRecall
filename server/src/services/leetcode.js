const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';

const RECENT_AC_QUERY = `
  query recentAcSubmissions($username: String!, $limit: Int!) {
    recentAcSubmissionList(username: $username, limit: $limit) {
      id
      title
      titleSlug
      timestamp
    }
  }
`;

const QUESTION_META_QUERY = `
  query questionData($titleSlug: String!) {
    question(titleSlug: $titleSlug) {
      title
      titleSlug
      difficulty
      topicTags {
        name
      }
    }
  }
`;

async function queryLeetCode(query, variables) {
  const res = await fetch(LEETCODE_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'AlgoRecall/1.0',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode GraphQL HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || 'LeetCode GraphQL error');
  }
  return json.data;
}

export async function fetchRecentAcceptedSubmissions(username, limit = 20) {
  const data = await queryLeetCode(RECENT_AC_QUERY, { username, limit });
  const list = data?.recentAcSubmissionList;
  if (!Array.isArray(list)) {
    throw new Error(`Unable to fetch submissions for LeetCode user "${username}"`);
  }
  return list.map((item) => ({
    id: String(item.id),
    title: item.title,
    titleSlug: item.titleSlug,
    submittedAt: new Date(Number(item.timestamp) * 1000),
  }));
}

export async function fetchQuestionMetadata(titleSlug) {
  const data = await queryLeetCode(QUESTION_META_QUERY, { titleSlug });
  const q = data?.question;
  if (!q) return null;

  return {
    slug: q.titleSlug,
    title: q.title,
    difficulty: q.difficulty,
    topics: (q.topicTags || []).map((t) => t.name),
    url: `https://leetcode.com/problems/${q.titleSlug}/`,
  };
}
